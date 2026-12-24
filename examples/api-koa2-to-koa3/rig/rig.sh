#!/bin/bash
# Rig contract for `rwa` API proofs (docs/api-proofs.md), for "kails on Koa 2 vs its Koa 3 upgrade".
# Linux + Docker. Each side has its own Docker network with its own PostgreSQL on tmpfs, reached by host name on 5432
# (Sequelize gives Postgres port 5432 when the config names none, and kails' config names none); only the application's
# port is published. No Redis runs: kails passes its URL to `createClient` in a form redis 4 ignores, so it dials
# 127.0.0.1:6379 inside its own container, finds nothing, and its cache middleware stays off on both sides (it is written to
# work without Redis).
#   fetch | build-old | build-new [port-dir] | up | reset old|new | restart new | logs <dir> | down
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PAIR_DIR=$(cd "$HERE/.." && pwd)
RIG_DIR=${RIG_DIR:-$PAIR_DIR/work}
. "$PAIR_DIR/pins.env"
P=${RWA_RIG_PREFIX:-rwa-kk}
OLD_IMAGE=${RWA_RIG_OLD_IMAGE:-rwa-kk-old}
NEW_IMAGE=${RWA_RIG_NEW_IMAGE:-rwa-kk-new}
PG_IMAGE=mirror.gcr.io/library/postgres:16-alpine
port_of() { case $1 in old) echo "${RWA_RIG_PORT_OLD:-18451}" ;; *) echo "${RWA_RIG_PORT_NEW:-18452}" ;; esac; }
net_of() { echo "$P-net-$1"; }
image_of() { case $1 in old) echo "$OLD_IMAGE" ;; *) echo "$NEW_IMAGE" ;; esac; }

clone_at() { # repo sha dir
  if [ ! -d "$3/.git" ]; then git clone -q "$1" "$3"; fi
  git -C "$3" fetch -q origin "$2" 2>/dev/null || true
  git -C "$3" checkout -q "$2"
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || { echo "pin mismatch in $3" >&2; exit 1; }
  [ -z "$(git -C "$3" status --porcelain)" ] || { echo "the original's checkout is not clean" >&2; exit 1; }
}
start_pg() {
  local side=$1 i
  # The app container is still attached on a reset, so it goes first; the network is kept and made only when missing.
  docker rm -f -v "$P-$side" "$P-pg-$side" >/dev/null 2>&1 || true
  docker network inspect "$(net_of "$side")" >/dev/null 2>&1 || docker network create "$(net_of "$side")" >/dev/null
  docker run -d --name "$P-pg-$side" --network "$(net_of "$side")" --tmpfs /var/lib/postgresql/data \
    -e POSTGRES_USER=kails -e POSTGRES_PASSWORD=kails -e POSTGRES_DB=kails -e TZ=UTC "$PG_IMAGE" \
    postgres -c fsync=off -c full_page_writes=off >/dev/null
  for i in $(seq 1 60); do
    # pg_isready answers during the image's init restart too; a real query over TCP only after init.
    if docker exec "$P-pg-$side" psql -h 127.0.0.1 -U kails -d kails -tAc 'select 1' 2>/dev/null | grep -qx 1; then return 0; fi
    sleep 1
  done
  echo "postgres ($side) not ready" >&2; docker logs --tail 40 "$P-pg-$side" >&2 || true; return 1
}
start_app() {
  local side=$1
  docker rm -f "$P-$side" >/dev/null 2>&1 || true
  # The CMD runs the migrations (sequelize-cli, the original's own) and then the server.
  docker run -d --name "$P-$side" --network "$(net_of "$side")" -p "127.0.0.1:$(port_of "$side"):$(port_of "$side")" -e TZ=UTC -e NODE_ENV=production -e "PORT=$(port_of "$side")" \
    -e SECRET_KEY_BASE=rwa-proof-secret -e SERVE_STATIC_PRO=true -e ASSET_HOST_PRO= -e HOST_NAME_PRO=127.0.0.1 \
    -e "DATABASE_HOST_PRO=$P-pg-$side" -e DATABASE_USERNAME_PRO=kails -e DATABASE_PASSWORD_PRO=kails -e DATABASE_NAME_PRO=kails \
    "$(image_of "$side")" >/dev/null
}
wait_ready() {
  local side=$1 i code
  for i in $(seq 1 ${READY_SECONDS:-120}); do
    code="$(curl -s -m 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$(port_of "$side")/about" || true)"
    if [ "$code" != 000 ]; then echo "$side ready ($code)"; return 0; fi
    docker inspect -f '{{.State.Running}}' "$P-$side" 2>/dev/null | grep -q true || break
    sleep 1
  done
  echo "$side NOT ready" >&2; docker logs --tail 80 "$P-$side" >&2 || true; return 1
}
seed() {
  local side=$1
  # Two users and two articles (rig/seed.js), with the side's own bcrypt and pg; it fails the rig when the seed is short.
  docker run --rm --network "$(net_of "$side")" -e "PG_HOST=$P-pg-$side" -v "$HERE/seed.js:/app/rig-seed.js:ro" \
    "$(image_of "$side")" node /app/rig-seed.js
}
reset_side() { start_pg "$1"; start_app "$1"; wait_ready "$1"; seed "$1"; }
case "${1:-}" in
  fetch) mkdir -p "$RIG_DIR/src"; clone_at "$OLD_REPO" "$OLD_SHA" "$RIG_DIR/src/old" ;;
  build-old) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$OLD_IMAGE" -f "$HERE/Dockerfile.old" "$RIG_DIR/src/old" ;;
  build-new) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$NEW_IMAGE" -f "$HERE/Dockerfile.new" "${2:-$PAIR_DIR/port}" ;;
  up) reset_side old; reset_side new ;;
  reset) reset_side "${2:?usage: rig.sh reset old|new}" ;;
  restart) [ "${2:-}" = new ] || { echo "usage: rig.sh restart new" >&2; exit 2; }; reset_side new ;;
  logs) for s in old new; do docker logs "$P-$s" > "${2:?usage: rig.sh logs <dir>}/side-$s.log" 2>&1 || true; done ;;
  down) for s in old new; do docker rm -f -v "$P-$s" "$P-pg-$s" >/dev/null 2>&1 || true; docker network rm "$(net_of "$s")" >/dev/null 2>&1 || true; done ;;
  *) echo "usage: rig.sh fetch|build-old|build-new [dir]|up|reset old|new|restart new|logs <dir>|down" >&2; exit 2 ;;
esac
