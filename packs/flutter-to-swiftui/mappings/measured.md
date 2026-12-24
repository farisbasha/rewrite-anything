---
when: phase=port|fix, mode=app
level: should
check: rwa prove
evidence: packs/flutter-to-swiftui/proof/PORT-LOG.md
---
# Flutter to SwiftUI: measured on the simulator

What Flutter does on iOS and SwiftUI has to reproduce, found on the hosted iPhone 16 simulator (iOS 26.5, scale 3) with Flutter 3.50.3.
Each rule names the branch run of `ios-proof.yml` that showed it; the code is in `examples/streaks/Sources/`.

## Layout

| id | Flutter | SwiftUI | Why |
|---|---|---|---|
| layout.01 | `SizedBox(width: 34)` in a narrower cell: tight constraints clamp it to the cell | compute the clamped width, `min(34, cellWidth)`, and pass it to the frame | `.frame(width: 34)` overflows the cell; the habit page's week circles were 0.7 pt too wide each and the page failed at 95.15 % (run 51522748697 against 51529901914). |

## Accessibility

| id | Flutter | SwiftUI | Why |
|---|---|---|---|
| a11y.01 | a standalone `Text` node: its frame is the line box (font size × height, even leading included) | `.contentShape(.accessibility, Rectangle())` on the text after its line-box padding; only on texts that are their own element | SwiftUI's text element is the glyph box, 3 pt short of Flutter's (run 51522748697). On every text it exposed the texts inside labelled cards (run 51529901914). |
| a11y.02 | `InkWell` on a card holding a `Checkbox`-like switch: the card a container, the switch its own node | put the card's tap on a background behind the row (`.background { Color.clear.contentShape(Rectangle()).onTapGesture(...) }`), not on the row | A gesture on the row made the row one element that took the switch's value; the switch's frame became the tile's (d = 307 pt, runs 51529901914 to 51542643597; fixed in 51551690251). |
| a11y.03 | `TextFormField` with `OutlineInputBorder`: one node, the decorated box (353 × 56) | the element's shape on the 56 pt box, `.accessibilityElement(children: .combine)` | Combined alone, the floating label above the outline made the frame 63 pt tall (run 51534820474). |

## Input

| id | Flutter | SwiftUI | Why |
|---|---|---|---|
| input.01 | `TextField(autofocus: true)` in a sheet | set the `@FocusState` on the next run-loop turn (`.task { try? await Task.sleep(for: .milliseconds(50)); focused = true }`); one form in a `ScrollView`, never two in `ViewThatFits` | A focus set in `onAppear` is dropped before the view is in a window, and `ViewThatFits` focused the hidden copy; the sheet came up blank (launch check, `proof/LAUNCH.md`). |
