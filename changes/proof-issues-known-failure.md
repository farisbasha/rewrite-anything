---
type: fix
---
Scheduled proofs no longer open a failure issue for a pack whose newest maintainer proof already failed with the same
finding kinds (for example the Next.js `Vary` difference of #638): that is a known failure, not a regression. A new kind of
finding, a higher severity, or a pack that used to pass still opens one.
