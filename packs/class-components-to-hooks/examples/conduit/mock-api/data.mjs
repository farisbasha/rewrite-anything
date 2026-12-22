// The data of the class-components-to-hooks Conduit proof. Every name, text and picture is made up; the first seven articles
// and the five users follow packs/react-to-svelte/examples/conduit/mock-api/data.mjs, five more articles make a second page
// of the global feed (the original asks for 10 a page). The server never writes to it: every answer depends on the request only.

const body1 = `## Before you start

A dragon is a *long* commitment. Read this guide **twice** before you sign anything.

1. Find a warm cave
2. Buy a lot of apples
3. Practise patience

> Dragons remember every promise you make.

Feed them with \`feed(apples, 3)\` every morning:

\`\`\`
function feed(food, times) {
  return Array(times).fill(food);
}
\`\`\`

More in the [field notes](https://example.com/field-notes).`;

const body2 = `Sourdough needs three things: flour, water and time.

- Feed the starter at night
- Mix the dough in the morning
- Bake when it has doubled

That is all.`;

export const PASSWORD = 'jakejake';

export const users = [
  { username: 'jake', email: 'jake@example.com', bio: 'I bake bread on weekends.', image: 'jake' },
  { username: 'anna', email: 'anna@example.com', bio: 'Dragon keeper and occasional writer.', image: 'anna' },
  { username: 'ben', email: 'ben@example.com', bio: null, image: null },
  { username: 'chen', email: 'chen@example.com', bio: 'Moth enthusiast.', image: 'chen' },
  { username: 'dora', email: 'dora@example.com', bio: 'Just looking around.', image: 'dora' },
];

// follower -> followed
export const follows = [
  ['jake', 'anna'],
  ['ben', 'anna'],
  ['chen', 'anna'],
  ['anna', 'jake'],
];

const a = (slug, title, description, body, tagList, author, createdAt, favoritedBy) => ({
  slug,
  title,
  description,
  body,
  tagList,
  author,
  createdAt,
  favoritedBy,
});

// newest first, as the API lists them
export const articles = [
  a('how-to-train-your-dragon', 'How to train your dragon', 'Everything I wish I had known before the first egg hatched.', body1, ['dragons', 'training'], 'anna', '2026-02-20T10:00:00.000Z', ['ben', 'chen', 'dora']),
  a('notes-on-sourdough', 'Notes on sourdough', 'Flour, water and a lot of waiting.', body2, ['baking', 'bread'], 'jake', '2026-02-14T08:30:00.000Z', ['anna']),
  a('a-field-guide-to-moths', 'A field guide to moths', 'Twelve moths you can see from your kitchen window.', 'Moths are *not* butterflies.\n\nMost of them fly at night.', ['insects', 'travel'], 'chen', '2026-02-02T19:15:00.000Z', []),
  a('dragons-of-the-north', 'Dragons of the north', 'They are smaller than you think.', 'Northern dragons are **small** and shy.', ['dragons'], 'anna', '2026-01-25T12:00:00.000Z', ['jake']),
  a('planting-a-winter-garden', 'Planting a winter garden', 'Kale, leeks and a cold frame.', 'Start in **September**.', ['gardening'], 'ben', '2026-01-11T07:45:00.000Z', ['anna', 'chen']),
  a('untitled-thoughts', 'Untitled thoughts', 'A draft that never got a title.', 'Nothing here yet.', [], 'ben', '2026-01-03T22:10:00.000Z', []),
  a('a-very-long-title-that-needs-two-lines-on-a-phone-to-show-how-titles-wrap', 'A very long title that needs two lines on a phone to show how titles wrap', 'Long titles, long descriptions: the preview has to wrap them both without cutting a word in half.', 'Short body.', ['music', 'travel', 'insects'], 'chen', '2025-12-19T16:20:00.000Z', ['anna']),
  a('rye-for-beginners', 'Rye for beginners', 'Sticky dough and how to live with it.', 'Wet hands help.', ['baking'], 'jake', '2025-12-10T09:00:00.000Z', []),
  a('the-quiet-cave', 'The quiet cave', 'Where my dragon sleeps in winter.', 'Warm, dry and far from the road.', ['dragons', 'travel'], 'anna', '2025-11-28T14:30:00.000Z', ['dora']),
  a('moths-at-the-window', 'Moths at the window', 'A night of counting.', 'Forty-two, then I fell asleep.', ['insects'], 'chen', '2025-11-15T21:45:00.000Z', []),
  a('a-list-of-good-apples', 'A list of good apples', 'For dragons and for people.', 'Crisp, sweet, not too big.', ['dragons', 'gardening'], 'dora', '2025-11-02T11:10:00.000Z', ['anna', 'jake']),
  a('first-frost', 'First frost', 'The garden goes to sleep.', 'Cover the leeks.', ['gardening'], 'ben', '2025-10-20T06:55:00.000Z', []),
];

export const comments = [
  { id: 1, article: 'how-to-train-your-dragon', author: 'chen', body: 'Lovely guide. Do dragons like cheese?', createdAt: '2026-02-21T09:00:00.000Z' },
  { id: 2, article: 'how-to-train-your-dragon', author: 'jake', body: 'Mine prefers apples.', createdAt: '2026-02-22T18:30:00.000Z' },
];

export const tags = ['dragons', 'training', 'baking', 'bread', 'insects', 'travel', 'gardening', 'music'];

// One flat colour per user, so a wrong avatar shows as a wrong colour.
const COLOURS = { jake: '#3a7bd5', anna: '#5cb85c', chen: '#d9534f', dora: '#f0ad4e' };
export function avatarSvg(name) {
  const c = COLOURS[name] ?? '#777777';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${c}"/><circle cx="32" cy="26" r="12" fill="#fff"/><rect x="12" y="42" width="40" height="22" rx="11" fill="#fff"/></svg>`;
}
