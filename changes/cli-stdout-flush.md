---
type: fix
---
Output piped from a command (for example `rwa web compare --json | jq`) was cut at 64 KiB because the CLI exited before the pipe was drained. It now waits for stdout and stderr to flush before exiting.
