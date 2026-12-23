#!/bin/bash
# Rig contract for `rwa` API proofs (see docs/api-proofs.md). Commands:
#   fetch                 clone the pinned FastAPI original (and the spec repo) into $RIG_DIR, verify the SHAs
#   build-old             docker build the original (rig/Dockerfile.old)
#   build-new [port-dir]  docker build the port (default: ../port next to this rig); extra `docker build` flags come from
#                         $DOCKER_BUILD_FLAGS
#   up                    start both sides (one PostgreSQL, a database per side)
#   reset old|new         fresh database, service running and ready
#   restart new           recreate only the port from the image build-new made, on a fresh database
#   logs <dir>            write side-old.log and side-new.log into <dir>
#   down                  stop and remove everything this rig started
# All containers use the host network: each side listens on 127.0.0.1 behind one nginx front (rig/nginx.conf, the same
# Host header for both) and reaches PostgreSQL there.
# RWA_RIG_AA=1: the new side runs the ORIGINAL's image too (the A/A check of the request list, before any port exists).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PAIR_DIR=$(cd "$HERE/.." && pwd)
RIG_DIR=${RIG_DIR:-$PAIR_DIR/work}
. "$PAIR_DIR/pins.env"
OLD_IMAGE=rwa-fa2-old
NEW_IMAGE=rwa-fa2-new
PGPORT=15361
PGPASS=rwa-fa2-pg-pass
# The original reads SECRET_KEY from the environment (app/core/settings/app.py); the port signs with the same value.
SECRET_KEY=rwa-fa2-secret
# a function, not `declare -A`: stock macOS bash 3.2 has no associative arrays
# what the judge calls (the nginx front) and where each service listens behind it
port_of() { case $1 in old | fastapi) echo 18361 ;; *) echo 18362 ;; esac; }
svc_port_of() { case $1 in old | fastapi) echo 18371 ;; *) echo 18372 ;; esac; }
container_of() { case $1 in old | fastapi) echo rwa-fa2-old ;; *) echo rwa-fa2-new ;; esac; }
db_of() { case $1 in old | fastapi) echo fastapi ;; *) echo axum ;; esac; }
# Every table of the original's one migration (app/db/migrations/versions/fdf8821871d7_main_tables.py); alembic_version stays.
TABLES="users, followers_to_followings, articles, tags, articles_to_tags, favorites, commentaries"

clone_at() { # repo sha dir
  if [ ! -d "$3/.git" ]; then git clone -q "$1" "$3"; fi
  git -C "$3" fetch -q origin "$2" 2>/dev/null || true
  git -C "$3" checkout -q "$2"
  [ "$(git -C "$3" rev-parse HEAD)" = "$2" ] || { echo "pin mismatch in $3" >&2; exit 1; }
}
wait_ready() {
  local side=$1 i
  for i in $(seq 1 240); do
    if curl -fs -m 2 -o /dev/null "http://127.0.0.1:$(port_of "$side")/api/tags"; then return 0; fi
    sleep 0.5
  done
  echo "$side NOT ready" >&2
  docker logs --tail 40 "$(container_of "$side")" >&2 || true
  return 1
}
psqlx() { docker exec -i rwa-fa2-pg psql -p $PGPORT -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
running() { [ "$(docker inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = true ]; }
start_side() {
  local side=$1 image=$NEW_IMAGE db
  db=$(db_of "$side")
  case $side in old | fastapi) image=$OLD_IMAGE ;; esac
  [ "${RWA_RIG_AA:-}" = 1 ] && image=$OLD_IMAGE
  docker rm -f "$(container_of "$side")" >/dev/null 2>&1 || true
  psqlx -d "$db" -c "drop schema public cascade; create schema public" >/dev/null
  # Both sides get the same settings: the database URL, the secret key and the port. The original migrates the empty
  # schema at start (alembic upgrade head), the port creates the same tables at start.
  docker run -d --name "$(container_of "$side")" --network host -e "PORT=$(svc_port_of "$side")" \
    -e "DATABASE_URL=postgresql://postgres:$PGPASS@127.0.0.1:$PGPORT/$db" -e "SECRET_KEY=$SECRET_KEY" "$image" >/dev/null
}
# autovacuum=off: the original reads an article's tags without ORDER BY (app/db/queries/sql/articles.sql,
# get-tags-for-article-by-slug), so their order is whatever plan PostgreSQL picks. With autovacuum on, autoanalyze
# writes table statistics during a run; TRUNCATE keeps them, so the next run of the original started with the last
# run's statistics, PostgreSQL picked the index plan (tags in byte order) instead of the fresh-database plan (tags in
# insertion order), and the noise run differed from the first run (issue 937). Without autoanalyze every run plans
# from the same empty statistics, whatever ran before and however long a run takes; the port sends the same SQL text,
# so it gets the same plan. Both sides share this server.
start_pg() {
  docker rm -f -v rwa-fa2-pg >/dev/null 2>&1 || true
  docker run -d --name rwa-fa2-pg --network host --tmpfs /var/lib/postgresql/data -e POSTGRES_PASSWORD=$PGPASS \
    --health-cmd "pg_isready -p $PGPORT -U postgres" --health-interval 2s --health-retries 30 \
    postgres:17-alpine postgres -c port=$PGPORT -c fsync=off -c autovacuum=off >/dev/null
  local i
  for i in $(seq 1 60); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' rwa-fa2-pg)" = healthy ] && break
    sleep 1
  done
  [ "$(docker inspect -f '{{.State.Health.Status}}' rwa-fa2-pg)" = healthy ] || { echo "postgres not healthy" >&2; return 1; }
  psqlx -d postgres -c "create database fastapi" -c "create database axum" >/dev/null
}
start_front() {
  docker rm -f rwa-fa2-front >/dev/null 2>&1 || true
  docker run -d --name rwa-fa2-front --network host -v "$HERE/nginx.conf:/etc/nginx/nginx.conf:ro" \
    mirror.gcr.io/library/nginx:1.27-alpine >/dev/null
}
case "${1:-}" in
  fetch)
    mkdir -p "$RIG_DIR/src"
    clone_at "$OLD_REPO" "$OLD_SHA" "$RIG_DIR/src/old"
    clone_at "$SPEC_REPO" "$SPEC_SHA" "$RIG_DIR/spec" ;;
  build-old)
    docker build -q -t $OLD_IMAGE -f "$HERE/Dockerfile.old" "$RIG_DIR/src/old" ;;
  build-new)
    if [ "${RWA_RIG_AA:-}" = 1 ]; then
      # A/A: the "port" image is the original, built from its own pinned checkout.
      "$0" fetch
      docker build -q -t $NEW_IMAGE -f "$HERE/Dockerfile.old" "$RIG_DIR/src/old"
      exit 0
    fi
    # shellcheck disable=SC2086
    docker buildx build ${DOCKER_BUILD_FLAGS:-} --load -q -t $NEW_IMAGE -f "$HERE/Dockerfile.new" "${2:-$PAIR_DIR/port}" ;;
  restart)
    # the seeded-defect runner builds a changed port with build-new, then restarts the port on a fresh schema. The
    # original is restarted on a fresh schema too: a long-running original keeps its connections and the tables'
    # planner statistics from the runs before, and PostgreSQL then picks another plan (another row order) for its
    # unordered queries than for a fresh port.
    [ "${2:-}" = new ] || { echo "usage: rig.sh restart new" >&2; exit 2; }
    start_side old; start_side new; wait_ready old; wait_ready new ;;
  up)
    start_pg
    start_front
    start_side old
    start_side new
    wait_ready old; wait_ready new ;;
  reset)
    s=${2:?usage: rig.sh reset old|new}
    case $s in old | fastapi | new | axum) ;; *) echo "unknown side $s" >&2; exit 2 ;; esac
    # Later resets empty the application tables and restart the identity counters: neither side keeps state outside
    # the database, and with autovacuum off (start_pg) no table statistics survive either, so this is a fresh database
    # for both. RIG_FULL_RESET=1 recreates the container instead.
    if running "$(container_of "$s")" && [ -z "${RIG_FULL_RESET:-}" ]; then
      psqlx -d "$(db_of "$s")" -c "truncate $TABLES restart identity cascade" >/dev/null
    else
      start_side "$s"
    fi
    wait_ready "$s" ;;
  logs)
    d=${2:?usage: rig.sh logs <dir>}
    docker logs rwa-fa2-old > "$d/side-old.log" 2>&1 || true
    docker logs rwa-fa2-new > "$d/side-new.log" 2>&1 || true ;;
  down)
    docker rm -f -v rwa-fa2-old rwa-fa2-new rwa-fa2-pg rwa-fa2-front >/dev/null 2>&1 || true ;;
  *) echo "usage: rig.sh fetch|build-old|build-new|up|restart new|reset old|new|logs <dir>|down" >&2; exit 2 ;;
esac
