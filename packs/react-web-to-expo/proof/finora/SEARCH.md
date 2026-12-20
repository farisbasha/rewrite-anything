# Sample 13 search: what it did

Criteria, ordering and the new requirement 10 (another author than samples 1 to 12, not the shell of samples 10 and 12) were committed before
any candidate was opened: [`docs/trust/expo-sample13-search/CRITERIA.md`](../../../../docs/trust/expo-sample13-search/CRITERIA.md)
(`d9e0eb51`, pushed 20 Dec 2026 21:32Z and kept on branch `expogate7/s13-criteria`; the search branch was later rebased on `main`, where the same text is `7fc989b4`). Scripts and the full ordering are in the same folder.

## Pool 1: the rest of the twelfth search's ordering (21 Dec 2026)

| Repository | Result |
|---|---|
| danilo62x/pos-react | 6: product photos from images.unsplash.com (`src/data/mock.ts`, `src/stores/pos.ts`); 8: `fallbackLng: 'pt-BR'` |
| danilo62x/travel-react | 6: unsplash photos (`src/data/mock.ts`, `AboutPage.tsx`, `AuthShell.tsx`) |
| jeanPaques/blocus | 3: TanStack Start (`src/server.ts`, an SSR server); 8: French UI |
| MahdiGh1892/attendance-tracker | 3: TanStack Start (`tanstackStart({ server })` in `vite.config.ts`) |
| pi0trdotsys/Cyber-Guesser | 3: TanStack Start; 4: 2 routes |

None met requirements 1 to 10, so pool 2 ran.

## Pool 2: a new search on 19 new topics (21 Dec 2026)

- 57 calls of the GitHub search API: **4,157 repositories**.
- Pre-filter ([`prefilter.py`](../../../../docs/trust/expo-sample13-search/prefilter.py), the twelfth's plus the drops of the criteria): 753 dropped as
  returned by the eleventh or twelfth search, 11 used or judged before, 2 by requirement 10a, 1,293 by 3, 1,081 without a root `package.json`,
  710 by 4 (no router), 89 by 7, 51 by 2; **167 passed** (51 with a chart library).
- Stage 3 ([`stage3.sh`](../../../../docs/trust/expo-sample13-search/stage3.sh), shallow clones, never installed or run; it now also counts the four
  shell files of requirement 10b) and the ordering ([`order.py`](../../../../docs/trust/expo-sample13-search/order.py),
  [`ordering.txt`](../../../../docs/trust/expo-sample13-search/ordering.txt)). Every repository that the counts rejected for requirement 4 or 3 and that
  ranks before the one taken was checked again by hand ([`recheck.py`](../../../../docs/trust/expo-sample13-search/recheck.py), the eleventh's
  `recheck.sh` patterns in Python) and by reading the code.

**Disclosed:** the first stage 3 run stopped after 7 repositories: a `cat` over an empty file list read the rest of the candidate list from
standard input (the same script as the eleventh and twelfth searches). The loop now reads the list from its own descriptor; the run was repeated
from the start over all 167.

| Order group | Repository | Lines | Routes | Result |
|---|---|---|---|---|
| no alert, no chart, no web font | hannahro15/classical-music-themed-escape-room | 2770 | 4 | 4: four routes (`/`, `/rooms`, `/rooms/practice-room`, `/rooms/:roomId`, the rest "coming soon") |
| " | badaruddin-arete/peta-filsafat-teknologi | 2247 | 5 | 8: Indonesian; 4 |
| " | patrikiden-dev/movievault-react-rest-api-tmdb | 2143 | 1 | 3: TMDB API |
| " | Kangiriyanka/ReactFlask-Diary | 1696 | | 3: a Flask server |
| " | ProcuraLabs/procura-frontend | 1683 | 4 | 4: four routes, an empty `features/` |
| " | DeskproApps/surveymonkey | 1680 | | 3 and 6: a SurveyMonkey app for Deskpro |
| " | Imranqsl212/GoPark-Project-Frontend | 1561 | | 3: an API server (axios) |
| " | lebronhao1/React-movie-center | 1549 | | 3: TMDB API key |
| " | seatlayer/seatlayer-react-example | 1503 | | 4: no dialog; a vendor SDK example |
| " | Jenish-Shobhit/portfolio | 4308 | 3 | 4: three routes; 6: GitHub and LinkedIn marks (`Footer.jsx`) |
| " | 20 more | below 1,500 | | 5 |
| " | Farisebnuyousuf/chirak | 5815 | 7 | ruling 2: Vite's `public/icons.svg` with brand glyphs (bluesky, discord, github, x) |
| " | GoddoNebianU/music-toolbox | 6249 | 5 | 8: Chinese; 3: a `workspace:*` dependency |
| " | jlmjr-dev/tubefy, Vette1123/React-Movies-Web-app, andytrix/MovieApp-FullStack, Monish25/ai-ticket-triage-frontend, kiinshuk/kinshow, notsurenaime/motchi | | | 3 (Spotify, TMDB, servers), 6 for one |
| " | 13turtles/lunisolar-calendar | 8043 | 8 | 3: TanStack Start |
| " | 9 more | above 9,000 | | 5 |
| no alert, no chart, web font | dpat0103/ru-course-trends, FildiroiVladut/shelf | | | 4: no dialog (shelf also 3: Open Library API) |
| " | SerjCallier/klierbook | | | 6: photo hosts |
| " | hyderoo/ShelfSeeker, iberikofer/car-rental, jmonto55/book-an-appointment-frontend, danielxfeng/booking_calendar, clovis-junior/music-player-overlay, d256sh/freelance--booking-apartments-cleared, nikpathak9/Goofy-Tube-Movies | | | 3: an API (book API, MockAPI, a server, Google Maps, TMDB) |
| " | the rest | | | 5 |
| no alert, chart, no web font | Saifuddin-khan/income-expense-tracker | 3470 | 4 | 4: four routes |
| " | 83464-Bergesio-Genaro/StudentAnalyticsUTN, brinis-aya/aeria-dashboard, Anwarking78/bilaraby-tracker | | | 5 |
| " | Khushal-Me/Conscient | 6129 | | 3: a server on `localhost:4000` |
| " | **nayra-singh/finora** | 6391 | 6 | **meets 1 to 10: taken** |

**Requirement 10:** nayra-singh is the author of no earlier sample; the tree has none of `auth.jsx`, `toast.jsx`, `store.jsx`, `Layout.jsx`. Finora is
TypeScript with Tailwind 4, recharts and a hash router; samples 10 and 12 are JavaScript with plain CSS and a browser router from one shell.
