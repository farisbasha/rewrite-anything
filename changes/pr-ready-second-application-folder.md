---
type: fix
---
`rwa pr ready`: a second application of a pack, `examples/api-<pack>-<app>/`, is part of `<pack>` when `packs/<pack>/pack.yaml` exists and the folder's `proof.json` names that `app`. It is no longer read as another pack and reported out of scope.
