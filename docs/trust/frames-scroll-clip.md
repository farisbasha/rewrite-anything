# Element frames clipped to the visible scroll viewport

**Change.** The frame check (`extractElements`, `src/modes/app/comparators/frames.ts`) clips each element to the scroll
viewports it sits in, on both sides, and leaves out an element a scroll viewport hides completely. It compares what a user
sees.

**Why.** Flutter's iOS semantics report every rect clipped to its scroll viewport and skip nodes clipped away
(`_SemanticsGeometry` in `rendering/object.dart`, `isHidden` in `SemanticsObject.mm`, Flutter 3.50.3). UIKit reports a view's
full frame. So a tile cut by a navigation bar, or a field under the keyboard, was "off" by the clipped height in every
Flutter-versus-native comparison, while the visible part matched.

**What counts as a scroll viewport** (Maestro's iOS hierarchy has no view types):

- a node with a scroll indicator among its direct children ("Vertical scroll bar, 2 pages": UIKit's `UIScrollView`), or
- a node with a direct child as wide as it that runs past it vertically, or as high as it that runs past it horizontally (its
  scroll content: a SwiftUI `List` lists no indicator nodes).

Plain views do not clip: UIKit draws a subview that sticks out (a floating field label 9 pt above its box), so it keeps its full
frame. Android hierarchies are flat (uiautomator already reports visible bounds) and are unchanged, except a WebView's nodes (below).

**WebView originals** (`clipToWebScrollers`, `src/modes/app/drivers/android/uidump.ts`, 2026-12-21). Chromium reports a web
node unclipped by its scroll containers (`GetUnclippedRootFrameBoundsRect` in `web_contents_accessibility_base.cc`, clamped
only to the WebView's viewport in `AccessibilityNodeInfoBuilder.java` convertWebRectToAndroidCoordinates), so a row half
under a tab bar reads its full height while a native port's view reads its visible strip (`View#getBoundsOnScreen(bounds,
true)`). Each node inside a WebView is clipped to every ancestor between it and the WebView that the same capture marks
`scrollable="true"`, and left out when they hide it completely. A capture that marks no scroll container is left as it is,
and the other side of the comparison is never used. Tests: `test/webview-scroll-clip.test.ts`.

**Tests** (`test/frames-scroll-clip.test.ts`, written first; main's judge fails 3 of them): an element half out of view gets the
same clipped frame on both sides; a real 6 pt offset inside the visible area is still `off`; an element scrolled fully out is
not on screen; an overflowing child of a plain view keeps its frame; nested viewports clip by each; a SwiftUI list without
indicator nodes clips the same as React Native's.

**Self-test** (`rwa selftest --compare docs/trust/selftest.json`): byte-identical before and after (planted defects caught
87/123, false alarms 4/15 benign probes and 0/5 clean pairs, real earlier defects 6/6).

**Re-judge of every committed capture set** (`scripts/trust/rejudge-app.mjs`, 48 screens, 11 with element frames: Android and
iOS): byte-identical, no flip. A first version that clipped only by scroll indicators flipped driftnote-swiftui `search`
from pass to close (the React Native side lists indicators, the SwiftUI side does not), which is why the second signal exists.

**Re-judge of recorded iOS ledger boards** (with both builds; the old build reproduces every recorded verdict):

| Board | Screen | Recorded | Re-judged |
|---|---|---|---|
| flutter-to-expo, run 50452693661 | today | close ("Meditate" d=11, cut by the navigation bar) | **pass** |
| flutter-to-expo, run 50452693661 | habit | pass | pass |
| flutter-to-expo, run 50452693661 | new | close ("Goal" d=9, cut by the keyboard) | **pass** |
| expo-to-flutter, run 50370111147 | settings, new, edit, today, habit | pass | pass |

The two flips are fail to pass, so they need a second reviewer (`docs/policies/judge-changes.md`, rule 4).
