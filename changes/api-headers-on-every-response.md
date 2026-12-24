---
type: change
---
API proofs: a header the original sends on every response (and no other check compares, such as a custom `X-Api-Version` or `X-RateLimit-Limit`) must now be sent by the port too. Only its presence is compared; a proof whose port drops such a header gets low findings it did not get before.
