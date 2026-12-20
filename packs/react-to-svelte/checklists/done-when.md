---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: packs/react-to-svelte/proof/PREREG.md
---
# Done when

- done-when.01 Every state of the flow passes structure and replica at both viewports on a fresh run, with the noise floor of the original.
- done-when.02 The console check passes: the port logs no error or exception the original does not.
- done-when.03 Every planted defect is run against a fresh copy of the port, with an unchanged control copy that passes.
- done-when.04 You wrote down what the check does not cover and tested that another way.
- done-when.05 The report is saved next to the port.
- done-when.06 The port's `package-lock.json` was written in a folder without `node_modules` (`npm install --package-lock-only`), so it lists the native packages of every platform (Vite 8's `@rolldown/binding-*`), not only the machine's: `npm ci` on Linux fails otherwise.
