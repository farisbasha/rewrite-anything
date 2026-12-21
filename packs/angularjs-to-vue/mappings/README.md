# Mappings and their evidence

Every mapping in this pack points at evidence. The five files were written from the AngularJS and Vue documentation, from reading
the Conduit sample and from the rules other packs measured on the same original, **before** the port and its first run; rows that a
run corrected say so and name the PORT-LOG entry. A contributor who ports another AngularJS application adds a row where the
mappings were wrong, with the evidence.

| Mapping | What it covers | Evidence |
|---|---|---|
| [components-and-templates.md](components-and-templates.md) | Components and their host elements, bindings, transclusion, the `show-authed` directive, `$emit`/`$broadcast`, filters, `ng-repeat`, `ng-show` | [vuejs.org/guide/essentials/template-syntax.html](https://vuejs.org/guide/essentials/template-syntax.html); sample [article-list.component.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/components/article-helpers/article-list.component.js) |
| [routing-and-resolves.md](routing-and-resolves.md) | ui-router states, the abstract state's `resolve`, `ensureAuthIs`, the editor's slug, `otherwise`, `ui-sref-active` | [router.vuejs.org/guide/advanced/navigation-guards.html](https://router.vuejs.org/guide/advanced/navigation-guards.html); sample [app.config.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/config/app.config.js) |
| [services-and-http.md](services-and-http.md) | Services to a Pinia store and modules, `$http` and its interceptor, `marked` with `sanitize` | [pinia.vuejs.org/core-concepts/](https://pinia.vuejs.org/core-concepts/); sample [user.service.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/services/user.service.js) |
| [forms.md](forms.md) | `ng-model` and what it writes, submit, disabled fieldsets, `ng-keyup`, empty `href` clicks, server errors | [angular.js v1.5.11 input.js](https://github.com/angular/angular.js/blob/v1.5.11/src/ng/directive/input.js); sample [auth.html](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/auth/auth.html) |
| [what-the-check-sees.md](what-the-check-sees.md) | Whitespace, `&nbsp;`, `ng-hide`, host elements, inline display, active links, textareas, stylesheets | [the angularjs-to-angular rows](../../angularjs-to-angular/mappings/what-the-check-sees.md) measured on the same original; [Vue compiler options](https://vuejs.org/api/application.html) |
