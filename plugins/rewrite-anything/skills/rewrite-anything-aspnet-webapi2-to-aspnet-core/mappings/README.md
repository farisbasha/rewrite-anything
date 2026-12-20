# Mappings and their evidence

Every mapping in this pack must point at evidence: a proof run, a sample port, or an upstream doc.
A mapping without evidence is a guess and does not belong here. List each mapping file below with its
evidence. `rwa pack check` warns about a file with no evidence link, and the pack cannot be
`verified` until every file has one.

| Mapping | What it covers | Evidence |
|---|---|---|
| [concepts.md](concepts.md) | where each part of a Web API 2 service goes (routing first) | [the original's WebApiConfig.cs at the pin](https://github.com/chsakell/spa-webapi-angularjs/blob/eab08c8c4003f9c4054b4656849d59b57510c57c/HomeCinema.Web/App_Start/WebApiConfig.cs) |
