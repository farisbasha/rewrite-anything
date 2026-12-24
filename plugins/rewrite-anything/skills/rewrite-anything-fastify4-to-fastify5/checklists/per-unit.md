---
when: phase=port|fix, mode=api
level: should
check: review
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Per unit

- per-unit.01 Read the original unit and everything it calls, hooks and plugins included.
- per-unit.02 Change only what Fastify 5 or a plugin's new major needs; keep every other line and dependency (`deps.02`).
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 Write a comment next to each change naming the Fastify 5 or plugin change it answers, so the next reader does not "clean it up".
- per-unit.06 When you restore an old default (helmet headers, the semicolon delimiter, static dotfiles), write it as an explicit option, not as a patch of the plugin.
