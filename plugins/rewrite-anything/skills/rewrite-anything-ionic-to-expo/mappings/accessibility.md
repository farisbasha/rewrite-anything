---
when: phase=port|fix, mode=app
level: should
check: review
evidence: packs/ionic-to-expo/proof/PORT-LOG.md entries 11, 13, 15 and 17 (runs 50687142528 to 50702729311) and the Ionic and Chromium sources named on each row
---
# Ionic (Angular) to Expo (React Native): what TalkBack meets

`rwa prove` compares the accessibility nodes of both apps. Add only nodes a TalkBack user of the original meets, each
mirroring a construct of the original's source; never a node added only so frames line up.

| id | Ionic (Chrome's tree) | Expo (React Native) | Why |
|---|---|---|---|
| a11y.01 | A clickable `ion-item` is one node named by its content, including a labelled icon (`aria-label="Favorite"`) | `accessible` item with the label built from its children's text and icon labels | Without the icon's label the schedule row has another name. |
| a11y.02 | Text in a light-DOM element (`span`, `ion-label`, `ion-text`) or a shadow div's own text (`.error-text`) is a box as wide as its glyphs | `alignSelf: 'flex-start'` on that text | A stretched text view is the row's width. |
| a11y.03 | Bare text slotted into a shadow host takes the host's inner box (`.list-header-inner`, the account row's `.input-wrapper`) | A `flex: 1` text in a stretched row | Its box is the row, not the glyphs. |
| a11y.04 | `ion-input` hides its label (`aria-hidden`); a filled field reads its value | Name the field with `accessibilityLabelledBy` pointing at the label text, not `accessibilityLabel` | A content description replaces the value. Whether TalkBack then reads the label is not checked on a device yet. |
| a11y.05 | An open modal, alert, action sheet or the menu sets `aria-hidden` on the page (overlays.js, menu.js) | Render blocking overlays and the open menu in their own window (`Modal`) | Hiding the page's views is not enough: the dump still lists them. |
| a11y.06 | The `ion-menu` host is a node (`role="navigation"`, `aria-label="menu"`); the WebView is a node named by the document title | Labelled host views with `collapsable: false` | View flattening removes a label-only view. |
