# ionic-conference-app: original file to port file

The port rebuilds the Ionic Angular application (ionic-team/ionic-conference-app at
d79ae17f7b3f5c272b3d446e04066cc88a774fc2, MIT, `LICENSE-original`) as React Native views on Expo SDK 58.1 / React Native
0.88.2 / React 19.3 (the versions of `examples/coronika-expo`). No WebView. Every size, colour and text comes from the
original's templates, SCSS and TypeScript, from `@ionic/core` 9.1.0 (`dist/collection/components/<c>/<c>.md.css` and
`.js`, `css/core.css`, `css/typography.css`, `css/structure.css`, `css/normalize.css`, `css/palettes/dark.class.css`),
from ionicons 8.1.1 or from a platform rule named below. Nothing comes from a capture, a hierarchy dump or judge output.
Rule ids are those of `packs/ionic-to-expo`.

## Native project and build

| Original | Port | Rules |
|---|---|---|
| `android/` (Capacitor 8.7.1, `MainActivity extends BridgeActivity`, `AppTheme.NoActionBar`, `ionicconf` VIEW intent filter added by `original.patch`) | none committed: `expo prebuild` generates it from `app.json` (Continuous Native Generation); package `dev.rewriteanything.ionicconf_expo`, scheme `ioniconfexpo` | pre-port |
| `package.json` (Angular 22, Ionic 9.1.0, Capacitor plugins) | `package.json`: expo ~58.1.3, react 19.3.0, react-native 0.88.2, `@react-navigation/{native,stack,bottom-tabs}`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` (stack navigator), `@react-native-async-storage/async-storage` 2.2.0, `react-native-svg` 15.16.0, `expo-system-ui` (needed by `userInterfaceStyle: automatic` on Android so the system appearance reaches the app); all at coronika's versions. Lockfile made with `npm install --package-lock-only`. | modules |
| `@capacitor/preferences` | AsyncStorage, same keys (`src/services/storage.js`) | |
| `@capacitor/status-bar` `StatusBar.hide()` | React Native's own `<StatusBar hidden />` (`src/App.js`), no new dependency | see "Window" |
| `@capacitor/splash-screen`, `@capacitor/haptics`, `@capacitor/keyboard`, `@capacitor/app` | not used: no page calls haptics or the keyboard plugin; the app plugin only serves the route hook (`Linking.getInitialURL`) | |
| `build-original.sh` / `original.patch` route hook | `build.sh` (debuggable Release, `RWA_DEFECT` -> `src/rwaDefectId.js`, as coronika), `src/rwaRoute.js` | |
| `src/assets/img/*`, `src/assets/data/data.json` | copied unchanged to `src/assets/` (`LICENSE-assets.md`) | |
| ionicons SVGs | `src/icons.js`, generated from `ionicons/dist/svg/<name>.svg` 8.1.1 (39 icons), drawn by `Icon` (`src/ui/core.js`) with fill and stroke = the icon colour (icon.css `:host { fill: currentColor }`, `:host .ionicon { stroke: currentColor }`) | |

## Application files

| Original | Port |
|---|---|
| `src/main.ts`, `src/index.html` | `index.js`, `src/App.js` (root view named "Ionic Conference App", the document `<title>`) |
| `src/app/app.routes.ts`, `pages/tabs-page/routes.ts`, the three guards | `src/nav.js` (url table, `navigateByUrl` with Ionic's `root` / `forward` / `replaceUrl` directions, `canMatch` tutorial guard, `canActivate` login guard, `canDeactivate` support guard), `src/App.js` (root stack, tabs with a stack per tab) |
| `src/app/app.component.{html,scss,ts}` | `src/App.js` (appearance, login state with the 300ms delay of `updateLoggedInStatus`, menu state), `src/AppMenu.js` (the menu) |
| `pages/tabs-page/tabs-page.{html,ts}` | `src/ui/tabs.js`, `TabsPage` in `src/App.js` |
| `pages/tutorial/*` | `src/pages/Tutorial.js` |
| `pages/schedule/*` | `src/pages/Schedule.js` |
| `pages/schedule-filter/*` | `src/pages/ScheduleFilter.js` |
| `pages/session-detail/*` | `src/pages/SessionDetail.js` |
| `pages/speaker-list/*` | `src/pages/SpeakerList.js`, `src/pages/speakerImages.js` |
| `pages/speaker-detail/*` | `src/pages/SpeakerDetail.js` |
| `pages/about/*`, `pages/about-popover/about-popover.ts` | `src/pages/About.js` |
| `pages/map/*` | `src/pages/Map.js` |
| `pages/login/*`, `pages/signup/*`, `pages/support/*`, `pages/account/*` | `src/pages/Login.js`, `Signup.js`, `Support.js`, `Account.js`; logos `src/ui/AppIcon.js` |
| `providers/user.service.ts` | `src/services/user.js` (favourites in memory, `user:login` / `user:signup` / `user:logout` events) |
| `providers/conference.service.ts`, `location.service.ts` | `src/services/conference.js` (same processing and filter; the session sort parses "8:00 am" by hand instead of `new Date('1970/01/01 …')`) |
| `src/theme/variables.scss`, Ionic palettes | `src/theme.js` (light: the literal fallbacks of every `var(--x, fallback)`; dark: `.ion-palette-dark.md`) |
| Ionic components | `src/ui/core.js` (text, icons, shadows), `toolbar.js`, `list.js`, `forms.js`, `overlays.js`, `page.js`, `tabs.js` |

## Window (rule 6 of the brief)

- `@capacitor/android` 8.7.1 (`npm pack`, read in `capacitor/src/main/java`): no `setDecorFitsSystemWindows(false)` or
  `enableEdgeToEdge` anywhere, so on API 34 (below Android 15's enforced edge-to-edge) the activity window fits the system
  bars. `plugin/SystemBars.java` pads the decor view by `systemBars() | displayCutout()` insets and gives the WebView CSS
  safe-area insets of 0 (non-passthrough branch), so Ionic's `--ion-safe-area-top` is 0.
- `@capacitor/status-bar` 8.0.4 `StatusBar.java hide()`: `WindowInsetsControllerCompat.hide(WindowInsetsCompat.Type.statusBars())`;
  it does not change `layoutInDisplayCutoutMode`, so Android's default cutout mode applies: with the status bar hidden, a
  portrait window does not extend into the cutout area (Android `LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT`), and the band is
  drawn black.
- The original window ends above the navigation bar (fits system windows).
- The port: an Expo / React Native 0.88 app is always edge-to-edge, so `src/App.js` hides the status bar with React
  Native's `StatusBar`, reads `react-native-safe-area-context`'s insets (with the status bar hidden, the top inset is the
  cutout's, 0 without a cutout) and pads top and bottom in black; the page area in between is the area the WebView had.
  The navigation bar is left as the system draws it.

- Behind the gesture navigation bar the original's window shows its theme's window background (the bar is drawn over the
  decor view). The theme is `AppTheme.NoActionBar` < `Theme.AppCompat.DayNight.NoActionBar`
  (`android/app/src/main/res/values/styles.xml` of the original); AppCompat's `android:colorBackground` is
  `background_material_light` = `material_grey_50` `#fafafa`, night `background_material_dark` = `material_grey_850` `#303030`
  (androidx.appcompat `res/values/colors_material.xml`). DayNight follows the system night mode, so the port paints the
  bottom inset with that colour from the system scheme, not from the in-app appearance. First full run (50669937234 /
  50669946996): the port's black band there was the largest diff cluster of every screen.

## Value rules

| Rule | Source | Port |
|---|---|---|
| Font | core.css `html.md { --ion-default-font: "Roboto", "Helvetica Neue", sans-serif }`: Android's system Roboto, React Native's default family | no `fontFamily` |
| `line-height: normal` | Blink: ascent and descent rounded to whole px (`FontMetrics::AscentDescentWithHacks`), Roboto hhea 1900 / 500 / 2048 | `normalLineHeight(size)` = round(0.9277 size) + round(0.2441 size): 12px -> 14, 14 -> 16, 16 -> 19, 20 -> 24 |
| Explicit line heights | typography.css h1-h6 `line-height: 1.2`; label.md.css p `1.25rem`; tutorial.scss p `1.5`; about.scss p `130%`; normalize.css `button { line-height: 1 }`, `.button-native { line-height: 1 }` | given per Text |
| px | the WebView viewport is `width=device-width, initial-scale=1` (index.html): 1 CSS px = 1 dp | sizes copied as dp |
| `em` letter spacing | CSS em of the element's font size | absolute dp (`0.06em` of 14px = 0.84) |
| Shadows | header.md.css, button.md.css, card.md.css, fab-button.md.css, popover.md.css, alert.md.css, menu.md.css | the same CSS lists as React Native `boxShadow` |
| Default p margins | the UA stylesheet `p { margin: 1em 0 }` | 16px at 1rem, 14px in the tutorial |
| `<img>` of an SVG without size | CSS 2.1 10.3.2: width from the containing block, then `max-width: 150px` | 150 x 150 logo; the line box adds the strut descent (4px), so `.login-logo` is its 200px min-height |
| Colours | theme.js, one comment per value | |

## Components (md)

| Ionic | Values used | Port |
|---|---|---|
| ion-toolbar / ion-title | min-height 56px; title padding 0 20px, 20px, 500, 0.0125em, colour `--ion-toolbar-color` fallback `#424242` (dark `#fff`) | `toolbar.js` |
| ion-buttons | margin 4px at the start / end slot; icon-only clear buttons 3rem square, icon 1.8em of 14px; text buttons padding 3px 8px, min-height 32px, radius 2px | `ToolbarIconButton`, `ToolbarTextButton` |
| ion-menu-button / ion-back-button | 3rem, icon 1.5rem `menu-sharp`; back 48px, `arrow-back-sharp` 1.5rem | `MenuButtonView`, `BackButton` |
| ion-header / ion-footer | md shadow, `ion-no-border` none | `Header`, `Footer` |
| ion-list / ion-item / ion-label | list padding 8px 0, inset margin 16px radius 2px; item padding-start 16, inner padding-end 16, min-height 48, inner bottom border `rgba(0,0,0,.13)` (dark `#363636`), `full` lines on the item (49px); label margin 10px 0; label h3 14px normal, p 14px / 20px `#666666` | `list.js` |
| ion-item-divider | min-height 30, padding 16, bottom border, colour `#999999` (dark `#717171`), label margin 13px 0 10px | `ItemDivider` |
| ion-list-header | min-height 45, padding-left 16, 14px | `ListHeader` |
| ion-input / ion-textarea stacked solid | wrapper min-height 56 (input), padding 0 16, `#f2f2f2`, top radius 4, 1px bottom border gray; label translateY(50%) scale(0.75) from the top left; bottom area padding-top 5px, error 12px danger; focus `#d9d9d9` / `#404040` and a 2px highlight; textarea control padding-bottom 6, textarea margin-top 8, rows x 19px | `StackedInput`, `StackedTextarea` |
| ion-toggle | track 36x14 radius 14 `rgba(text,.39)` / `rgba(primary,.5)`, handle 20px, white / primary, moves 16px | `ToggleRow` |
| ion-checkbox | 18px, border 2px, radius 2.25px, md path `M1.73,12.91 8.1,19.28 22.79,4.59`, stroke 3; the page's transparent vars | `CheckboxRow` |
| ion-radio mode ios | icon 15x24, mark 33% x 50%, 2px right and bottom border, rotated 45deg | `RadioIosRow` |
| ion-select | label start, text and 13px `caret-down-sharp` at the end, `--ion-text-color-step-500` | `SelectRow` |
| ion-button expand block | margin 4px 2px, min-height 36, padding 8px 1.1em, radius 4, 14px 500 0.06em uppercase, solid shadow | `BlockButton` |
| ion-chip | rgba(base,.08), shade colour, radius 16, padding 6px 12px, margin 4, icon 20px with -4/8px margins | `Chip` |
| ion-card / ion-avatar in an item | card margin 10, radius 4, shadow; avatar in an item 40px (item.md.css `::slotted(ion-avatar)` wins over avatar's `:host` 64px: the outer shadow tree's rule comes first in shadow-including order) | `SpeakerList.js` |
| ion-tab-bar / ion-tab-button | 56px + 1px top border, icon 22px margin 6/2, label 12px margin-bottom 6, `#595959` (dark `#acacac`), selected primary, max-width 168 | `tabs.js` |
| ion-fab | 10px from the end and bottom, 56px, list buttons 40px margin 8px | `ShareFab` |
| ion-menu | overlay, 304px, backdrop 0.25, shadow `4px 0 16px rgba(0,0,0,.18)`; app.component.scss lists, headers, items | `AppMenu.js` |
| ion-modal (md) | full screen, background colour | `overlays.js` |
| ion-popover (md) | 250px, radius 4, shadow, backdrop 0.32, under the trigger, start-aligned, 12px from the window edge | `overlays.js` |
| ion-toast (md) | 8px from start, end and bottom, `#333333` / `#f2f2f2` (dark `#d0d0d0` / `#1e1e1e`), padding 14 16, 14px / 20px | `overlays.js` |
| ion-alert, ion-action-sheet, ion-loading (md) | alert.md.css, action-sheet.md.css, loading.md.css values in comments | `overlays.js` |
| Page transition | md.transition.js: 40px rise and fade, 280ms / 200ms back | `mdTransition` in `App.js` |

## Accessible names

| Element | Name | Source |
|---|---|---|
| Root view | Ionic Conference App | `src/index.html` `<title>` (the WebView's name) |
| Menu button | menu | menu-button.js default `aria-label` |
| Back button | back | back-button.js (`backButtonText` is null in md) |
| Schedule toolbar | Search, Filter | `aria-label` in schedule.html, moved to the inner button (button.js) |
| Session toolbar | Add favorite / Remove favorite, Share | session-detail.ts `favoriteLabel`, html |
| Speaker toolbar | Contact, Share | speaker-detail.html |
| About toolbar | More options | about.html |
| Fab | Share (Vimeo, Instagram, Twitter, Facebook in its list) | schedule.html |
| Favourite star on a row | Favorite | schedule.html `aria-label` |
| Chips | Visit Twitter profile, Visit GitHub profile, Visit Instagram profile | speaker-detail.html `aria-label` on ion-chip (chip.js keeps it on the host) |
| Images | Ionic Logo, User avatar, `<name> profile picture`, `<name>` (speaker photo); tutorial images none (`alt=""`) | `alt` attributes |
| Inputs | Username, Password, Enter your support message below | the `label` of ion-input / ion-textarea (input.js labels the native input; the visible label is `aria-hidden`) |
| Select | Location, Madison, WI | select.js `ariaLabel`: "<label>, <selected text>" |
| Toggle, checkboxes, radios | Favorites only; the track names; System / Light / Dark | their label text |
| Buttons with text, tabs, menu and popover items | their text (uppercase where text-transform uppercase applies) | text content |

## Planted defects (`defects.json`, only `id`, `screen`, `what` used)

| Id | Where | Change |
|---|---|---|
| d01-track-bar | `Schedule.js` `SessionRow` | the "Ionic Tooling" row's bar in `tracks.ionic` |
| d02-time-dash | `Schedule.js` `SessionRow` | `-` instead of `\u2014` |
| d03-favorites-chip | `Schedule.js` | the Favorites chip drawn selected |
| d04-food-unchecked | `ScheduleFilter.js` | Food starts unchecked |
| d05-favorites-toggle | `ScheduleFilter.js` | the toggle starts on |
| d06-menu-selected | `AppMenu.js` | Speakers and Schedule swap their selected state |
| d07-menu-order | `AppMenu.js` | Support before Account |
| d08-session-location | `SessionDetail.js` | no location line |
| d09-session-track-colour | `SessionDetail.js` | track name in `medium` |
| d10-speaker-title | `SpeakerList.js` | the first speaker's title not drawn |
| d11-speaker-avatar | `SpeakerDetail.js` | photo 60 instead of 70 |
| d12-about-date | `About.js` | 2047-05-18 |
| d13-about-location | `About.js` | location starts on austin |
| d14-signup-colour | `Login.js` | Signup button primary |
| d15-support-rows | `Support.js` | 5 rows |
| d16-account-bold | `Account.js` | user name weight 700 |
| d17-tutorial-skip | `Tutorial.js` | Skip in `medium` |
| d18-signup-button | `Signup.js` | Create button not stretched |

## Values guessed or not derivable

- Menu list header weight: CSS asks 450; React Native takes only hundreds, 500 chosen by the CSS font-matching rule for a
  missing weight between 400 and 500 (Chrome may draw 450 from the variable Roboto instead).
- Accessible names of uppercase text: assumed Chrome exposes the transformed text ("LOGIN", "SKIP"); Maestro's `(?i)`
  selectors work either way.
- Which nodes Chrome exposes for a link or button with text (one node with the text, or the text as a child): the port
  gives single-text controls one labelled node and leaves structured items (schedule rows, speaker items) as text children.
- React Native's placement of the baseline inside an explicit `lineHeight` (Android's CustomLineHeightSpan) is not
  exactly CSS half-leading.
- The chip spacing: one space of the 16px font between inline-flex chips (whitespace in speaker-detail.html).
- The schedule filter icon 1px higher than a centred icon (its `<span>` line box: line-height 1 of 14px).

## Not ported or simplified

- The map (Leaflet, network tiles): the page shows its title and the locations of data.json instead.
- The search bar is a simple text field with a back arrow, not ion-searchbar's md drawing (not compared).
- The About location select opens an alert with one button per city (Ionic: an alert with radio inputs); the date
  item's ion-datetime popover is not ported (pressing Date does nothing).
- "Copy Link" in the share action sheets does nothing (no clipboard module without a new dependency).
- Sticky item dividers, ripple shapes, the fab's open animation and page transitions follow Ionic only roughly (not
  compared).
- The headers of the speaker and About pages stay fixed over the photo instead of scrolling with it (same first viewport).
