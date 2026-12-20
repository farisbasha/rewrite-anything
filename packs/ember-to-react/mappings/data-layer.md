---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/adapters/application.js
---
# Ember Data: models, adapter, serializer

Written before the port from the Ember Data 4.12 API (https://api.emberjs.com/ember-data/4.12/classes/JSONAPIAdapter,
https://api.emberjs.com/ember-data/4.12/classes/JSONAPISerializer) and the sample's
[adapter](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/adapters/application.js), [serializer](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/serializers/application.js) and
[models](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/models/class.js).

| id | Ember | React | Why |
|---|---|---|---|
| data.01 | `store.findRecord(type, id)` with an adapter that overrides `findRecord` | A `findRecord(type, id)` function in the port's data layer that builds the same address the adapter builds and `fetch`es it | The address rules (revision ids, `encodeURIComponent`, `.json`, plural types) are behaviour; copy them line by line. |
| data.02 | The store's identity map (`findRecord` twice returns one record, no second request) | A cache keyed by type and normalised id, holding the promise | Loaders run again on every navigation; without the cache every link refetches and the timing changes. |
| data.03 | `extractId` and `extractRelationship` overrides | Apply the same normalisation to the document before anything reads it (here: ids lower-cased, a `belongsTo` id lower-cased, `hasMany` ids kept) | Lookups compare normalised ids; a port that skips it finds nothing for a mixed-case address. |
| data.04 | `normalizeFindRecordResponse` that copies `meta` into a service | Copy the same `meta` into the same module state when the document arrives | Later requests are built from it (the revision map of the sample). |
| data.05 | `@attr` fields read as `model.name`; JSON:API attribute keys | Read `attributes` with the serializer's key transform (dasherised keys such as `github-url` become `githubUrl`) | The default JSONAPISerializer camelises keys; reading the raw key returns `undefined`. |
| data.06 | `hasMany(name).ids()`, `belongsTo(name).id()` | Read the ids from `relationships.<name>.data` without loading the records | The sample lists hundreds of classes by id; loading each would be a request per item. |
| data.07 | `@belongsTo(..., { async: true })` read in a template (`@model.parentClass.file`) | Load the related record in the loader before rendering, or render nothing for it until it loads, as the template would | An async relationship renders empty first, then fills in; a port that loads it later shows another first paint. |
| data.08 | Model getters (`extendedClassShortName`, `usesObjects`, `compactVersion`) | Plain functions of the normalised record | They are derived values, not state. |
