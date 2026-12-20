#!/usr/bin/env bash
# Puts the mock API back to its seed data (mock-api/data.mjs) before every capture run of either side: the flow signs in,
# favourites, follows, comments and publishes, and the second run of the noise pair must start from the same data.
# Usage: reset.sh original|port
set -euo pipefail
api="${WEB_PROOF_API:-http://127.0.0.1:18095}"
curl -fsS -X POST "$api/__reset" >/dev/null
