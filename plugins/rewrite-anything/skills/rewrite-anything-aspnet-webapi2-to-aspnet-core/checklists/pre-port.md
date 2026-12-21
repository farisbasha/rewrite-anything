---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: packs/aspnet-webapi2-to-aspnet-core/proof/PREREG.md
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- 