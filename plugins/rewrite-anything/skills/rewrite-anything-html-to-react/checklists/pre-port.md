---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/html-to-react/proof/PREREG.md
---
# Before the port

- pre-port.01 List every page file with its address, its `<title>`, the script tags it loads and the forms it has; the scripts differ per page.
- pre-port.02 Diff the header, the mobile menu and the footer of every page file against the home page's; write each difference down before making one layout.
- pre-port.03 List every script behaviour by the DOM it changes (classes, inline styles, attributes, `localStorage`, `location`) and the event that starts it.
- pre-port.04 List what loads from other hosts (fonts, icon scripts, images, maps) and decide how both sides get the same files.
- pre-port.05 Write a flow state per page and per behaviour, with the original's addresses (`/pages/x.html`, `?search=`), and both viewports: a control that only the phone shows gets a selector that also matches something harmless on the desktop.
- pre-port.06 Capture the original twice at a phone and a desktop size with `--console`, a running clock when a script animates with `requestAnimationFrame` or `setTimeout`, and open every capture before writing the state list.
