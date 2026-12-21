---
when: phase=port|fix, mode=app
level: should
check: review
evidence: examples/minimal-todo-flutter/PORT-LOG.md
---
# Per screen

- per-unit.01 Read the screen's layout XML, its Activity and Fragment, the styles it inherits and the library views it inflates.
- per-unit.02 Port the logic too: formats, what code changes after inflation (colours set in code, `setMaxLines`, visibility), keyboard calls, results passed back.
- per-unit.03 Every dimension through `pxSize` / `pxOffset`, every LinearLayout through `Linear`, every text through `ViewText` (layout.01, layout.02, text.02).
- per-unit.04 Give each view that the original exposes to accessibility the same label and the same box: a TextView its text, a clickable view its content description, an EditText its text, a TextInputLayout its hint.
- per-unit.05 Run the check for this screen, read the element table first (a frame more than 2 dp off names its cause), fix one cause per iteration and log it in PORT-LOG.md with the run.
- per-unit.06 Note every rule used in `MAPPING.md`.
