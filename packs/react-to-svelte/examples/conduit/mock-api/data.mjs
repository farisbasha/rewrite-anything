// The data of the react-to-svelte Conduit proof: written for this pack, every name, text and picture is made up.
// Five users, seven articles, two comments. `seed()` returns a fresh copy: the server keeps its state in memory and
// `POST /__reset` (reset.sh) puts it back here before every capture run.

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

| Age | Meals a day |
| --- | --- |
| 1 | 6 |
| 10 | 2 |

More in the [field notes](https://example.com/field-notes).`;

const body2 = `Sourdough needs three things: flour, water and time.

- Feed the starter at night
- Mix the dough in the morning
- Bake when it has doubled

That is all.`;

export function seed() {
  return {
    users: [
      { username: 'jake', email: 'jake@example.com', password: 'jakejake', bio: 'I bake **bread** on weekends.', image: 'jake' },
      { username: 'anna', email: 'anna@example.com', password: 'annaanna', bio: 'Dragon keeper and *occasional* writer. See [my notes](https://example.com/anna).', image: 'anna' },
      { username: 'ben', email: 'ben@example.com', password: 'benbenben', bio: null, image: null },
      { username: 'chen', email: 'chen@example.com', password: 'chenchen', bio: 'Moth enthusiast.', image: 'chen' },
      { username: 'dora', email: 'dora@example.com', password: 'doradora', bio: 'Just looking around.', image: 'dora' },
    ],
    // follower -> followed
    follows: [
      ['jake', 'anna'],
      ['ben', 'anna'],
      ['chen', 'anna'],
      ['anna', 'jake'],
    ],
    articles: [
      { slug: 'how-to-train-your-dragon', title: 'How to train your dragon', description: 'Everything I wish I had known before the first egg hatched.', body: body1, tagList: ['dragons', 'training'], author: 'anna', createdAt: '2026-02-20T10:00:00.000Z', favoritedBy: ['ben', 'chen', 'dora'] },
      { slug: 'notes-on-sourdough', title: 'Notes on sourdough', description: 'Flour, water and a lot of waiting.', body: body2, tagList: ['baking', 'bread'], author: 'jake', createdAt: '2026-02-14T08:30:00.000Z', favoritedBy: ['anna'] },
      { slug: 'a-field-guide-to-moths', title: 'A field guide to moths', description: 'Twelve moths you can see from your kitchen window.', body: 'Moths are *not* butterflies.\n\nMost of them fly at night.', tagList: ['insects', 'travel'], author: 'chen', createdAt: '2026-02-02T19:15:00.000Z', favoritedBy: [] },
      { slug: 'dragons-of-the-north', title: 'Dragons of the north', description: 'They are smaller than you think.', body: 'Northern dragons are **small** and shy.', tagList: ['dragons'], author: 'anna', createdAt: '2026-01-25T12:00:00.000Z', favoritedBy: ['jake'] },
      { slug: 'planting-a-winter-garden', title: 'Planting a winter garden', description: 'Kale, leeks and a cold frame.', body: 'Start in **September**.', tagList: ['gardening'], author: 'ben', createdAt: '2026-01-11T07:45:00.000Z', favoritedBy: ['anna', 'chen'] },
      { slug: 'untitled-thoughts', title: 'Untitled thoughts', description: 'A draft that never got a title.', body: 'Nothing here yet.', tagList: [], author: 'ben', createdAt: '2026-01-03T22:10:00.000Z', favoritedBy: [] },
      { slug: 'a-very-long-title-that-needs-two-lines-on-a-phone-to-show-how-titles-wrap', title: 'A very long title that needs two lines on a phone to show how titles wrap', description: 'Long titles, long descriptions: the preview has to wrap them both without cutting a word in half.', body: 'Short body.', tagList: ['music', 'travel', 'insects'], author: 'chen', createdAt: '2025-12-19T16:20:00.000Z', favoritedBy: ['anna'] },
    ],
    comments: [
      { id: 1, article: 'how-to-train-your-dragon', author: 'chen', body: 'Lovely guide. Do dragons like *cheese*?', createdAt: '2026-02-21T09:00:00.000Z' },
      { id: 2, article: 'how-to-train-your-dragon', author: 'jake', body: 'Mine prefers apples.', createdAt: '2026-02-22T18:30:00.000Z' },
    ],
    tags: ['dragons', 'training', 'baking', 'bread', 'insects', 'travel', 'gardening', 'music'],
    nextCommentId: 3,
  };
}

// One flat colour per user, so a wrong avatar shows as a wrong colour.
const COLOURS = { jake: '#3a7bd5', anna: '#5cb85c', chen: '#d9534f', dora: '#f0ad4e' };
export function avatarSvg(name) {
  const c = COLOURS[name] ?? '#777777';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${c}"/><circle cx="32" cy="26" r="12" fill="#fff"/><rect x="12" y="42" width="40" height="22" rx="11" fill="#fff"/></svg>`;
}
