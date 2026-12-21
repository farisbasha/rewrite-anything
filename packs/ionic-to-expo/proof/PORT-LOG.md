# Port log: ionic-to-expo

Written while porting, not after. Card `harness/contrib/pack/3-port.md`.

## What I read

- The original at its pin: `package.json`, `angular.json`, `capacitor.config.ts`, `android/` (manifest, `app/build.gradle`,
  `variables.gradle`, styles), `.github/workflows/CI.yml` and `capacitor-sync.yml`, `src/index.html`, `src/main.ts`, the
  environments, `app.routes.ts`, `app.component.*`, the tabs routes, every page template, the guards and `UserService`.
- `@capacitor/preferences` 8.0.1 (`PreferencesConfiguration.java`, `Preferences.java`) for where it stores data.
- This repository: `harness/contrib/pack-app.md`, `docs/flows.md` (A/A), `.github/workflows/android-proof.yml`,
  `scripts/android-proof-meta.mjs`, `examples/coronika-expo` and `packs/react-native-to-expo/proof/` (the model proof).

## Log

1. The production web configuration turned on Angular's service worker; in the WebView it showed an "Update available!"
   toast on some launches (run 50367091401). Switched to the original's own native-build commands (`npm run build`,
   `npx cap sync`), checked identical apart from the toast on the screens compared (pre-port.04).
2. The hook's `ion-button[aria-label="Filter"]` matched nothing: Ionic moves `aria-label` to the inner button (run 50367091401;
   the filter modal and popover did not open). Found by icon (pre-port.06).
3. The hook navigated while the start-up page was entering; login, signup and support came out 2 to 52 px lower in 1 or 2 of
   5 captures (run 50374600854). The hook now waits for the start-up page (pre-port.05).
4. The About popover opened at two places 92 px (35 CSS px) apart depending on when the hook pressed (runs 50382248289,
   50393296410): the page was still in its 40 px enter slide (`md.transition.js`). A tap in a flow after
   `waitForAnimationToEnd` placed it the same way every time. Registered as a flow checkpoint only (pre-port.07).
5. `hideKeyboard` pressed Back with the hardware keyboard and left the login page (run 50382248289) (pre-port.09).
6. The port was written from the brief (commits `082e1ce6` to `4f1d64c7`), never built on the Mac. Launch check, port alone
   (run 50659719899, `LAUNCH.md`): 13 of 13 routes open.
7. First full run, VOID (runs 50662175839 light, 50662185087 dark): the launch check had built "the original" from the port
   with the same source pin, and android-proof.yml keyed the cached original only by the pin and `examples/*/original/*`, so
   the port's APK was restored as the original. The original's package was missing on every screen ("not in front") and every
   flow was invalid. Nothing about the port was judged. Cache entry deleted; the key now carries the build command (#797).
8. **First complete run of the port, kept as is** (runs 50669937234 light, 50669946996 dark, port `2afad8bf`): screens
   **0 of 24** (light ink 38 to 88 %, dark 35 to 90 %), flow checkpoints **0 of 38** (no failed step). Largest cluster on every
   screen 62,052 px²: the band behind the navigation bar, black in the port, the theme's window background in the original.
9. Iteration 1: the navigation-bar band painted with the AppCompat DayNight window background (MAPPING "Window"), and CSS
   `line-height: normal` rounded in device pixels, not dp (the session text ran 0.3dp a line long; `src/ui/core.js`).
10. Iteration 1 result, kept as is (runs 50677401026 light, 50677410980 dark, port `b41a57c9`): screens **0 of 24**, flow
   checkpoints **0 of 38** (no failed step). The band cluster is gone (largest light 3,234 px², dark 1,277 px²); light ink
   57 to 99 %, dark 71 to 99 %. Login, signup and support pass ink in both appearances and fail only on element frames.
   Every 48 px toolbar button reads 2.3 dp wider and taller in the original than its CSS box: Chromium rounds a WebView
   node's bounds twice (enclosing rect in physical px, then `ScaleToEnclosingRect` to whole CSS px in
   `web_contents_accessibility_base.cc`, then `(int)(css * dpr)` in `AccessibilityNodeInfoBuilder.java`). A 48 px button at
   CSS 4..52 reads 7..139 px (2.7 dp, 50.3 dp wide), as captured. Reported to the coordinator; the port is not inflated.
11. Iteration 2, each change from source or a platform rule: CSS border widths floored in device pixels (Blink
   `ClampLineWidth`: 1px draws 2 device pixels at 2.625, React Native drew 3; schedule rows ran 1px long each); adjoining
   block margins collapsed (CSS 2.2 8.3.1: account h2/list, About h3/p, speaker p/hr); greedy line breaking (`textBreakStrategy`
   simple; Android's high-quality strategy wrapped the About paragraph onto a 10th line); no space between the speaker chips
   (Angular drops whitespace-only text nodes, `preserveWhitespaces` false by default); the tutorial h2 as wide as its text
   (a centred flex column does not stretch); inline text in generic elements at glyph width (session track, time, place;
   divider labels; the textarea's stacked label, unclipped); clickable items named from their content; open overlays and the
   open menu drawn in their own window, so the page under them leaves the element tree as Ionic's `aria-hidden` takes it out
   of Chrome's (`utils/overlays.js` applyRootLock, `menu.js`; a uiautomator dump lists views hidden only by
   `importantForAccessibility`).
   First dispatch of iteration 2 (runs 50683528231, 50683539699) cancelled before a result: its branch predated the judge
   change (amendment 1). Rebased on `be39978b` and dispatched again.
   Accessibility nodes touched in iteration 2, each one a node the original's own tree has (checked against the original's
   captured element list, run 50677401026). No node exists only to line frames up:
   - resized, not added (glyph width): the session's track `<span>`, its `<ion-text>` time and place (two text runs around
     a `<br>`), the divider's `<ion-label>` text, the textarea's `label` (stacked), the tutorial's `<h2 class="slide-title">`;
   - named, not added (an existing clickable view): the schedule's `<ion-item routerLink>` rows (an `<a>`), the speaker
     card's `<ion-item routerLink>` header, named from content with the avatar's `alt`;
   - added: one node per account row, mirroring `<ion-item (click)>` (account.html), which the original exposes under its
     text; the row's text is inside it, as in the original.
12. Iteration 2 result, kept as is, judge `be39978b` (runs 50687132181 light, 50687142528 dark, port `ed9626d7`): screens
   **8 of 24** (login, signup, support, account pass in both appearances; speaker CLOSE, largest cluster 198 / 184 px² in the
   photo), flow checkpoints **4 of 38**. Remaining causes found: text lines with a set line-height that is not a whole number
   of device pixels sit up to a pixel low and run half a pixel long (schedule rows, About, tutorial); list headers'
   boxes; the radio group's name; the WebView and menu host nodes missing in the overlay window. Rows partly under the
   tab bar read their full height in the original (Chromium clips a node only to the WebView viewport) and their visible
   strip in the port (Android clips to every ancestor): reported to the coordinator.
13. Iteration 3: line boxes placed as Blink places them (`ui/core.js` lineMetrics: Blink keeps the line height in 1/64 px
   and floors the half-leading above the ascent, NGLineHeightMetrics AddLeading; React Native's CustomLineHeightSpan rounds
   the line up to whole pixels and puts the larger half above); the extra height of each line given back from the bottom
   margin, measured from the laid-out line count. Within a multi-line paragraph each line stays a whole number of pixels
   apart (no fractional line pitch in React Native): a known drift. List headers: the text fills `.list-header-inner`, the
   box Chrome reports under its name. The appearance radio group named by its `aria-labelledby` header's rendered text
   (APPEARANCE). The overlay window's area carries the WebView's name and the open menu the ion-menu host's
   (`role="navigation"`, aria-label "menu", `menu.js` render). The speaker photo decoded smaller before the draw
   (`resizeMethod` resize), nearer to Chromium's mip-level downscale (cc `MipMapUtil::GetLevelForSize`). Correction after
   the run: the speaker's largest cluster was never the photo; it is the toolbar's Share icon ("mostly in Share"), whose
   buttons sit about 3 dp left of the original's. The decode change did nothing and was taken out in iteration 4.
14. Iteration 3 result, kept as is, judge `be39978b` (runs 50692204805 light, 50692214626 dark, port `0d2f65db`): screens
   **8 of 24** (menu CLOSE in dark, speaker CLOSE in both), flow checkpoints **4 of 38**; largest clusters down to 39 px²
   (light tutorial) and 18 px² (dark schedule) except the speaker toolbar. What remains is mostly ink in text: Chromium
   places glyphs at fractional advances (WebView text is laid out with subpixel positioning), while React Native's text
   paint has only ANTI_ALIAS_FLAG (TextLayoutManager.kt, 0.88), so Android rounds each advance to a whole pixel; word
   starts along a line drift by up to 3 px (session description: predicted from Roboto's hmtx at 42 px, fractional
   advances give the original's word starts and rounded ones the port's). No React Native style reaches the paint flags.
   Coordinator's decision (option c): recorded as a known difference (proof README); the port keeps stock `Text`, not a
   native text view added only to match Chrome's subpixel positioning; the screens it caps stay failing, no waiver.
15. Iteration 4 (judge `71c5fbc2`, amendment 2): the schedule's and speakers' `ion-content fullscreen` scroll under the tab
   bar with its height added to their bottom padding (content.css `.inner-scroll`, content.js readDimensions; the tab bar
   is laid over the tab pages, other pages end above it, the schedule's fixed fab stays above it); the tab bar 56px plus a
   1px border in device pixels. Fields named by their label's text node (`accessibilityLabelledBy`), not by a content
   description, so a filled field reads its value as Chrome's does; that TalkBack still announces the label (the label
   text sits in a `no-hide-descendants` wrapper) is NOT verified on a device, an open item; error texts at
   glyph width (the `.error-text` div's own text). Icon shapes given the icon colour each (ionicons `.ionicon { fill:
   currentColor }`; the filled star drew black). Label-only host views (the ion-menu host, the appearance radio group, the
   overlay window's WebView area) kept out of view flattening (`collapsable: false`). The Blink citation for the
   half-leading corrected to `CalculateLeadingSpace` (line_utils.cc).

16. Iteration 4 result, kept as is, judge `71c5fbc2` (runs 50697347074 light, 50697358189 dark, port `96926cbb`): screens
   **8 of 24** (login, signup, support, account in both; menu CLOSE in dark), flow checkpoints **4 of 38**. The fullscreen
   content brought the schedule's last row back, but the full-height tab scene then came before the tab bar in the
   dump's location-sorted child order, and the judge's covered-node rule dropped the bar's four tabs on every tab page.
   A judge change reading z order was ruled out: the platform `uiautomator dump` (AOSP android14
   AccessibilityNodeInfoDumper) writes no `drawing-order`. Coordinator's decision: back to a tab bar in flow, rows behind
   the bar recorded as a finding (proof README).
17. Iteration 5 (judge `71c5fbc2`): the tab bar in flow again, pages ending above it as Ionic's outlet does, height still
   56px plus a device-pixel border. The speaker toolbar's end buttons without the 4px end margin: Ionic adds
   `.buttons-last-slot` once, in the toolbar's `componentWillLoad` (toolbar.tsx), and the speaker's buttons render later
   inside `@if (speaker())`. The About location select at its 44px min-height, centred in the 48px item (select.scss,
   item.scss `align-items: center`). With the keyboard up the page ends at the IME's top, as Capacitor pads the decor view
   by the IME inset (SystemBars.java `initWindowInsetsListener`); RN's `keyboardDidShow` height is that inset minus the
   bars' (ReactRootView `checkForKeyboardEvents`). A labelled icon inside a clickable item adds its label to the item's
   name (the schedule's favourite star, `aria-label="Favorite"`).

18. Iteration 5 result, judge `71c5fbc2` (runs 50702720416 light, 50702729311 dark, port `2ed3c9cd`): screens **8 of 24**
   (speaker now CLOSE in both, largest cluster 36 px²; menu CLOSE in dark), flow checkpoints **6 of 38** (the filled login
   form now matches). What fails, by cause, every screen in both appearances: text ink on all eight failing screens
   (glyph advances; font sizes rounded up to whole device pixels, which explains the 20px and 14px toolbar titles and
   buttons of the filter, the 14px menu headers and the 12px error texts; the fractional line pitch of the About, tutorial, session
   and speaker paragraphs), the photos on tutorial, about and speakers (open; on the first tutorial slide the port's
   image is a plain bilinear 420 to 864 px upscale at (108, 590), mean error 0.03 against that model, while the original
   fits best as about 865.5 px at (108.25, 589.75), error 0.2: a geometry difference of about 1.5 px, not a filter, cause
   not found yet; `.slide-image { max-width: 80% }` of a 411.43px slide gives 864),
   and the rows behind the tab bar on schedule and speakers. Elements otherwise match. The error texts' 16 dp boxes in
   the original (14.1 in the port, both centred on the line) are not explained yet.

19. After iteration 5, the three open items checked against source before any change (no port change, no run).
   - Tutorial photo: fitting the original's first slide with bilinear, Mitchell and Catmull-Rom models of the 420 px asset
     gives the lowest error with bilinear in every geometry (at 864 px at (108, 590): 1.66, 1.67, 1.74; at 865.5 px at
     (108.25, 589.75): 0.20, 0.28, 0.45), so the difference is the drawn size, not the filter. Not a page-wide scale: the
     image top is where the port puts it (589.75 against 590), and on the login page (ledger run 50745238898) the
     left-anchored Login button has the same edges in both captures (55 and 525 px) while the centred logo and the
     right-hand Signup button sit 1 px further right in the original (logo ink 344 to 737 against 343 to 736, Signup 558
     to 1020 against 557 to 1019). That fits a layout viewport about 0.6 CSS px wider than the 411.43 dp window: 80 % of
     412 is 865.2 px, centred at 540.75. Chromium on Android does size the page in whole DIPs in places
     (`ViewAndroid::OnSizeChangedInternal`: `std::ceil(size_device_px.width() / scale)`, 1080 / 2.625 gives 412;
     `PhysicalDisplayAndroid`: display bounds by `scaleToEnclosingRect`, so `screen.width` 412), but current Blink lays the
     main frame out at the device-pixel size the browser sends (`new_size_device_px` from
     `RenderWidgetHostViewAndroid::GetRequestedRendererSizeDevicePx`, 1080 px; `WebViewImpl::UpdateMainFrameLayoutSize`),
     and the WebView version on the emulator image is not recorded. Without that version's source the port keeps
     411.43: a lead, not a change.
   - Error texts' 16 dp boxes: the node is the `.error-text` div with `role="alert"` (`renderHintText` in @ionic/core
     9.1.0 components/ion-input.js), 12px (`.input-bottom { font-size: 0.75rem }`), no line-height set on it or on any
     ancestor in Ionic 9.1's CSS or the app's SCSS, so `line-height: normal`: about 14.1 CSS px (37 device px) from
     Roboto's hhea metrics. Chromium reports CSS px 332 to 348, so the box is more than 15 CSS px. Not explained; no
     change.
   - `accessibilityLabelledBy`: in React Native 0.88.2 ReactEditText always installs a ReactAccessibilityDelegate
     (ReactEditText.kt), whose `onInitializeAccessibilityNodeInfo` looks the label view up by `nativeID` and calls
     `setLabeledBy` (ReactAccessibilityDelegate.kt). That TalkBack then reads the label was not checked on a device.
20. Ledger run [50745238898](https://github.com/farisbasha/rewrite-anything/actions/runs/50745238898), `main` at
   `9bae036a` (judge and port; the port is unchanged since iteration 5's `2ed3c9cd`), light, recorded on the `proofs`
   branch (`ionic-to-expo/2026-12-21-50745238898`, attested): verdict **fail**. Screens 4 of 12 pass (login, signup,
   support, account), speaker close, 7 fail, the same as iteration 5 light (About 90.31 % against 90.34 %). Flow
   checkpoints 2 of 19, against 3 of 19 in iteration 5 light: on the port, about-popover stopped at step 9 (tap "More
   options", which is in the port's 01-about elements) with an empty Maestro log, so 02-popover and 03-support were not
   reached; in iteration 5 the same port reached both. One occurrence, cause not known; the run was not repeated.

## Turned into rules

- pre-port.04: from entry 1
- pre-port.05: from entry 3
- pre-port.06: from entry 2
- pre-port.07: from entry 4
- pre-port.09: from entry 5

- text-and-layout css.01: entry 11 (iteration 2); css.02, css.03, text.03: entry 11; text.01, text.02: entries 10, 13;
  text.04: entries 14, 18; layout.01, layout.02, layout.04: entries 17, 18; layout.03: entries 15, 16; icon.01: entry 15
- accessibility a11y.01: entries 11, 17; a11y.02, a11y.03: entries 11, 13; a11y.04: entry 15; a11y.05, a11y.06: entries
  11, 13, 15

## Not turned into rules

- The tutorial, About and speakers photos (entries 18, 19): measured; a wider layout viewport fits, not shown from source.
- The error texts' 16 dp boxes in the original (entries 18, 19): not explained.
- `accessibilityLabelledBy` (entry 19): the code path is read, TalkBack not checked on a device.
- The about-popover stop in the ledger run (entry 20): one occurrence, cause not known.
- The speaker photo decode change (entry 13): it changed nothing and was taken out.
