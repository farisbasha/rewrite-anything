---
type: fix
---
API access matrix: the anonymous and role cells no longer get credentials back from the config-level `headers` (a global `Cookie` or `Authorization` was re-added, so those cells were never anonymous). A proof with credentials in global headers may get matrix findings it did not get before.
