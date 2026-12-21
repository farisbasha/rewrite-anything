# Launch check: the port alone (contrib.pack-app.05)

Before the registered run, every registered route was opened in the port only, on the run's kind of device: `android-proof.yml`
with [launch.config.json](launch.config.json), whose "original" is the port itself (`launch-original.sh` builds it). No original
was built or captured, nothing of the original was compared. The screenshots were looked at one by one.

| Route | Run 50661620383 (light) | Run 50663235762 (dark) |
|---|---|---|
| `/` list | opens: 6 rows, FAB; bitmaps a third of their size | opens, as written |
| `/menu` | opens, menu shown | opens, menu shown |
| `/add` | opens, title focused; no keyboard bar | opens; no keyboard bar |
| `/edit?id=…01` | opens, the to-do's text, date and time | opens, as written |
| `/date?id=…01` | opens, the picker over the form | opens, the picker over the form |
| `/settings` | opens; checkbox a third of its size | opens, checkbox checked (dark) |
| `/about` | opens; icon a third of its size, e-mail not underlined | opens; e-mail not underlined |
| `/reminder?id=…03` | opens; snooze icon a third of its size | opens, as written |

Fixed after these runs (PORT-LOG.md, launch entries 1 to 3): the density read before Flutter's first frame (run 50661620383, fixed
before run 50663235762), the forced keyboard of the forms and the underline of the e-mail link (both after run 50663235762).
