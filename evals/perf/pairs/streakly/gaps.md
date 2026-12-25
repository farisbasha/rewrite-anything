
**Feature gaps (read every number above with these).** The Expo original has these; the ports do not:
- Compose and SwiftUI: reminder scheduling (notifications) and the reminder time wheels, haptics, the splash overlay,
  drag to reorder, swipe actions, confetti.
- Compose only: the Android home-screen widget (the original's modules/streakly-widget, with its own data copy and queued
  checks; the iOS original has no widget).
- SwiftUI only: animations (the port draws the end states; Compose has the original's main animations).
- Both ports follow the system dark mode, like the original.
Sources: examples/streakly-compose/MAPPING.md and examples/streakly-swiftui/MAPPING.md ("Not ported"), checked against the
port sources.
