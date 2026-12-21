---
type: feature
---
`rwa setup [--to <target>]`: the first command an agent runs. It finds the agent it runs in (Claude Code, Codex, Cursor, Gemini CLI by their documented variables; else the agent files in the project; else all), writes its rules, MCP entry and, for Claude Code, the rwa-loop skill and the pack skill into `.claude/skills/`, and prints what to run next in the same session. `rwa --help`, the README (the npm page) and llms.txt now open with the steps for an agent, so "migrate this app to Fastify with rewrite-anything" is enough. Also: `rwa init --agent gemini|auto`, the MCP tool `start_migration` (`rwa start --to <target>` for MCP-only agents), and the rwa-loop skill says how to start without an install or a migration.
