#!/bin/bash
# Rig contract for `rwa` API proofs (docs/api-proofs.md), for "SpaceX-API on Koa 2 vs its Koa 3 upgrade".
# Linux + Docker. Every container uses the host network, so the application reaches its own MongoDB on 127.0.0.1.
# No Redis runs: the API's cache middleware is off outside NODE_ENV=production, and ioredis only logs that it cannot connect.
#   fetch                 clone the pinned original (pins.env) into $RIG_DIR/src/old and check the SHA
#   build-old             docker build the original (rig/Dockerfile.old: its own package-lock.json, nothing changed)
#   build-new [port-dir]  docker build the port (default: ../port next to this rig)
#   up                    both sides, each with its own MongoDB, seeded
#   reset old|new         a fresh MongoDB with the seed (rig/seed.js) and a fresh application process, ready
#   restart new           the same as `reset new`, from the image the last `build-new` made (the seeded-defect runner)
#   logs <dir>            side-old.log and side-new.log into <dir>
#   down                  stop and remove everything this rig started
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PAIR_DIR=$(cd "$HERE/.." && pwd)
RIG_DIR=${RIG_DIR:-$PAIR_DIR/work}
. "$PAIR_DIR/pins.env"
P=${RWA_RIG_PREFIX:-rwa-kk}
OLD_IMAGE=${RWA_RIG_OLD_IMAGE:-rwa-kk-old}
NEW_IMAGE=${RWA_RIG_NEW_IMAGE:-rwa-kk-new}
MONGO_IMAGE=mirror.gcr.io/library/mongo:5.0.31
port_of() { case $1 in old) echo "${RWA_RIG_PORT_OLD:-18451}" ;; *) echo "${RWA_RIG_PORT_NEW:-18452}" ;; esac; }
mongo_port_of() { case $1 in old) echo 18453 ;; *) echo 18454 ;; esac; }

clone_at() { # repo sha dir
  if [ ! -d "$3/.git" ]; then git clone -q "$1" "$3"; fi
  git -C "$3" fetch -q origin "$2" 2>/dev/null || true
  git -C "$3" checkout -q "$2"
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || { echo "pin mismatch in $3" >&2; exit 1; }
  [ -z "$(git -C "$3" status --porcelain)" ] || { echo "the original's checkout is not clean" >&2; exit 1; }
}
start_mongo() {
  local side=$1 i
  docker rm -f -v "$P-mongo-$side" >/dev/null 2>&1 || true
  docker run -d --name "$P-mongo-$side" --network host --tmpfs /data/db "$MONGO_IMAGE" \
    mongod --bind_ip 127.0.0.1 --port "$(mongo_port_of "$side")" --nojournal >/dev/null
  for i in $(seq 1 60); do
    if docker exec "$P-mongo-$side" mongo --quiet --port "$(mongo_port_of "$side")" --eval 'db.adminCommand("ping").ok' 2>/dev/null | grep -qx 1; then
      # The seed: fixed ids for every collection, two API keys in the `auth` database (rig/seed.js).
      docker exec -i "$P-mongo-$side" mongo --quiet --port "$(mongo_port_of "$side")" spacex-api <"$HERE/seed.js" >/dev/null
      # The shell can exit 0 after a failed insert: count what landed and stop the rig if the seed is short.
      local counts
      counts=$(docker exec "$P-mongo-$side" mongo --quiet --port "$(mongo_port_of "$side")" spacex-api --eval \
        'print(db.launches.countDocuments({}) + "/" + db.rockets.countDocuments({}) + "/" + db.getSiblingDB("auth").users.countDocuments({}))')
      [ "$counts" = "3/2/2" ] || { echo "seed short on $side: launches/rockets/keys = $counts, want 3/2/2" >&2; return 1; }
      return 0
    fi
    sleep 1
  done
  echo "mongo ($side) not ready" >&2; docker logs --tail 40 "$P-mongo-$side" >&2 || true; return 1
}
start_app() {
  local side=$1 image=$OLD_IMAGE
  [ "$side" = new ] && image=$NEW_IMAGE
  docker rm -f "$P-$side" >/dev/null 2>&1 || true
  # NODE_ENV unset (not production): the Redis cache middleware passes every request through, as in upstream's tests.
  # SPACEX_REDIS points at a closed local port so the client never reaches a Redis another job may run.
  docker run -d --name "$P-$side" --network host -e TZ=UTC -e "PORT=$(port_of "$side")" \
    -e "SPACEX_MONGO=mongodb://127.0.0.1:$(mongo_port_of "$side")/spacex-api" -e SPACEX_REDIS=redis://127.0.0.1:1 \
    "$image" >/dev/null
}
wait_ready() {
  local side=$1 i code
  for i in $(seq 1 ${READY_SECONDS:-90}); do
    # Up when the server answers HTTP at all; any status counts, so a planted defect that breaks every route is judged.
    code="$(curl -s -m 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$(port_of "$side")/v4/admin/health" || true)"
    if [ "$code" != 000 ]; then echo "$side ready ($code)"; return 0; fi
    docker inspect -f '{{.State.Running}}' "$P-$side" 2>/dev/null | grep -q true || break
    sleep 1
  done
  echo "$side NOT ready" >&2; docker logs --tail 80 "$P-$side" >&2 || true; return 1
}
reset_side() { start_mongo "$1"; start_app "$1"; wait_ready "$1"; }
case "${1:-}" in
  fetch)
    mkdir -p "$RIG_DIR/src"
    clone_at "$OLD_REPO" "$OLD_SHA" "$RIG_DIR/src/old" ;;
  build-old) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$OLD_IMAGE" -f "$HERE/Dockerfile.old" "$RIG_DIR/src/old" ;;
  build-new) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$NEW_IMAGE" -f "$HERE/Dockerfile.new" "${2:-$PAIR_DIR/port}" ;;
  up) reset_side old; reset_side new ;;
  reset) reset_side "${2:?usage: rig.sh reset old|new}" ;;
  restart)
    [ "${2:-}" = new ] || { echo "usage: rig.sh restart new" >&2; exit 2; }
    reset_side new ;;
  logs) for s in old new; do docker logs "$P-$s" > "${2:?usage: rig.sh logs <dir>}/side-$s.log" 2>&1 || true; done ;;
  down)
    for s in old new; do docker rm -f -v "$P-$s" "$P-mongo-$s" >/dev/null 2>&1 || true; done ;;
  *) echo "usage: rig.sh fetch|build-old|build-new [dir]|up|reset old|new|restart new|logs <dir>|down" >&2; exit 2 ;;
esac
