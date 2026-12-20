# Launch check of the port (contrib.pack-app.05)

The port alone, on the registered device (hosted emulator API 34 `google_apis` x86_64, pixel_6, light), every registered route
and the About popover opened by its deep link `ioniconfexpo://<route>` after the seed. Config:
`port-check/rewrite-anything.config.json` (the port on both sides; the original neither built nor captured). Only the port's
screenshots were looked at.

| Run | Port commit | Result |
|---|---|---|
| 50659719899 | `4f1d64c7` | 13 of 13 open and stay in front |

| Route | Opens | Seen on the port |
|---|---|---|
| `/tutorial` | yes | first slide, Skip |
| `/schedule` | yes | schedule list, chips, share button, tab bar |
| `/schedule-filter` | yes | filter modal, toggle off, ten tracks checked |
| `/menu` | yes | side menu over the schedule, Schedule selected, logged-in items, appearance |
| `/session` | yes | session 5 with its five action rows |
| `/speakers` | yes | speaker cards |
| `/speaker` | yes | Burt Bear header, biography, three chips |
| `/about` | yes | venue photo, text, details, wifi |
| `/about-popover` | yes | the options popover over the about page |
| `/login` | yes | logo, two inputs, Login and Signup |
| `/signup` | yes | logo, two inputs, Create |
| `/support` | yes | logo, message field, Submit |
| `/account` | yes | avatar, Jordan Lee, five rows |

Nothing was changed after this run before the registered run.
