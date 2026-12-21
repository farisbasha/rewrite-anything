---
type: fix
---
App check: an `aria-hidden` text that is also off screen (a chart library's measuring span) is no longer asked for as a screen-reader label; a text inside a control belongs to the control the tree puts it in, not to a smaller control of a dialog or drawer lying over it; and the Android capture no longer reads an empty labelled field's name from the screen as its typed value.
