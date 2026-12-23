#!/bin/bash
# Rig contract for `rwa` API proofs (see docs/api-proofs.md). Commands:
#   fetch                 clone the pinned original (and the spec repo) into $RIG_DIR/src, verify the SHAs
#   build-old             docker build the original
#   build-new [port-dir]  docker build the port (default: ../port next to this rig); extra `docker build` flags
#                         come from $DOCKER_BUILD_FLAGS (the fresh re-proof passes --pull --no-cache --build-arg RWA_FRESH=1)
#   up                    start both sides (each with its own database)
#   reset old|new         fresh database, service running and ready
#   restart new           recreate only the new side (container + its own database) from the current image and wait
#                         until ready; the old side is left untouched (used after `build-new` by the seeded-defect run)
#   logs <dir>            write side-old.log and side-new.log into <dir>
#   down                  stop and remove everything this rig started
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PAIR_DIR=$(cd "$HERE/.." && pwd)
RIG_DIR=${RIG_DIR:-$PAIR_DIR/work}
. "$PAIR_DIR/pins.env"
NET=rwa-mp-net
OLD_IMAGE=rwa-mp-old
NEW_IMAGE=rwa-mp-new
# a function, not `declare -A`: stock macOS bash 3.2 has no associative arrays
port_of() { case $1 in old) echo 18381 ;; *) echo 18382 ;; esac; }

clone_at() { # repo sha dir
  if [ ! -d "$3/.git" ]; then git clone -q "$1" "$3"; fi
  git -C "$3" fetch -q origin "$2" 2>/dev/null || true
  git -C "$3" checkout -q "$2"
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || { echo "pin mismatch in $3" >&2; exit 1; }
}
wait_ready() {
  local side=$1 i
  for i in $(seq 1 90); do
    if curl -fs -m 2 -o /dev/null "http://127.0.0.1:$(port_of "$side")/api/tags"; then echo "$side ready"; return 0; fi
    sleep 1
  done
  echo "$side NOT ready" >&2; docker logs --tail 40 "rwa-mp-$side" >&2 || true; return 1
}
start_db() {
  local side=$1 i
  if [ "$side" = old ]; then
    # standalone, as the original was deployed
    docker run -d --name "rwa-mp-db-old" --network $NET --tmpfs /data/db "$MONGO_OLD_IMAGE" >/dev/null
    for i in $(seq 1 60); do
      [ "$(docker exec rwa-mp-db-old mongo --quiet --eval 'db.isMaster().ismaster' 2>/dev/null)" = true ] && return 0
      sleep 1
    done
    echo "mongodb (old) not ready" >&2; return 1
  fi
  # mongosh throws on rs.status() before rs.initiate (NotYetInitialized), hence the try
  docker run -d --name "rwa-mp-db-new" --network $NET --tmpfs /data/db "$MONGO_NEW_IMAGE" \
    mongod --replSet rs0 --bind_ip_all >/dev/null
  for i in $(seq 1 60); do
    if docker exec rwa-mp-db-new mongosh --quiet --eval \
      "let r; try { r = rs.status().ok } catch (e) { r = rs.initiate({_id: 'rs0', members: [{_id: 0, host: 'rwa-mp-db-new:27017'}]}).ok } r" \
      2>/dev/null | grep -q '^1$'; then break; fi
    sleep 1
  done
  for i in $(seq 1 60); do
    [ "$(docker exec rwa-mp-db-new mongosh --quiet --eval 'db.hello().isWritablePrimary' 2>/dev/null)" = true ] && return 0
    sleep 1
  done
  echo "mongodb (new) not primary" >&2; return 1
}
db_uri() {
  case $1 in old) echo "mongodb://rwa-mp-db-old:27017/conduit" ;;
    *) echo "mongodb://rwa-mp-db-new:27017/conduit?replicaSet=rs0" ;; esac
}
start_app() {
  local side=$1 image=$OLD_IMAGE
  [ "$side" = new ] && image=$NEW_IMAGE
  # NODE_ENV=production is the original's deployment mode: it reads MONGODB_URI and SECRET only then (app.js,
  # config/index.js) and its error handler leaves out the stack. The same variables go to both sides.
  docker run -d --name "rwa-mp-$side" --network $NET -p "127.0.0.1:$(port_of "$side"):3000" \
    -e NODE_ENV=production -e SECRET=rwa-jwt-secret -e PORT=3000 \
    -e "MONGODB_URI=$(db_uri "$side")" "$image" >/dev/null
}
stop_side() {
  docker rm -f -v "rwa-mp-$1" "rwa-mp-db-$1" >/dev/null 2>&1 || true
}
case "${1:-}" in
  fetch)
    mkdir -p "$RIG_DIR/src"
    clone_at "$OLD_REPO" "$OLD_SHA" "$RIG_DIR/src/old"
    clone_at "$SPEC_REPO" "$SPEC_SHA" "$RIG_DIR/spec" ;;
  build-old) docker build -q -t $OLD_IMAGE -f "$HERE/Dockerfile.old" "$RIG_DIR/src/old" ;;
  build-new) docker build ${DOCKER_BUILD_FLAGS:-} -q -t $NEW_IMAGE -f "$HERE/Dockerfile.new" "${2:-$PAIR_DIR/port}" ;;
  up)
    docker network inspect $NET >/dev/null 2>&1 || docker network create $NET >/dev/null
    for s in old new; do stop_side $s; start_db $s; start_app $s; done
    wait_ready old; wait_ready new ;;
  reset)
    s=${2:?usage: rig.sh reset old|new}
    stop_side "$s"; start_db "$s"; start_app "$s"; wait_ready "$s" ;;
  restart)
    [ "${2:-}" = new ] || { echo "usage: rig.sh restart new" >&2; exit 2; }
    stop_side new; start_db new; start_app new; wait_ready new ;;
  logs) for s in old new; do docker logs "rwa-mp-$s" > "${2:?usage: rig.sh logs <dir>}/side-$s.log" 2>&1 || true; done ;;
  down)
    for s in old new; do stop_side $s; done
    docker network rm $NET >/dev/null 2>&1 || true ;;
  *) echo "usage: rig.sh fetch|build-old|build-new|up|reset old|new|restart new|logs <dir>|down" >&2; exit 2 ;;
esac
