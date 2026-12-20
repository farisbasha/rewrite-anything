---
when: phase=port|fix, mode=api
level: should
check: review
evidence: packs/spring-to-fastapi/proof/PORT-LOG.md
---
# Per unit

- per-unit.01 Read the controller method and everything it calls: param class, validators, service, repository, mapper XML.
- per-unit.02 Keep the original order of checks: body and validation, then the 404, then the 403 (`ArticleApi.updateArticle`).
- per-unit.03 Read the body with the Jackson rules of the port (`json.01` to `json.05`), never with a Pydantic model, and write the answer in getter order (`json.06`).
- per-unit.04 Raise one exception type for every stop, never `HTTPException` (`routing.05`).
- per-unit.05 Run the proof for this unit and fix one cause per run.
- per-unit.06 Note every rule you used in `MAPPING.md`.
