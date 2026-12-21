---
when: phase=plan|scaffold, mode=app
level: must
check: review
evidence: examples/minimal-todo-flutter/PREREG.md
---
# Before the port

- pre-port.01 The original builds from a pinned commit with its own Gradle wrapper and the JDK it needs; unpublished dependencies come from their pinned source; every build edit is listed (`examples/minimal-todo-compose/original/build-original.sh` is a template).
- pre-port.02 Below targetSdk 26 Android letterboxes the original on tall screens: prove on a 16:9 device (`emu_profile=pixel_2`).
- pre-port.03 A route hook in a scratch copy opens every screen and state (menus, dialogs) with the app's own extras.
- pre-port.04 The same fixture goes into both apps through the original's file and preference names (`run-as`, debuggable Release builds of both); the port reads those files, not Flutter's own preference store (screens.02).
- pre-port.05 Write down, before porting, what the port may ask the platform for (facts: paths, preferences, keyboard calls, text measurements) and what it may not (bitmaps drawn by Android, platform views).
- pre-port.06 Fetch the sources of the libraries the original uses at its versions (AppCompat, Design, every view library) and the platform resources: sizes and colours are read there, never from a capture.
