# Pre-registration: html-to-react

Written 20 December 2026, **before any line of the port exists**. The original was built and captured (twice, at both viewports, on
a GitHub-hosted runner) to choose the states and to check that each one is reached; nothing was ported.

Why this pair: a large share of the web is still hand-written page files: one `.html` file per page, the same header, menu and
footer pasted into each of them, one set of stylesheets, and small scripts that toggle classes, filter cards, validate forms and
store a preference. Moving such a site to React means one route per file at its old address, one layout instead of sixteen copies,
every script that edits the DOM turned into state and effects, and the stylesheets, images and fonts kept as they are.

## Application

- Repository: https://github.com/muhammad-usman-web-dev/edumaster-multi-page
- Commit: 7abac751ef8e1f95b845a60d8a53db7d021cc083
- Licence: MIT, `LICENSE` at that commit (copyright 2026 Muhammad Usman). The vendored `assets/vendor/lucide/lucide.min.js` is
  Lucide 0.424.0, ISC (its file header).
- What it is and who uses it: EduMaster, a responsive website of a fictional school in plain HTML5, CSS3 and JavaScript, no
  framework, no build step, deployed by its author at https://edumaster-multipage-educational-web.netlify.app. It is a young
  repository (one commit, 1 star when chosen): weaker evidence of real use than the card asks for. It was taken because no more
  popular candidate is a multi-page site without a framework (list below), and the pair is about exactly that shape.
- Size: 16 page files (home, about, admissions, blog, blog details, contact, courses, course details, events, event details, FAQ,
  gallery, instructors, instructor details, pricing, a 404 page), 3 stylesheets (about 1,900 lines), 6 scripts (about 600 lines):
  sticky navbar that turns solid on scroll, mobile drawer with overlay and Escape, active link from the address (detail pages
  mapped to their list), dark/light theme stored in `localStorage`, category filter tabs with a timed fade, search box that also
  reads `?search=` from the address, a GET search form on the home page, clickable cards that navigate by script, FAQ accordion,
  scroll reveal and parallax with `IntersectionObserver`, animated counters, a scroll-to-top button the script creates, the current
  year in the footer, and form validation (`data-rules`) loaded on six of the sixteen pages. 29 states compared at two viewports.
- Candidates looked at and why they were not used:
  - codewithsadee/vcard-personal-portfolio (MIT, about 8,200 stars): the best-known plain HTML/CSS/JS site on GitHub, but one
    `index.html` whose five "pages" are `<article>`s switched by a script, so there are no page files, no copied header or footer
    and no addresses to keep; its icons come from unpkg (Ionicons web components) and its contact page embeds Google Maps. Kept
    as a second-application candidate for "pages inside one document".
  - JoaoFranco03/photography-portfolio (MIT, about 480 stars, 3 pages): loads Alpine.js from a CDN (a framework) and Tailwind,
    and its photographs from images.unsplash.com.
  - bradtraversy/loruki-website (about 600 stars, multi-page): no licence file.
  - codewithsadee/anon-ecommerce-website and bedimcode portfolios (1,600 to 2,700 stars): no licence file.
  - codewithsadee/grilli (MIT, about 590 stars): one page.
  - hoangsonww/Brewed-Bliss-Coffee-Website (MIT, 9 stars, 4 pages): one 40-line script, no forms with validation, no filter.
  - 8values/8values.github.io (MIT, about 1,100 stars, 4 pages): a real, much-used multi-page site in plain JavaScript, but a
    quiz: no shared header or footer, no form, no menu, no filter, and its result page draws on a `<canvas>`. Kept as the
    second-application candidate (state carried between pages in the address).
  - Two GitHub searches: the 180 most-starred MIT repositories in HTML, and 60 per star band (150 to 250, 251 to 400, 401 to 700,
    701 to 1,200, 1,201 to 3,600), each kept only with 3 to 30 HTML files, 1 to 15 own scripts and no jQuery, React, Vue, Angular,
    Alpine, Svelte or `package.json` in the tree. Besides 8values they found documentation themes, tools, tutorials, games and a
    login form: no other multi-page website. The searches are samples, not every repository.

| Part of a plain site | Where in the original |
|---|---|
| One file per page, relative links (`pages/x.html` from the root, `x.html` and `../index.html` inside `pages/`) | `index.html`, `pages/*.html` |
| Header, mobile drawer and footer copied into every file, the active link hard-coded in the copy and corrected by script | every page file, `assets/js/navigation.js` |
| Per-page `<title>` and `<meta name="description">` | every page file |
| Scripts included per page (`filtering.js` on two pages, `form-validation.js` on six) | the `<script>` tags of each file |
| Class toggles from listeners, `aria-expanded`, `document.body.style.overflow` | `navigation.js`, `animations.js` |
| `localStorage` and an attribute on `<html>` (`data-theme`), an SVG swapped with `innerHTML` | `assets/js/theme-toggle.js` |
| `IntersectionObserver` (reveal, counters, lazy images), `requestAnimationFrame` counters, scroll listeners (navbar, parallax, scroll-to-top) | `main.js`, `animations.js` |
| Filter tabs with inline styles and a 400 ms `setTimeout`, search with `style.display`, `URLSearchParams` | `assets/js/filtering.js` |
| `window.location.href` from a delegated click on cards | `main.js` |
| A native GET form to another page (`action="pages/courses.html"`) | `index.html` |
| Validation rules in `data-rules`, blur and input listeners, `form.reset()`, a success message hidden by a 5 s timer, native `type="email"` checks that run before the submit event | `assets/js/form-validation.js`, the forms of six pages |
| A vendored icon script that turns `<i data-lucide>` into SVG | `assets/vendor/lucide/lucide.min.js`, `main.js` |
| **Not exercised** | `<template>` elements, `fetch` or XHR, cookies, `history.pushState`, iframes, a service worker, a canvas, `prefers-color-scheme` changes while the page is open |

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`), folder [examples/edumaster](../examples/edumaster/).
- The original has no build: [build-original.sh](../examples/edumaster/build-original.sh) checks out the pin and copies
  `index.html`, `pages/`, `assets/` and `Images/` unchanged. No API and no mock: the site reads no data.
- Fonts: both sides link the same Google Fonts stylesheet (Inter, Poppins), as the original does; the capture does not block the
  network. Images: the original's files at the pin, at the same addresses on both sides.
- Clock: `now` 2 March 2026 09:00 UTC, **running** (`"clock": "running"`), because the counters are driven by
  `requestAnimationFrame` and `performance.now()` and the filter fade by a 400 ms `setTimeout`; with a frozen clock the counters
  stay at 0 on both sides and prove nothing. Every state starts from a fresh browser profile (empty `localStorage`).
- Headless Chrome, phone 384 x 762 (`galaxy-a22-5g`) and desktop 1280 x 900, light colour scheme, `pageChecks.console` on.
- Size of the list: a first original-against-itself run with 43 states (run 50659611992) captured every state but ran past the
  hosted judge job's 45-minute limit while comparing (these pages are long and carry large photographs: about 11 s per capture,
  against about 3 s for the Backbone pair), and was cancelled. The list was cut to 28 states (run 50667364983: judge job 18 minutes), then
  one state was added back (`contact-newsletter`, the only state with the footer in view); the 14 dropped states are listed under
  "Not compared".

## What will be compared

[examples/edumaster/flow.json](../examples/edumaster/flow.json), 29 states, 58 results. Every state starts from a fresh page load
at its own address.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | home | load `/` | page load of index.html: transparent navbar over the hero, Home active, the stat counters still at 0 below the fold, footer year from the clock |
| home-scrolled | home-scrolled | load `/`, scroll to 1100 | scrolled 1100 px: the navbar turns solid, scroll-reveal sections shown, the counters run to 25,000+ / 500+ / 150+ / 30, the scroll-to-top button visible |
| home-search | home-search | load `/`, type into the fields, click `.hero__search button[type=submit]` | hero search: 'Design' typed, Search pressed: the GET form loads courses.html?search=Design, the search script fills the field and hides the other courses |
| menu-open | menu-open | load `/`, click `.hamburger, .hero h1` | phone: the hamburger opens the drawer and the overlay, aria-expanded true, page scroll locked. The desktop hides the hamburger, so the same selector clicks the hero heading, which does nothing (the desktop result is the home page) |
| menu-escape | menu-escape | load `/`, click `.hamburger, .hero h1`, press Escape | phone: drawer opened, then Escape closes it (document keydown). Desktop: the hero heading, then Escape, nothing changes |
| theme-dark | theme-dark | load `/`, click `#theme-toggle` | the theme button: data-theme=dark on <html>, the sun icon replaces the moon, the dark logo shown |
| theme-persists | theme-persists | load `/`, click `#theme-toggle`, go to `/pages/courses.html` | dark chosen on the home page, then courses.html loaded: the choice is read from localStorage on the next page |
| courses-filter | courses-filter | load `/pages/courses.html`, click `[data-filter=design]` | the Design filter: Design active, only the design courses left after the 400 ms fade |
| courses-search | courses-search | load `/pages/courses.html`, type into the fields | 'Design' typed in the search box (input event): matches case-insensitively on the card's keywords |
| courses-search-url | courses-search-url | load `/pages/courses.html?search=marketing` | deep link courses.html?search=marketing: the query fills the field and filters on load |
| courses-card | courses-card | load `/pages/courses.html`, click `.course-card .card__text` | a click on a course card's text: course-details.html (the card script, relative to /pages/) |
| instructors | instructors | load `/pages/instructors.html` | instructors.html: four instructor cards |
| instructor-card | instructor-card | load `/pages/instructors.html`, click `.instructor-card` | a click on an instructor card on instructors.html: instructor-details.html, Instructors active |
| about | about | load `/pages/about.html` | about.html |
| events | events | load `/pages/events.html` | events.html, Events active |
| event-details | event-details | load `/pages/event-details.html` | event-details.html: Events active, a registration form |
| blog-card | blog-card | load `/pages/blog.html`, click `.blog-card .card__text` | a click on a blog card's text on blog.html: blog-details.html |
| blog-newsletter | blog-newsletter | load `/pages/blog.html`, keys into `.footer__newsletter-form input`, press Enter | blog.html does not load the validation script: 'a@b' typed in the footer's newsletter field (valid for the browser's type=email check) and Enter: the form is submitted natively and blog.html? loads again, at the top |
| gallery | gallery | load `/pages/gallery.html` | gallery.html: the campus photo grid |
| faq-open | faq-open | load `/pages/faq.html`, click `.faq-item__question` | the first question opened: faq-item--open, aria-expanded true |
| admissions-empty | admissions-empty | load `/pages/admissions.html`, press Enter in `#fullname` | Enter in the empty Full Name field: the required errors under each field (no native required attribute, so the script validates) |
| admissions-sent | admissions-sent | load `/pages/admissions.html`, type into the fields, choose `Data Science`, type into the fields, press Enter in `#fullname` | every field valid, a program chosen in the select, Enter in Full Name: the form is reset, the select back to 'Select a program'; the success message has hidden again before the capture (5 s timer, as contact-sent) |
| contact-empty | contact-empty | load `/pages/contact.html`, press Enter in `#subject` | Enter in the empty Subject field (the form is submitted as a person does, and the field is scrolled into view): 'This field is required.' under name, email, subject and message; phone is optional |
| contact-blur | contact-blur | load `/pages/contact.html`, keys into `#email`, press Tab | an e-mail without a dot after the @ typed key by key, then Tab: the blur check shows 'Please enter a valid email address.' |
| contact-short | contact-short | load `/pages/contact.html`, type into the fields, press Enter in `#subject` | a 5-character message and the rest valid, Enter in Subject: 'Must be at least 10 characters.' under the message |
| contact-native-email | contact-native-email | load `/pages/contact.html`, type into the fields, press Enter in `#subject` | every field valid except an e-mail with no @, Enter in Subject: the browser's type=email check stops the submit before the script, focuses the field and draws its own message bubble |
| contact-sent | contact-sent | load `/pages/contact.html`, type into the fields, press Enter in `#subject` | every field valid, Enter in Subject: the form is emptied. The success message is shown and hidden again by the script's 5 s timer before the capture (the capture waits for the page's own timeouts of up to 5 s), so the state shows the emptied form |
| contact-newsletter | contact-newsletter | load `/pages/contact.html`, keys into `.footer__newsletter-form input`, press Enter | contact.html loads the validation script: the same 'a@b' and Enter: the script's e-mail rule fails, the submit is stopped, the page stays at the footer (the year from the clock in view); the error class has no style on this field |
| not-found | not-found | load `/pages/404.html` | pages/404.html: the site's own not-found page (no scripts) |

Noise measured while preparing this file, on GitHub-hosted runners (Chrome of the ubuntu image), with this flow: run
50670713572 captured the original four times (twice in the capture job, twice in the judge job, on two machines) and judged the
capture job's set against the judge job's set, with the judge job's pair as the noise floor: **58 of 58 results pass both comparators, 0 px differ in all 29 states of the noise pair**, no console
error or uncaught exception in any state, no dialog. The 28-state run before it (50667364983) gave 56 of 56 and 0 px. The web
fonts each state loaded (Google Fonts, read from the network) were the same set in both captures of every state. Every capture of
run 50670713572 was opened: each state shows what the table says, with these findings, all of the original:
`contact-sent` and `admissions-sent` never show their success message (the 5 s timer hides it before the capture settles);
the gallery tiles and the course and blog detail pictures are
`data:` SVG placeholders written in the markup (coloured boxes with a word), not photographs; the
desktop result of `menu-open` and `menu-escape` is the home page, as planned.

## Pass criteria

- Every state at both viewports (58 results) passes structure at the default same-browser tolerances, replica at the original's own
  noise floor and the console check; no waiver, no ignore rule, no hand-typed tolerance; a state that is not captured fails.
- The port: React 19 function components with hooks, React Router 7 with one route per page file at the file's address (`/`,
  `/index.html`, `/pages/<name>.html`), one layout component for the header, drawer and footer, state and effects for every
  script (no direct DOM edits outside effects on elements React does not render: `<html>` and `<body>`), Vite and TypeScript. The
  original's three stylesheets are used unchanged and in the same order, its images are the files at the pin at the same
  addresses, its fonts the same Google Fonts link. The icons are drawn from Lucide 0.424.0 icon data (the version the original
  vendors). No jQuery, no copy of the original's scripts, no `dangerouslySetInnerHTML` for page markup.
- At least twelve planted defects, written now (below), each caught or missed with a reason, plus an unchanged control copy that must
  pass; run on a GitHub-hosted runner (`web-mutants.yml`) and cited by run id.
- The proof that counts is the hosted run on `main`. The application passes with 58 of 58; otherwise it is recorded as failed.

Planted defects, fixed before the port (each goes into a fresh copy of the finished port, one at a time):

| Id | Defect | State expected to show it |
|---|---|---|
| detail-nav-unmapped | a detail page no longer marks its list page active in the navbar | courses-card |
| scroll-top-missing | the scroll-to-top button is never created | home-scrolled |
| counter-no-suffix | the counters drop their `+` suffix | home-scrolled |
| year-hard-coded | the footer year is the year written in the markup (2025), not the clock's | contact-newsletter |
| search-param-renamed | the home search form sends `q` instead of `search` | home-search |
| search-url-ignored | the courses page does not read `?search=` on load | courses-search-url |
| search-case-sensitive | the search lower-cases the cards but not the typed text | courses-search |
| filter-shows-all | a category filter shows every course | courses-filter |
| card-click-dead | a click on a card's text no longer opens the detail page | courses-card |
| drawer-ignores-escape | Escape no longer closes the mobile drawer | menu-escape (phone) |
| theme-not-stored | the theme is not saved, so the next page is light | theme-persists |
| theme-icon-stale | the moon icon stays after switching to dark | theme-dark |
| faq-no-toggle | a click on a question does not open its answer | faq-open |
| required-message-changed | the required message reads "This field is required" without the full stop | contact-empty |
| min-length-off | the message rule checks 5 characters instead of 10 | contact-short |
| form-not-reset | the contact form keeps its values after a successful submit | contact-sent |
| novalidate-added | the contact form gets `noValidate`, so the script, not the browser, judges the e-mail without `@` | contact-native-email |
| validation-everywhere | the footer newsletter form is validated on pages whose file did not load the validation script | blog-newsletter |
| optional-phone-checked | the phone rule runs on an empty optional field | contact-empty |
| success-message-missing | the success message is never shown | contact-sent (expected miss: the message is hidden again before the capture) |

Rules for the port: written from this pack's files, the site's source, and the React, React Router, Vite and MDN documentation.
No coordinate, size, colour or text value is taken from the original's captures or from a judge's output: CSS is the original's
stylesheets, markup comes from its page files. The whole port is written before anything is compared; the numbers of the first
complete hosted run are kept as they are. Every place where the pack was wrong or silent is logged in `PORT-LOG.md`. No change to
a comparator, a tolerance, the flow or this state list after the port starts, except as a dated amendment below.

## Not compared

The 14 states dropped for time (above): `pricing.html` (the only page file not reached at all), the courses, blog, FAQ,
admissions and contact pages with no action, the All and Science filters, a search with no match, a card click on the home page,
the course and blog detail pages loaded directly, the FAQ answer closed again, the theme switched back to light. Hover and focus styles (gallery overlays, card hover lifts), the
smooth scrolling of hash links and of the scroll-to-top button, parallax positions other than at the scripted scroll, the theme
that follows `prefers-color-scheme` (the capture is light) and its change while a page is open, the browser's back button and
history entries (the port navigates without reloading; the addresses are the same), the success messages of the two forms (hidden
again by their 5 s timer before the capture),
`<meta name="description">`, the document title (not read by the capture), console output other than errors, lazy loading of
images that stay below the fold, unknown addresses (the static server answers them, not the site), other browsers.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
