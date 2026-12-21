# Mappings and their evidence

Every mapping in this pack must point at evidence: a proof run, a sample port, or an upstream doc.
A mapping without evidence is a guess and does not belong here. List each mapping file below with its
evidence. `rwa pack check` warns about a file with no evidence link, and the pack cannot be
`verified` until every file has one.

| Mapping | What it covers | Evidence |
|---|---|---|
| [concepts.md](concepts.md) | routes, tabs and guards of an Ionic Angular app | [app.routes.ts](https://github.com/ionic-team/ionic-conference-app/blob/d79ae17f7b3f5c272b3d446e04066cc88a774fc2/src/app/app.routes.ts) at the pinned commit |
| [text-and-layout.md](text-and-layout.md) | borders, margins, line boxes, line breaking, toolbar slots, the select, the tab bar, the soft keyboard, icon fills | runs [50702720416](https://github.com/farisbasha/rewrite-anything/actions/runs/50702720416) and [50702729311](https://github.com/farisbasha/rewrite-anything/actions/runs/50702729311) of [`examples/ionic-conference-expo`](../../../examples/ionic-conference-expo), [PORT-LOG.md](../proof/PORT-LOG.md) entries 11 to 18 |
| [accessibility.md](accessibility.md) | which accessibility nodes the port adds, and their boxes | the same runs, [PORT-LOG.md](../proof/PORT-LOG.md) entries 11, 13, 15 and 17 |
