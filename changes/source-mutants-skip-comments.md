---
type: fix
---
`rwa trust mutate`: source mutants are no longer planted in comments (JavaScript, TypeScript, JSX, CSS, and `#`/`//` languages) or at known equivalent sites (an HTML `.type()` before an Express `res.send(string)`, swapping list entries for two different audiences). A new `header-set-object` rule drops an Express `res.set({ headers })`.
