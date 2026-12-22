// Offline Conduit (RealWorld) API for the class-components-to-hooks proof, written for this pack. It answers the requests of
// gothinkster/react-redux-realworld-example-app (src/agent.js at the pin) the way the RealWorld API spec does: `offset` counts
// articles, `limit` is 10 on the home feeds and 5 on a profile, newest first, validation errors as
// `{errors: {<field>: ["can't be blank"]}}` (the app's ListErrors prints "<field> <message>"), 401 without the token.
// Stateless: every answer depends on the request only (data.mjs), so every state can start from a fresh page and a write
// answers as if it had been stored without changing what the next request sees.
// Usage: node server.mjs [port]   (default 18095)
import http from 'node:http';
import { articles, avatarSvg, comments, follows, PASSWORD, tags, users } from './data.mjs';

const port = Number(process.argv[2] ?? 18095);
const NOW = '2026-03-02T09:00:00.000Z';

const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, {
    'content-type': type,
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': '*',
  });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const status = (code, errors) => Object.assign(new Error('api'), { code, body: { errors } });
// The RealWorld API's validation answer, one entry per blank field, in the order given.
const blank = (obj, fields) => {
  const errors = {};
  for (const f of fields) if (!String(obj?.[f] ?? '').trim()) errors[f] = ["can't be blank"];
  if (Object.keys(errors).length) throw status(422, errors);
};
const slugify = (s) =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function handle(method, path, query, auth, input, origin) {
  const img = (name) => (name ? `${origin}/img/${name}.svg` : null);
  const user = (name) => users.find((u) => u.username === name);
  const me = auth === 'Token jake-token' ? user('jake') : undefined;
  const needMe = () => {
    if (!me) throw status(401, { token: ['is missing'] });
    return me;
  };
  const profile = (u) => ({
    username: u.username,
    bio: u.bio,
    image: img(u.image),
    following: me ? follows.some(([f, t]) => f === me.username && t === u.username) : false,
  });
  const userOut = (u) => ({ email: u.email, username: u.username, bio: u.bio, image: img(u.image), token: `${u.username}-token` });
  const article = (x) => ({
    slug: x.slug,
    title: x.title,
    description: x.description,
    body: x.body,
    tagList: x.tagList,
    createdAt: x.createdAt,
    updatedAt: x.createdAt,
    favorited: me ? x.favoritedBy.includes(me.username) : false,
    favoritesCount: x.favoritedBy.length,
    author: profile(user(x.author)),
  });
  const find = (slug) => {
    const x = articles.find((y) => y.slug === slug);
    if (!x) throw status(404, { article: ['not found'] });
    return x;
  };
  const page = (list) => {
    const limit = Number.parseInt(query.get('limit') ?? '20', 10) || 20;
    const offset = Number.parseInt(query.get('offset') ?? '0', 10) || 0;
    return { articles: list.slice(offset, offset + limit).map(article), articlesCount: list.length };
  };
  let m;
  if (method === 'GET' && path === '/tags') return [200, { tags }];
  if (method === 'GET' && path === '/articles') {
    let list = articles;
    if (query.get('tag')) list = list.filter((x) => x.tagList.includes(query.get('tag')));
    if (query.get('author')) list = list.filter((x) => x.author === query.get('author'));
    if (query.get('favorited')) list = list.filter((x) => x.favoritedBy.includes(query.get('favorited')));
    return [200, page(list)];
  }
  if (method === 'GET' && path === '/articles/feed') {
    const u = needMe();
    const followed = follows.filter(([f]) => f === u.username).map(([, t]) => t);
    return [200, page(articles.filter((x) => followed.includes(x.author)))];
  }
  if (method === 'POST' && path === '/articles') {
    const u = needMe();
    const inp = input?.article ?? {};
    blank(inp, ['title', 'description', 'body']);
    const x = { ...inp, slug: slugify(inp.title), tagList: inp.tagList ?? [], author: u.username, createdAt: NOW, favoritedBy: [] };
    return [200, { article: article(x) }];
  }
  if ((m = path.match(/^\/articles\/([^/]+)\/favorite$/)) && (method === 'POST' || method === 'DELETE')) {
    const u = needMe();
    const x = find(m[1]);
    const others = x.favoritedBy.filter((n) => n !== u.username);
    return [200, { article: article({ ...x, favoritedBy: method === 'POST' ? [...others, u.username] : others }) }];
  }
  if ((m = path.match(/^\/articles\/([^/]+)\/comments$/))) {
    const x = find(m[1]);
    const out = (c) => ({ id: c.id, body: c.body, createdAt: c.createdAt, updatedAt: c.createdAt, author: profile(user(c.author)) });
    if (method === 'GET') return [200, { comments: comments.filter((c) => c.article === x.slug).map(out) }];
    if (method === 'POST') {
      const u = needMe();
      blank(input?.comment, ['body']);
      return [200, { comment: out({ id: 3, body: input.comment.body, author: u.username, createdAt: NOW }) }];
    }
  }
  if (method === 'DELETE' && (m = path.match(/^\/articles\/([^/]+)\/comments\/(\d+)$/))) {
    needMe();
    find(m[1]);
    return [200, {}];
  }
  if ((m = path.match(/^\/articles\/([^/]+)$/))) {
    const x = find(m[1]);
    if (method === 'GET') return [200, { article: article(x) }];
    const u = needMe();
    if (x.author !== u.username) throw status(403, { article: ['forbidden'] });
    if (method === 'DELETE') return [200, {}];
    if (method === 'PUT') {
      const inp = input?.article ?? {};
      return [200, { article: article({ ...x, ...inp, slug: inp.title ? slugify(inp.title) : x.slug }) }];
    }
  }
  if ((m = path.match(/^\/profiles\/([^/]+)(\/follow)?$/))) {
    const p = user(decodeURIComponent(m[1]));
    if (m[2]) {
      const u = needMe();
      if (!p) throw status(404, { profile: ['not found'] });
      const following = method === 'POST';
      return [200, { profile: { ...profile(p), following: following && u.username !== p.username } }];
    }
    if (!p) throw status(404, { profile: ['not found'] });
    return [200, { profile: profile(p) }];
  }
  if (method === 'POST' && path === '/users/login') {
    const inp = input?.user ?? {};
    blank(inp, ['email', 'password']);
    const u = users.find((x) => x.email === inp.email);
    if (!u || u.username !== 'jake' || inp.password !== PASSWORD) throw status(422, { 'email or password': ['is invalid'] });
    return [200, { user: userOut(u) }];
  }
  if (method === 'POST' && path === '/users') {
    const inp = input?.user ?? {};
    blank(inp, ['username', 'email', 'password']);
    return [200, { user: userOut({ username: inp.username, email: inp.email, bio: null, image: null }) }];
  }
  if (path === '/user' && method === 'GET') return [200, { user: userOut(needMe()) }];
  if (path === '/user' && method === 'PUT') {
    const u = needMe();
    const inp = input?.user ?? {};
    blank(inp, ['username', 'email']);
    return [200, { user: { ...userOut(u), username: inp.username, email: inp.email, bio: inp.bio ?? u.bio } }];
  }
  throw status(404, { body: [`no mock for ${method} ${path}`] });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  http
    .createServer((req, res) => {
      const origin = `http://${req.headers.host}`;
      const url = new URL(req.url, origin);
      const path = url.pathname.replace(/^\/api/, '').replace(/\/+$/, '') || '/';
      if (req.method === 'OPTIONS') return send(res, 204, '');
      const m = path.match(/^\/img\/([a-z]+)\.svg$/);
      if (m) return send(res, 200, avatarSvg(m[1]), 'image/svg+xml');
      let raw = '';
      req.on('data', (c) => {
        raw += c;
      });
      req.on('end', () => {
        try {
          let input;
          try {
            input = raw ? JSON.parse(raw) : undefined;
          } catch {
            input = undefined;
          }
          const [code, body] = handle(req.method, path, url.searchParams, req.headers.authorization, input, origin);
          send(res, code, body);
        } catch (e) {
          send(res, e.code ?? 500, e.body ?? { errors: { body: [String(e.message)] } });
        }
      });
    })
    .listen(port, '127.0.0.1', () => console.log(`conduit mock api on http://127.0.0.1:${port}`));
}
