---
type: fix
---
Structure check (web to web): a form field matched by its name is now compared on its current value even when one side is empty,
so a field the port leaves filled where the original emptied it (or the other way round) is reported. Before, the value was only
compared when both sides had one.
