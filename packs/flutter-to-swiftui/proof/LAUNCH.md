# Launch check (before the registered run)

Card `contrib.pack-app.05`: every registered route opened on a local simulator, looking only at the port (no original, no comparison).
24 Dec 2026, Fida's Mac (Apple M2, Xcode 26.4.1), simulator iPhone 16 on iOS 18.3 (the only runtime there; the build was compiled
with `-target arm64-apple-ios18.0-simulator` for this check, the proof build targets iOS 26), `-D RWA_PROOF`, launch argument `-RwaRoute`.

| Route | Opens | What is on screen | Fixed before the run |
|---|---|---|---|
| `/` | yes | Today: large title, summary card (2 of 5 done), week strip with today selected, five habit cards (two struck through), FAB, navigation bar | nothing |
| `/stats` | yes | Stats tab selected (not registered on iOS; opened only to check the tab switch) | nothing |
| `/habit/h1` | yes | Drink water: back and delete buttons, three stat tiles ("Current streak" wraps), week checks, heatmap | nothing |
| `/new` | yes | the sheet below the top safe area, name field focused with the floating label, hint and steady caret, system keyboard, form scrolls | the field did not take focus when it was set in `onAppear` (set on the next run-loop turn now); `ViewThatFits` with two copies of the form never focused the visible one (one scroll view sized to the form now) |
