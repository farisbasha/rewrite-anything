#!/bin/bash
# Rig contract for `rwa` API proofs (docs/api-proofs.md), for "wealth-tracker on Fastify 4 vs its Fastify 5 upgrade".
# Linux + Docker. Both containers use the host network. The database is SQLite in the container's tmpfs, so a fresh
# container is a fresh database (and a fresh rate-limit counter).
#   fetch                 clone the pinned original (pins.env) into $RIG_DIR/src/old and check the SHA
#   build-old             docker build the original (rig/Dockerfile.old: server/ with its own yarn.lock, nothing changed)
#   build-new [port-dir]  docker build the port (default: ../port next to this rig)
#   up                    both sides, empty databases
#   reset old|new         a fresh container (empty database), ready
#   restart new           the same as `reset new`, from the image the last `build-new` made (the seeded-defect runner)
#   logs <dir>            side-old.log and side-new.log into <dir>
#   down                  stop and remove everything this rig started
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PAIR_DIR=$(cd "$HERE/.." && pwd)
RIG_DIR=${RIG_DIR:-$PAIR_DIR/work}
. "$PAIR_DIR/pins.env"
P=${RWA_RIG_PREFIX:-rwa-ff}
OLD_IMAGE=${RWA_RIG_OLD_IMAGE:-rwa-ff-old}
NEW_IMAGE=${RWA_RIG_NEW_IMAGE:-rwa-ff-new}
port_of() { case $1 in old) echo "${RWA_RIG_PORT_OLD:-18441}" ;; *) echo "${RWA_RIG_PORT_NEW:-18442}" ;; esac; }

clone_at() { # repo sha dir
  if [ ! -d "$3/.git" ]; then git clone -q "$1" "$3"; fi
  git -C "$3" fetch -q origin "$2" 2>/dev/null || true
  git -C "$3" checkout -q "$2"
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || { echo "pin mismatch in $3" >&2; exit 1; }
  [ -z "$(git -C "$3" status --porcelain)" ] || { echo "the original's checkout is not clean" >&2; exit 1; }
}
start_app() {
  local side=$1 image=$OLD_IMAGE
  [ "$side" = new ] && image=$NEW_IMAGE
  docker rm -f -v "$P-$side" >/dev/null 2>&1 || true
  # ALLOW_PASSWORD: the access password and its session cookie are on. CAN_BE_RESET: /api/reset answers.
  # PUBLIC_DIR: a fixed stand-in for the client build (rig/public), the same files on both sides.
  docker run -d --name "$P-$side" --network host --tmpfs /data -v "$HERE/public:/public:ro" \
    -e TZ=UTC -e HOST=127.0.0.1 -e "PORT=$(port_of "$side")" -e SQLITE_DB_PATH=/data/wealth_tracker.sqlite \
    -e PUBLIC_DIR=/public -e ALLOW_PASSWORD=true -e CAN_BE_RESET=true -e PEPPER_SECRET=rwa-pepper \
    "$image" >/dev/null
}
wait_ready() {
  local side=$1 i code
  for i in $(seq 1 ${READY_SECONDS:-120}); do
    # Up when the server answers HTTP at all. Any status counts, so a planted defect that turns every request into an
    # error is judged, not reported as a side that never started.
    code="$(curl -s -m 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$(port_of "$side")/api/heart" || true)"
    if [ "$code" != 000 ]; then echo "$side ready ($code)"; return 0; fi
    docker inspect -f '{{.State.Running}}' "$P-$side" 2>/dev/null | grep -q true || break
    sleep 1
  done
  echo "$side NOT ready" >&2; docker logs --tail 80 "$P-$side" >&2 || true; return 1
}
reset_side() { start_app "$1"; wait_ready "$1"; }
case "${1:-}" in
  fetch)
    mkdir -p "$RIG_DIR/src"
    clone_at "$OLD_REPO" "$OLD_SHA" "$RIG_DIR/src/old" ;;
  build-old) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$OLD_IMAGE" -f "$HERE/Dockerfile.old" "$RIG_DIR/src/old/server" ;;
  build-new) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$NEW_IMAGE" -f "$HERE/Dockerfile.new" "${2:-$PAIR_DIR/port}" ;;
  up) reset_side old; reset_side new ;;
  reset) reset_side "${2:?usage: rig.sh reset old|new}" ;;
  restart)
    [ "${2:-}" = new ] || { echo "usage: rig.sh restart new" >&2; exit 2; }
    reset_side new ;;
  logs) for s in old new; do docker logs "$P-$s" > "${2:?usage: rig.sh logs <dir>}/side-$s.log" 2>&1 || true; done ;;
  down)
    for s in old new; do docker rm -f -v "$P-$s" >/dev/null 2>&1 || true; done ;;
  *) echo "usage: rig.sh fetch|build-old|build-new [dir]|up|reset old|new|restart new|logs <dir>|down" >&2; exit 2 ;;
esac
