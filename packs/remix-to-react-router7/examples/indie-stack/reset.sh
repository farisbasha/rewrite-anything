#!/usr/bin/env bash
# Puts one side's database back to the fixture rows before each capture run (web-proof.json `reset`): the flow signs up a user,
# saves a note and deletes one. The server keeps running; only the rows change. Usage: reset.sh original|port
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dir="${RWA_R2RR7_DB_DIR:-${TMPDIR:-/tmp}/rwa-remix-to-react-router7}"
case "${1:?original or port}" in original | port) ;; *) exit 2 ;; esac
test -f "$dir/$1.db"
node "$here/db/db.mjs" "$dir/$1.db" "$here/db/seed.sql"
