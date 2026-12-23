#!/bin/sh
# usage: sqlq-pg.sh old|new   SQL on stdin -> JSON array of row objects (read-only transaction)
{ echo "BEGIN READ ONLY;"; echo "SELECT coalesce(json_agg(t),'[]'::json) FROM ("; sed "s/;[[:space:]]*$//"; echo ") t;"; } \
  | docker exec -i "${RWA_RIG_PREFIX:-rwa-pp}-pg-${1:?old|new}" psql -U postgres -d blog -At -q
