---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/config/app.config.js
---
# Before the port

- pre-port.01 The original builds from its pinned commit with a lockfile, and two captures of it at each viewport match.
- pre-port.02 Every ui-router state is listed with its `url`, `abstract`, `resolve`, controller, template and children; the list says what `otherwise` does.
- pre-port.03 Every `resolve` is listed with what it waits for and where it sends the visitor when it fails (`$state.go`).
- pre-port.04 Every service is sorted into state (a Pinia store) or calls (a module); every `$watch`, `$emit` and `$broadcast` has its sender and receiver named.
- pre-port.05 Every form is listed with its `ng-model` paths, what `ng-model` writes for each field type, and what disables it.
- pre-port.06 Both sides read the same offline API; the flow reaches every resolve's redirect, error answer and event the inventory lists.
