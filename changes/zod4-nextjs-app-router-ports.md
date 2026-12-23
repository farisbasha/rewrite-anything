---
type: fix
---
`nextjs-pages-to-app-router` example ports (both saas-starter-kit ports): zod 3.25.76 to 4.6.7 (security advisory GHSA-mrhx-c7xc-m3w5). `lib/zod/messages.ts` keeps the original's zod 3 validation behaviour: zod 3 default wording, the first-dirty-option union rule, checks skipped after a type error, zod 3's email pattern and an untrimmed URL check; `lib/zod/check-zod3-answers.mjs` pins 2,047 of the original's answers.
