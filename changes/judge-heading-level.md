---
type: fix
---
Structure check (web to web): a heading keeps its level. An `h2` rendered as `h1` (same classes, same look), or a heading that
became plain text, is now a `role` finding. The web driver records the level (aria-level, else the tag); older recordings use the tag.
