---
type: change
---
Frame check: when the original's elements were read inside an Android WebView, the port's frames are measured the way
Chromium reports a web node (enclosing rect in whole CSS px, each edge back to pixels and truncated) before the comparison.
A 48 px button in a WebView reads 2.3 dp larger than its box, so an exact native port failed the 2 pt tolerance. Native
originals are unchanged.
