# Sample 13 search: criteria and ordering (written 20 Dec 2026 21:35Z, before any candidate below was opened)

Why: the coordinator asked for a thirteenth sample "from a different author and app shell than samples 10 and 12". The twelfth sample
(StayNest) is by the author of the tenth (FitPulse) and is built from the same shell, so its result is not independent of the tenth
([../../../packs/react-web-to-expo/proof/staynest/SEARCH.md](../../../packs/react-web-to-expo/proof/staynest/SEARCH.md)).

**Requirements 1 to 9, the rulings and the ordering: unchanged** from the twelfth search (which took them from the eighth and eleventh,
word for word), with requirement 2 also rejecting the original of sample 12.

**Requirement 10 (new, mechanical, fixed now):**
- (a) the repository's owner is not the owner of the original of any sample 1 to 12: mahito1594, pncsoares, nadeeem1, training-gear,
  joaoaquino-dev, thetanishquejain, ashish-kr09, AliAl-ojeely, PreciousBharath, nehal13-p, sherksiva (notes), and the author of
  `shiyi-math-practice` (sample 1, named by package only in `packs/react-web-to-expo/proof/README.md`): a repository of that name is rejected;
- (b) not the shell of samples 10 and 12: the source tree at the pin does not contain all four of the files `auth.jsx`, `toast.jsx`,
  `store.jsx` and `Layout.jsx` (by file name, any folder). Three or fewer of them is not the shell.

**Pool, in this order:**
1. The rest of the twelfth search's fixed ordering after StayNest, unchanged ([s12-ordering-tail.txt](s12-ordering-tail.txt): its last
   order group, "window.alert/confirm, a chart library, a third-party web font", sorted by |lines - 2800|). These five were ranked by the
   twelfth search's stage 3 and never opened: danilo62x/pos-react, danilo62x/travel-react, jeanPaques/blocus, MahdiGh1892/attendance-tracker,
   pi0trdotsys/Cyber-Guesser. Each is checked against requirements 1 to 10 in that order; the first that meets every one is taken.
2. Only if none of them does: a new search with the same query form on 19 topics used by no earlier search (appointment, reservation, gym,
   pet, study, student, course, movie, music, reading, diary, wallet, savings, subscription, rental, parking, volunteer, survey, ticket),
   run once, with the twelfth search's pre-filter, stage 3 and ordering; repositories returned by the eleventh or twelfth searches are dropped.

The pin is the default branch's head when the candidate is taken. The judge commit is pinned only after the twelfth sample's follow-ups
(pack rules #817 and the walker change #816) are on `main`, so the porter works with them.
The search is run by this lane (expogate7), which has read the earlier samples' records: not a held-out sample.
