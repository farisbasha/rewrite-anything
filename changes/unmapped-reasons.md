---
type: change
---
Every "NOT MAPPED YET" line in `rwa next`, `rwa validate` and `rwa approve plan` now carries its reason next to it, and `rwa inventory`, `rwa assess` and the module tables say why a native package is unmapped ("not in the module table, so no SwiftUI counterpart is recorded") instead of "check by hand". A test fails when an entry has none.
