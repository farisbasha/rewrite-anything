---
type: feature
---
`rwa setup --global`: a one-time step after `npm i -g rewrite-anything` that writes a small user-level entry for Claude Code (`~/.claude/skills/rewrite-anything`), Codex (`~/.agents/skills/rewrite-anything`, a section in `~/.codex/AGENTS.md`) and Gemini CLI (a section in `~/.gemini/GEMINI.md`), so "migrate this app to Fastify with rewrite-anything" reaches the CLI in any project. `--undo` removes it; your own text is never touched. `rwa --help` shows a one-line tip until it is set up.
