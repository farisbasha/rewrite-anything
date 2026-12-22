---
type: fix
---
Android element frames: when two full-screen pages are stacked in one window, the page in front is taken from the
application's view tree (`dumpsys activity top`, the drawing order) instead of uiautomator's list order. A Xamarin.Forms
modal page (added after the page it covers) was dropped and the hidden page under it judged; react-native-screens
transparent modals keep the result they had. Without a readable view tree the old rule applies.
