---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/jquery-to-vue/proof/PREREG.md
---
# Before the port

- pre-port.01 List every plugin the page loads and which elements it is applied to; note each plugin's version from its file header.
- pre-port.02 List every handler (`.on`, `.submit`, `.click`, delegated `$(document).on`, inline `onclick`) with its event and element, and write a flow state for each one a person can trigger.
- pre-port.03 Type with real key events (`keys`) wherever a handler listens to the keyboard.
- pre-port.04 Find the state that lives only in the DOM (field values, `display`, option texts, rows) and name the `ref` each piece becomes.
- pre-port.05 List every `fadeIn`, `fadeOut`, `slideUp` and `animate` call with its duration, and set `"clock": "running"` in the flow when there is one.
- pre-port.06 A backend that keeps what the flow writes is reset before each capture run, and the writing states come last in the flow.
- pre-port.07 Photographs of people in the original are replaced, on both sides and before each capture, by neutral pictures of the same file name, pixel size and format, pinned by hash; the pinned original is never edited.
