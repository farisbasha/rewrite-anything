---
type: fix
---
Structure check (web): an image that Chrome leaves out of its accessibility tree (aria-hidden, role presentation or none, `alt=""`
with no other name) is no longer counted as an image item. GatsbyImage's hidden sizer image was paired with the port's one picture.
Its pixels are still compared.
