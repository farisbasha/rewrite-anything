#!/bin/bash
# Rig contract for `rwa` API proofs (docs/api-proofs.md), for "prisma-examples orm/express on Prisma ORM 7 vs its Prisma 8
# upgrade". Linux + Docker. Commands:
#   fetch                 clone the pinned original (pins.env) into $RIG_DIR/src/old and check the SHA
#   build-old             docker build the original (rig/Dockerfile.old, context orm/express)
#   build-new [port-dir]  docker build the port (default: ../port next to this rig)
#   up                    both sides, each with its own PostgreSQL
#   reset old|new         a fresh PostgreSQL, set up by the ORIGINAL's Prisma 7 CLI on both sides (see prep_db), and a
#                         fresh application process, ready
#   restart new           the same as `reset new`, from the image the last `build-new` made (the seeded-defect runner)
#   logs <dir>            side-old.log, side-new.log and the two database set-up logs into <dir>
#   down                  stop and remove everything this rig started
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PAIR_DIR=$(cd "$HERE/.." && pwd)
RIG_DIR=${RIG_DIR:-$PAIR_DIR/work}
. "$PAIR_DIR/pins.env"
P=${RWA_RIG_PREFIX:-rwa-pp}
NET=$P-net
OLD_IMAGE=${RWA_RIG_OLD_IMAGE:-rwa-pp-old}
NEW_IMAGE=${RWA_RIG_NEW_IMAGE:-rwa-pp-new}
PG_IMAGE=mirror.gcr.io/library/postgres:17.7
port_of() { case $1 in old) echo "${RWA_RIG_PORT_OLD:-18411}" ;; *) echo "${RWA_RIG_PORT_NEW:-18412}" ;; esac; }
db_url() { echo "postgresql://postgres:rwa-pg-pass@$P-pg-$1:5432/blog"; }

clone_at() { # repo sha dir
  if [ ! -d "$3/.git" ]; then git clone -q "$1" "$3"; fi
  git -C "$3" fetch -q origin "$2" 2>/dev/null || true
  git -C "$3" checkout -q "$2"
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || { echo "pin mismatch in $3" >&2; exit 1; }
  [ -z "$(git -C "$3" status --porcelain)" ] || { echo "the original's checkout is not clean" >&2; exit 1; }
}
net() { docker network inspect "$NET" >/dev/null 2>&1 || docker network create "$NET" >/dev/null; }
start_pg() {
  local side=$1 i
  docker run -d --name "$P-pg-$side" --network "$NET" --tmpfs /var/lib/postgresql/data -e TZ=UTC \
    -e POSTGRES_PASSWORD=rwa-pg-pass -e POSTGRES_DB=blog "$PG_IMAGE" >/dev/null
  for i in $(seq 1 60); do
    # pg_isready over TCP: the image's init phase answers on the socket only, then restarts.
    if docker exec "$P-pg-$side" pg_isready -h 127.0.0.1 -U postgres -d blog >/dev/null 2>&1; then return 0; fi
    sleep 1
  done
  echo "postgres ($side) not ready" >&2; docker logs --tail 40 "$P-pg-$side" >&2 || true; return 1
}
# The database both sides start from is the one the ORIGINAL makes, on both sides: its own Prisma 7.0.0 CLI creates the
# tables as its README says (`prisma migrate dev --name init`) and runs its seed (prisma/seed.ts). So the port meets an
# existing Prisma 7 database with data and a _prisma_migrations table, which is what an upgrade meets in production.
prep_db() {
  local side=$1
  docker run --rm --name "$P-prep-$side" --network "$NET" -e TZ=UTC -e "DATABASE_URL=$(db_url "$side")" "$OLD_IMAGE" \
    sh -c 'npx prisma migrate dev --name init && npx prisma db seed' >"$RIG_DIR/prep-$side.log" 2>&1 \
    || { echo "database set-up ($side) failed" >&2; tail -40 "$RIG_DIR/prep-$side.log" >&2; return 1; }
}
start_app() {
  local side=$1 image=$OLD_IMAGE
  [ "$side" = new ] && image=$NEW_IMAGE
  docker run -d --name "$P-$side" --network "$NET" -p "127.0.0.1:$(port_of "$side"):3000" -e NODE_ENV=production -e TZ=UTC \
    -e "DATABASE_URL=$(db_url "$side")" "$image" >/dev/null
}
wait_ready() {
  local side=$1 i code
  for i in $(seq 1 ${READY_SECONDS:-120}); do
    # Up when the server answers HTTP at all, so a planted defect that turns every request into a 500 is judged, not
    # reported as a side that never started.
    code="$(curl -s -m 3 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$(port_of "$side")/users" || true)"
    if [ "$code" != 000 ]; then echo "$side ready ($code)"; return 0; fi
    docker inspect -f '{{.State.Running}}' "$P-$side" 2>/dev/null | grep -q true || break
    sleep 1
  done
  echo "$side NOT ready" >&2; docker logs --tail 80 "$P-$side" >&2 || true; return 1
}
stop_side() { docker rm -f -v "$P-$1" "$P-pg-$1" >/dev/null 2>&1 || true; }
reset_side() { mkdir -p "$RIG_DIR"; net; stop_side "$1"; start_pg "$1"; prep_db "$1"; start_app "$1"; wait_ready "$1"; }
case "${1:-}" in
  fetch)
    mkdir -p "$RIG_DIR/src"
    clone_at "$OLD_REPO" "$OLD_SHA" "$RIG_DIR/src/old" ;;
  build-old) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$OLD_IMAGE" -f "$HERE/Dockerfile.old" "$RIG_DIR/src/old/$OLD_SUBDIR" ;;
  build-new) docker build ${DOCKER_BUILD_FLAGS:-} --progress=plain -t "$NEW_IMAGE" -f "$HERE/Dockerfile.new" "${2:-$PAIR_DIR/port}" ;;
  up) reset_side old; reset_side new ;;
  reset) reset_side "${2:?usage: rig.sh reset old|new}" ;;
  restart)
    [ "${2:-}" = new ] || { echo "usage: rig.sh restart new" >&2; exit 2; }
    reset_side new ;;
  logs)
    for s in old new; do
      docker logs "$P-$s" > "${2:?usage: rig.sh logs <dir>}/side-$s.log" 2>&1 || true
      cp "$RIG_DIR/prep-$s.log" "$2/prep-$s.log" 2>/dev/null || true
    done ;;
  down)
    for s in old new; do stop_side "$s"; done
    docker network rm "$NET" >/dev/null 2>&1 || true ;;
  *) echo "usage: rig.sh fetch|build-old|build-new [dir]|up|reset old|new|restart new|logs <dir>|down" >&2; exit 2 ;;
esac
