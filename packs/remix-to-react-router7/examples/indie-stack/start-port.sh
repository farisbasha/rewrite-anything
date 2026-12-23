#!/usr/bin/env bash
# Starts the built port for the capture (web-proof.json `portServer`). Usage: start-port.sh <built-dir> <port>
# Same database, fixture rows and environment as start-original.sh; only the server differs: react-router-serve, the server of
# React Router 7 framework mode, in place of remix-serve.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
app="$(cd "${1:?built dir}" && pwd)"
dir="${RWA_R2RR7_DB_DIR:-${TMPDIR:-/tmp}/rwa-remix-to-react-router7}"
mkdir -p "$dir" && rm -f "$dir/port.db"*
node "$here/db/db.mjs" "$dir/port.db" "$app/prisma/migrations/20220713162558_init/migration.sql" "$here/db/seed.sql"
cd "$app"
# the workflow artifact that carries the built folder drops hidden folders and symbolic links: generate the Prisma client
# (node_modules/.prisma) again when it is missing, and start the server by its file rather than through node_modules/.bin
test -d node_modules/.prisma/client || node node_modules/prisma/build/index.js generate >/dev/null
export DATABASE_URL="file:$dir/port.db" SESSION_SECRET=rwa-proof-session-secret NODE_ENV=production PORT="${2:?port}"
exec node node_modules/@react-router/serve/bin.js ./build/server/index.js
