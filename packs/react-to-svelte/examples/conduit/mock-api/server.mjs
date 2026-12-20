// Offline Conduit API for the react-to-svelte proof, written for this pack. It answers like the original's own backend
// (TonyMckes/conduit-realworld-example-app, `backend/` at the pinned commit): the same routes, `offset` is a PAGE index that
// the backend multiplies by `limit` (controllers/articles.js), newest article first, errors as `{errors: {body: [message]}}`
// with the backend's messages and statuses (helper/customErrors.js, middleware/errorHandler.js), `slugify` of helper/helpers.js.
// State lives in memory (data.mjs); `POST /__reset` restores it, reset.sh calls it before every capture run.
// Usage: node server.mjs [port]   (default 18095)
import http from 'node:http';
import { avatarSvg, seed } from './data.mjs';

const port = Number(process.argv[2] ?? 18095);
let db = seed();

const err = (status, message) => Object.assign(new Error(message), { status });
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, {
    'content-type': type,
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': '*',
  });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const slugify = (s) => s.trim().toLowerCase().replace(/\W|_/g, '-');
const user = (name) => db.users.find((u) => u.username === name);

export function handle(method, path, query, auth, input, origin) {
  const img = (name) => (name ? `${origin}/img/${name}.svg` : null);
  const me = auth?.startsWith('Token ') ? user(auth.slice(6).replace(/-token$/, '')) : undefined;
  const needMe = () => {
    if (!me) throw err(401, 'You need to login first!');
    return me;
  };
  const profile = (u) => ({
    username: u.username,
    bio: u.bio,
    image: img(u.image),
    following: me ? db.follows.some(([a, b]) => a === me.username && b === u.username) : false,
    followersCount: db.follows.filter(([, b]) => b === u.username).length,
  });
  const userOut = (u) => ({ email: u.email, username: u.username, bio: u.bio, image: img(u.image), token: `${u.username}-token` });
  const article = (a) => ({
    slug: a.slug,
    title: a.title,
    description: a.description,
    body: a.body,
    tagList: a.tagList,
    createdAt: a.createdAt,
    updatedAt: a.createdAt,
    favorited: me ? a.favoritedBy.includes(me.username) : false,
    favoritesCount: a.favoritedBy.length,
    author: profile(user(a.author)),
  });
  const findArticle = (slug) => {
    const a = db.articles.find((x) => x.slug === slug);
    if (!a) throw err(404, 'Article not found ');
    return a;
  };
  const page = (list) => {
    const limit = Number.parseInt(query.get('limit') ?? '3', 10);
    const offset = Number(query.get('offset') ?? 0) * limit;
    return { articles: list.slice(offset, offset + limit).map(article), articlesCount: list.length };
  };
  let m;
  if (method === 'GET' && path === '/tags') return [200, { tags: db.tags }];
  if (method === 'GET' && path === '/articles') {
    let list = db.articles;
    const tag = query.get('tag');
    const author = query.get('author');
    const fav = query.get('favorited');
    if (tag) list = list.filter((a) => a.tagList.includes(tag));
    if (author) list = list.filter((a) => a.author === author);
    if (fav) list = list.filter((a) => a.favoritedBy.includes(fav));
    return [200, page(list)];
  }
  if (method === 'GET' && path === '/articles/feed') {
    const u = needMe();
    const followed = db.follows.filter(([a]) => a === u.username).map(([, b]) => b);
    return [200, page(db.articles.filter((a) => followed.includes(a.author)))];
  }
  if (method === 'POST' && path === '/articles') {
    const u = needMe();
    const { title, description, body, tagList } = input?.article ?? {};
    if (!title) throw err(422, 'A title is required');
    if (!description) throw err(422, 'A description is required');
    if (!body) throw err(422, 'An article body is required');
    const slug = slugify(title);
    if (db.articles.some((a) => a.slug === slug)) throw err(422, 'Title already exists.. ');
    const tags = (Array.isArray(tagList) ? tagList : String(tagList ?? '').split(/,| /)).map((t) => t.trim()).filter(Boolean);
    const a = { slug, title, description, body, tagList: tags, author: u.username, createdAt: '2026-03-02T09:00:00.000Z', favoritedBy: [] };
    db.articles.unshift(a);
    return [201, { article: article(a) }];
  }
  if ((m = path.match(/^\/articles\/([^/]+)\/favorite$/))) {
    const u = needMe();
    const a = findArticle(m[1]);
    a.favoritedBy = a.favoritedBy.filter((n) => n !== u.username);
    if (method === 'POST') a.favoritedBy.push(u.username);
    return [200, { article: article(a) }];
  }
  if ((m = path.match(/^\/articles\/([^/]+)\/comments$/))) {
    const a = findArticle(m[1]);
    if (method === 'GET') {
      const list = db.comments.filter((c) => c.article === a.slug);
      return [200, { comments: list.map((c) => ({ id: c.id, body: c.body, createdAt: c.createdAt, updatedAt: c.createdAt, author: profile(user(c.author)) })) }];
    }
    if (method === 'POST') {
      const u = needMe();
      const body = input?.comment?.body;
      if (!body) throw err(422, 'Comment body is required');
      const c = { id: db.nextCommentId++, article: a.slug, author: u.username, body, createdAt: '2026-03-02T09:00:00.000Z' };
      db.comments.unshift(c);
      return [201, { comment: { id: c.id, body, createdAt: c.createdAt, updatedAt: c.createdAt, author: profile(u) } }];
    }
  }
  if (method === 'DELETE' && (m = path.match(/^\/articles\/([^/]+)\/comments\/(\d+)$/))) {
    const u = needMe();
    findArticle(m[1]);
    const c = db.comments.find((x) => x.id === Number(m[2]));
    if (!c) throw err(404, 'Comment not found ');
    if (c.author !== u.username) throw err(403, 'You are not the author of this comment');
    db.comments = db.comments.filter((x) => x !== c);
    return [200, { message: { body: ['Comment deleted successfully'] } }];
  }
  if ((m = path.match(/^\/articles\/([^/]+)$/))) {
    const a = findArticle(m[1]);
    if (method === 'GET') return [200, { article: article(a) }];
    const u = needMe();
    if (a.author !== u.username) throw err(403, 'You are not the author of this article');
    if (method === 'DELETE') {
      db.articles = db.articles.filter((x) => x !== a);
      return [200, { message: { body: ['Article deleted successfully'] } }];
    }
    if (method === 'PUT') {
      const { title, description, body, tagList } = input?.article ?? {};
      if (title) Object.assign(a, { title, slug: slugify(title) });
      if (description) a.description = description;
      if (body) a.body = body;
      if (tagList) a.tagList = (Array.isArray(tagList) ? tagList : String(tagList).split(/,| /)).map((t) => t.trim()).filter(Boolean);
      return [200, { article: article(a) }];
    }
  }
  if ((m = path.match(/^\/profiles\/([^/]+)(\/follow)?$/))) {
    const p = user(decodeURIComponent(m[1]));
    if (m[2]) {
      const u = needMe();
      if (!p) throw err(404, 'User profile not found ');
      db.follows = db.follows.filter(([a, b]) => !(a === u.username && b === p.username));
      if (method === 'POST') db.follows.push([u.username, p.username]);
      return [200, { profile: profile(p) }];
    }
    if (!p) throw err(404, 'User profile not found ');
    return [200, { profile: profile(p) }];
  }
  if (method === 'POST' && path === '/users/login') {
    const { email, password } = input?.user ?? {};
    const u = db.users.find((x) => x.email === email);
    if (!u) throw err(404, 'Email not found sign in first');
    if (u.password !== password) throw err(422, 'Wrong email/password combination');
    return [200, { user: userOut(u) }];
  }
  if (method === 'POST' && path === '/users') {
    const { username, email, password } = input?.user ?? {};
    if (!username) throw err(422, 'A username is required');
    if (!email) throw err(422, 'An email is required');
    if (!password) throw err(422, 'A password is required');
    if (db.users.some((x) => x.email === email)) throw err(422, 'Email already exists.. try logging in');
    const u = { username, email, password, bio: null, image: null };
    db.users.push(u);
    return [201, { user: userOut(u) }];
  }
  if (path === '/user' && method === 'GET') return [200, { user: userOut(needMe()) }];
  if (path === '/user' && method === 'PUT') {
    const u = needMe();
    const { username, email, bio, image } = input?.user ?? {};
    if (username) u.username = username;
    if (email) u.email = email;
    if (bio !== undefined) u.bio = bio;
    if (image !== undefined) u.image = image ? u.image : null;
    return [200, { user: userOut(u) }];
  }
  throw err(404, `no mock for ${method} ${path}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  http
    .createServer((req, res) => {
      const origin = `http://${req.headers.host}`;
      const url = new URL(req.url, origin);
      const path = url.pathname.replace(/^\/api/, '').replace(/\/+$/, '') || '/';
      if (req.method === 'OPTIONS') return send(res, 204, '');
      let m;
      if ((m = path.match(/^\/img\/([a-z]+)\.svg$/))) return send(res, 200, avatarSvg(m[1]), 'image/svg+xml');
      let raw = '';
      req.on('data', (c) => {
        raw += c;
      });
      req.on('end', () => {
        if (req.method === 'POST' && path === '/__reset') {
          db = seed();
          return send(res, 200, { reset: true });
        }
        try {
          const input = raw ? JSON.parse(raw) : undefined;
          const [code, body] = handle(req.method, path, url.searchParams, req.headers.authorization, input, origin);
          send(res, code, body);
        } catch (e) {
          send(res, e.status ?? 500, { errors: { body: [e.message] } });
        }
      });
    })
    .listen(port, '127.0.0.1', () => console.log(`conduit mock api on http://127.0.0.1:${port}`));
}
