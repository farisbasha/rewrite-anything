---
type: change
---
Frame check: element frames are clipped to the visible scroll viewport on both sides, and an element a scroll view hides
completely is not on screen. Flutter's iOS semantics report clipped rects and UIKit full frames, so a tile cut by a navigation
bar no longer counts as moved.
