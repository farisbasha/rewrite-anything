// Offline stand-in for the one GitHub REST API call the application makes (read in the original's
// src/app/pages/HomePage/Features/GithubRepoForm/slice/saga.ts at the pin):
//   GET /users/:username/repos?type=all&sort=updated -> 200 [{id, name, stargazers_count, html_url}, ...]
// Each username below answers one way, so every branch of the saga is reachable from the flow:
//   react-boilerplate   200, the six repositories of fixtures.json (the form's initial username: the page-load state)
//   anna                200, two repositories, at once
//   slow-user           200, three repositories, after 2.5 s: an answer that comes back after a later request's answer
//                       (the saga's takeLatest drops it; state repos-latest-wins)
//   very-slow-user      200, [], after 30 s: still pending when the page is captured (state repos-loading)
//   no-repos-user       200, []                     -> "User has no repository"
//   server-down         500, {message}              -> "An error has occurred!"
//   no-cors-user        200 without the CORS header -> fetch rejects with "Failed to fetch" -> the rate-limit text
//   anything else       404, {message: "Not Found"} -> "There is no such user"
// The data is ours (invented names and star counts). Nothing is written, so no reset is needed. Usage: node server.mjs [port]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const port = Number(process.argv[2] ?? 18095);
const db = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures.json'), 'utf8'));

const send = (res, status, body, cors = true) => {
  if (res.destroyed) return;
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    ...(cors ? { 'access-control-allow-origin': '*' } : {}),
  });
  res.end(JSON.stringify(body));
};
const later = (ms, fn) => setTimeout(fn, ms).unref();

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const m = /^\/users\/([^/]+)\/repos$/.exec(url.pathname);
    if (req.method !== 'GET' || !m) return send(res, 404, { message: 'Not Found' });
    const user = decodeURIComponent(m[1]);
    if (user === 'react-boilerplate') return send(res, 200, db.repos);
    if (user === 'anna') return send(res, 200, db.anna);
    if (user === 'slow-user') return later(2500, () => send(res, 200, db['slow-user']));
    if (user === 'very-slow-user') return later(30000, () => send(res, 200, []));
    if (user === 'no-repos-user') return send(res, 200, []);
    if (user === 'server-down') return send(res, 500, { message: 'Server Error' });
    if (user === 'no-cors-user') return send(res, 200, db.repos, false);
    return send(res, 404, { message: 'Not Found' });
  })
  .listen(port, '127.0.0.1', () => console.log(`mock GitHub API on http://127.0.0.1:${port}`));
