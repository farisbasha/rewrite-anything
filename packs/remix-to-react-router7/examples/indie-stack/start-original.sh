#!/usr/bin/env bash
# Starts the original for the capture (web-proof.json `originalServer`): a fresh SQLite database from the original's own
# migration and the fixture rows (db/seed.sql), then the original's own server, `remix-serve ./build/index.js`, on <port>.
# Runs in the foreground; SIGTERM stops it (exec). Usage: start-original.sh <built-dir> <port>
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
app="$(cd "${1:?built dir}" && pwd)"
dir="${RWA_R2RR7_DB_DIR:-${TMPDIR:-/tmp}/rwa-remix-to-react-router7}"
mkdir -p "$dir" && rm -f "$dir/original.db"*
node "$here/db/db.mjs" "$dir/original.db" "$app/prisma/migrations/20220713162558_init/migration.sql" "$here/db/seed.sql"
cd "$app"
export DATABASE_URL="file:$dir/original.db" SESSION_SECRET=rwa-proof-session-secret NODE_ENV=production PORT="${2:?port}"
# by its file, not node_modules/.bin: the built folder travels as a workflow artifact, which keeps no symbolic link
exec node node_modules/@remix-run/serve/dist/cli.js ./build/index.js
