---
type: fix
---
Web to Expo check: the in-app walker sees an `expo-linear-gradient` view on Android, where the gradient is an absolute-fill child beside the content, and a control drawn as `Pressable > View` has that view (its skin, when it covers the control) as its painted box, as a web `<button>` paints its own: what sits on either is no longer reported "not painted".
