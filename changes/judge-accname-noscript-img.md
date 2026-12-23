---
type: fix
---
Structure check (web): the name of a link or button taken from its content now follows Chrome's accessibility tree: an image inside
adds its alt text, and a `<noscript>` adds nothing while scripting is on (with scripting off its rendered content counts).
