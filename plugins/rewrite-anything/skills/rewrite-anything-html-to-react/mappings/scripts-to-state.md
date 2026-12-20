---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/muhammad-usman-web-dev/edumaster-multi-page/blob/7abac751ef8e1f95b845a60d8a53db7d021cc083/assets/js/main.js
---
# Page scripts to state and effects

Written before the port from the React documentation (https://react.dev/learn/synchronizing-with-effects,
https://react.dev/learn/manipulating-the-dom-with-refs) and the pinned sample's scripts (`main.js`, `navigation.js`,
`animations.js`, `filtering.js`, `theme-toggle.js`).

| id | HTML, CSS and JavaScript | React | Why |
|---|---|---|---|
| state.01 | `el.classList.add/remove/toggle('x--open')` from a listener | a state value and the class computed from it in JSX | React re-renders the `className` it owns and drops classes added by hand |
| state.02 | a script tag included only on some pages (`filtering.js`, `form-validation.js`) | the behaviour only in the page components whose file loaded the script | the same markup behaves differently per page; a shared component that always validates changes the pages without the script |
| state.03 | `document.addEventListener('keydown')`, `window.addEventListener('scroll')` | `useEffect` that adds the listener and removes it in its cleanup | without the cleanup each navigation adds one more listener |
| state.04 | a preference in `localStorage` applied to `<html>` (`data-theme`) before the page paints | read the stored value when the state is created, write the attribute on `document.documentElement` in an effect, store on change | `<html>` is outside the React tree; read late, the first frame shows the wrong theme |
| state.05 | `IntersectionObserver` adds `reveal--visible` when an element enters the viewport | an effect that observes the same elements with the same `threshold` and `rootMargin` and adds the same class | the stylesheet hides `.reveal` until the class arrives; without it the content stays invisible |
| state.06 | inline `style.display = 'none'` after a `setTimeout` of a fade | the same inline styles and the same delay, from state | the stylesheet's transitions and the 400 ms delay are what a person sees |
| state.07 | `requestAnimationFrame` counter with an easing and `toLocaleString()` | the same loop in an effect, the same easing, `toLocaleString()` and suffix | a different easing or locale formatting shows another number |
| state.08 | `innerHTML = svgString` to swap an icon | the SVG as JSX chosen by state | an `innerHTML` written by hand is lost on the next render |
| state.09 | `document.body.style.overflow = 'hidden'` while a drawer is open | an effect on the open state that sets and clears it | `<body>` is outside the React tree |
| state.10 | `new Date().getFullYear()` written into the footer | computed during render | the page text, not the server's year |
| state.11 | a listener that reads `window.scrollY` (scroll-to-top button, sticky header) on a page that starts at the top | state that starts at 0 and reads the offset once in its effect, after the route's scroll reset | read during render, the state keeps the previous route's offset when the same page is loaded again, and a button the original hides stays visible (PORT-LOG 11) |
