---
type: feature
---
`ionic-to-expo` (experimental) gets its first port: the Ionic team's conference application rebuilt with native Expo views (`examples/ionic-conference-expo`). On the hosted emulator 8 of 24 screens pass (login, signup, support and account in light and dark) and 6 of 38 flow checkpoints; the text-heavy screens differ by how React Native draws text (whole-pixel glyph advances and font sizes, line pitch), recorded as known differences. Planted defects: 3 of 4 judged caught (14 on screens the faithful port already fails are not judged; 3 of those are not evidence, caught on the faithful build too). Two new rule files: text and layout, and accessibility nodes.
