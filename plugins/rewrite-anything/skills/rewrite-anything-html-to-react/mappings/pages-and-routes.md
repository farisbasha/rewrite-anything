---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/muhammad-usman-web-dev/edumaster-multi-page/blob/7abac751ef8e1f95b845a60d8a53db7d021cc083/assets/js/navigation.js
---
# Pages and routes

Written before the port from the React Router 7 documentation (https://reactrouter.com/start/declarative/routing,
https://reactrouter.com/api/hooks/useSearchParams, https://reactrouter.com/api/hooks/useNavigate) and the pinned sample. Each
page file of the original becomes one route of a single-page application; what a full page load used to do for free has to be
done by hand.

| id | HTML, CSS and JavaScript | React | Why |
|---|---|---|---|
| route.01 | one file per page: `index.html`, `pages/courses.html` | one route per file at the address the file was served at: `/`, `/index.html`, `/pages/courses.html` | bookmarks, links from other sites and the proof's flow use the old addresses; a route at `/courses` breaks all three |
| route.02 | relative links: `pages/about.html` from the root, `about.html` and `../index.html` from `pages/` | `<Link to="/pages/about.html">` with the absolute path the browser resolved | the same relative `href` means a different page in each folder; resolve it once per source file |
| route.03 | a script reads `new URLSearchParams(location.search).get('search')` on load | `useSearchParams()` read during render | the query is only read once on a full load; in a single-page app the same page can get a new query without a reload |
| route.04 | every link loads a new document: scroll at the top, menus closed, `body.style` cleared, every script run again | on each location change: scroll to 0, close the menus, clear the body styles, and key the page by its path so its state starts fresh | a client-side navigation keeps the last page's state unless it is reset |
| route.05 | `window.location.href = 'course-details.html'` in a click handler | `navigate('/pages/course-details.html')` | assigning `location` reloads the whole application |
| route.06 | `<form action="pages/courses.html" method="GET">` with a named field | a submit handler that navigates to `/pages/courses.html?search=<value>`, encoded the way a form encodes it (`+` for spaces) | a native GET form reloads the application; the address it builds must stay the same |
| route.07 | the active navigation link is found from `location.pathname` by file name, detail pages mapped to their list page | a table of path to navigation item, read from the current location | the original strips `.html` and folders; a port that compares full paths loses the mapping of detail pages |
| route.08 | the site's own error page is a file (`pages/404.html`) | a route at that address; no catch-all route the original did not have | a static host answers an unknown address on its own, not the site's 404 page |
