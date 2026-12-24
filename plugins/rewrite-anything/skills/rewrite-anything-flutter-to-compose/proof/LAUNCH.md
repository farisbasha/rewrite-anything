# Launch check (before the registered run)

Card `contrib.pack-app.05`: every registered route opened on the run's kind of device, looking only at the port.

No Android emulator could run on the machines of this port (the local Mac was below its disk floor; the build Mac has no Android
SDK), so the routes were opened on the hosted emulator of `android-proof.yml` (pixel_6, API 34) in the first branch runs, looking
only at the port's capture (`runs/<screen>/0001/native.png`) before reading any comparison. This is a deviation from the card: the
launch and the first comparison ran in the same job.

| Route | Opens | Seen in |
|---|---|---|
| `/` | yes | runs 51520471512 and 51521734652, `runs/today/0001/native.png` |
| `/stats` | yes | same runs, `runs/stats/0001/native.png` |
| `/habit/h1` | yes | same runs, `runs/habit/0001/native.png` |
| `/new` | yes, the sheet over Today with the name field focused | same runs, `runs/new/0001/native.png` |

No route needed a fix to open.
