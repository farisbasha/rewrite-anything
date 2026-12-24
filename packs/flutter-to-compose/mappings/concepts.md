---
when: phase=port|fix, mode=app
level: should
check: review
evidence: packs/flutter-to-compose/examples/streaks
---
# Flutter to Jetpack Compose: concepts

How the routes of a Flutter original map to the port, so the proof can open each screen directly.

## Routing

| id | Flutter | Jetpack Compose | Why |
|---|---|---|---|
| routing.01 | `Navigator.push(MaterialPageRoute(...))`, `showModalBottomSheet`, an `IndexedStack` tab index, reached by the original's route hook (`/`, `/stats`, `/habit/<id>`, `/new`) | `intent.getStringExtra("RwaRoute")` or the VIEW intent URI, parsed once in `onCreate` into the tab, the pushed page and the sheet | A port that opens only its home screen cannot be compared screen by screen; the pushed page and the sheet must sit over Today as in Flutter's Navigator. |

Every row of an `id` table is a rule: a short id (`<area>.<nn>`, never reused), the target pattern, and the pitfall
as the "Why". Mark measured numbers as **calibrated** and say which versions you measured on.
