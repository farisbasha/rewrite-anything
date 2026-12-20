#!/usr/bin/env python3
"""usage: sqlq.py <database>  (one SELECT on stdin) -> JSON array of row objects. Read-only.
Runs the query in the rig's SQL Server container with FOR JSON (NULLs kept), so the judge reads the rows of one side's
database the same way for the original and the port. RWA_RIG_PREFIX names the container, as in rig.sh."""
import json, os, subprocess, sys

prefix = os.environ.get("RWA_RIG_PREFIX", "rwa-wa")
query = sys.stdin.read().strip().rstrip(";")
out = subprocess.run(
    ["docker", "exec", f"{prefix}-sql", "/opt/mssql-tools18/bin/sqlcmd", "-C", "-b", "-S", "localhost", "-U", "sa",
     "-P", "Rwa-proof-2026!", "-d", sys.argv[1], "-y", "0",
     "-Q", f"SET NOCOUNT ON; SELECT ({query} FOR JSON PATH, INCLUDE_NULL_VALUES) AS rows_json"],
    capture_output=True, text=True)
if out.returncode != 0:
    sys.exit(f"sqlcmd failed ({out.returncode}): {out.stdout.strip()} {out.stderr.strip()}")
# -y 0 (no width limit) prints the column name and a dashed line first; the JSON is the rest
lines = [l.rstrip("\r") for l in out.stdout.splitlines()][2:]
text = "".join(lines).strip()
print(json.dumps(json.loads(text) if text and text != "NULL" else []))
