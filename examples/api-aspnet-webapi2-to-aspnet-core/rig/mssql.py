#!/usr/bin/env python3
"""usage: mssql.py <database>  (one SELECT on stdin) -> JSON array of row objects. Read-only.
Runs the query in the rig's SQL Server container with FOR JSON (NULLs kept), so the judge reads the rows of one side's
database the same way for the original and the port. RWA_RIG_PREFIX names the container, as in rig.sh.
Every call is also appended to <tmp>/<prefix>-mssql.log (`rig.sh logs` copies it), so a read that comes back empty can
be told apart from a read that failed to parse."""
import json, os, subprocess, sys, tempfile

prefix = os.environ.get("RWA_RIG_PREFIX", "rwa-wa")
query = sys.stdin.read().strip().rstrip(";")
out = subprocess.run(
    ["docker", "exec", f"{prefix}-sql", "/opt/mssql-tools18/bin/sqlcmd", "-C", "-b", "-S", "localhost", "-U", "sa",
     "-P", "Rwa-proof-2026!", "-d", sys.argv[1], "-y", "0",
     "-Q", f"SET NOCOUNT ON; SELECT ({query} FOR JSON PATH, INCLUDE_NULL_VALUES) AS rows_json"],
    capture_output=True, text=True)
with open(os.path.join(tempfile.gettempdir(), f"{prefix}-mssql.log"), "a") as log:
    log.write(json.dumps({"db": sys.argv[1], "query": query, "code": out.returncode,
                          "stdout": out.stdout[:400], "stderr": out.stderr[:400]}) + "\n")
if out.returncode != 0:
    sys.exit(f"sqlcmd failed ({out.returncode}): {out.stdout.strip()} {out.stderr.strip()}")
# With -y 0 (no width limit) sqlcmd 18 prints the value alone, without the column name and its line of dashes (seen in
# run 50694638086; a header, if a build prints one, is skipped): the JSON text (FOR JSON in a scalar subquery is one
# nvarchar(max) value, wrapped over lines) or NULL when the query returns no row. Anything else is an error, never [].
lines = [l.rstrip("\r") for l in out.stdout.splitlines()]
dashes = next((i for i, l in enumerate(lines) if l.strip() and set(l.strip()) == {"-"}), None)
text = "".join(lines[dashes + 1:] if dashes is not None else lines).strip()
if text == "NULL":
    print("[]")
elif text.startswith("["):
    print(json.dumps(json.loads(text)))
else:
    sys.exit(f"mssql.py: no JSON in the sqlcmd output: {out.stdout[:400]!r}")
