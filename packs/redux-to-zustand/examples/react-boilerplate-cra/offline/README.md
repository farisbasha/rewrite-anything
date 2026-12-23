# Offline fonts

The original's `public/index.html` links one Google Fonts stylesheet (Inter 300, 400, 500, 700). A capture must not read the
network, so both build scripts run `apply.sh` on their output: the `<link>` address points at this local copy instead. Nothing
else changes. `src/index.tsx` waits for Inter with FontFaceObserver and then adds `fontLoaded` to `<body>`; with the local copy that
happens on both sides as it does online.

| File | What it is | Fetched |
|---|---|---|
| `inter.css` | the four `latin` `@font-face` rules of `https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;700&display=swap` as served to Chrome 130 on Linux (whole response sha256 `d4a9acdd…461e`), the font address made local, the other subsets dropped (every text of the application is in the latin range) | 23 December 2026 |
| `inter-v21-latin.woff2` | `https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2` (one variable font for all four weights), sha256 `7607354f…aa90`. Inter, SIL Open Font License 1.1, The Inter Project Authors (github.com/rsms/inter) | 23 December 2026 |
