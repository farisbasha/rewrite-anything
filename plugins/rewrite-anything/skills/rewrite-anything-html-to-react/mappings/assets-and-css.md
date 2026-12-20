---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/muhammad-usman-web-dev/edumaster-multi-page/blob/7abac751ef8e1f95b845a60d8a53db7d021cc083/index.html
---
# Stylesheets, images, fonts and icons

Written before the port from the Vite documentation (https://vite.dev/guide/assets#the-public-directory), the Lucide
documentation (https://lucide.dev/guide/packages/lucide) and the pinned sample.

| id | HTML, CSS and JavaScript | React | Why |
|---|---|---|---|
| asset.01 | `<link rel="stylesheet">` to `style.css`, `animations.css`, `responsive.css`, in that order | the same files, unchanged, linked in the same order from the shell `index.html` (no CSS modules, no rewrite) | the cascade depends on the order; "the same CSS" is the point of the pair |
| asset.02 | images at `Images/<name with spaces>.webp`, referenced as `Images/..` or `../Images/..` | the same files at the same addresses from Vite's `public/`, written as absolute paths (`/Images/..`) | an imported image gets a hashed name; a relative path breaks under `/pages/` |
| asset.03 | a vendored icon script replaces `<i data-lucide="name">` with an `<svg>` (`lucide.createIcons()`) | a component that renders the same SVG from the same version's icon data, with the classes and attributes `createIcons` writes | another version or another wrapper package draws different paths or attributes |
| asset.04 | web fonts from a `<link>` to Google Fonts | the same `<link>` in the shell | the stylesheet names the families; another source can serve other font files |
| asset.05 | `loading="lazy"` and `data-src` images | the same attributes | lazy loading decides which images are there when the page is captured |
