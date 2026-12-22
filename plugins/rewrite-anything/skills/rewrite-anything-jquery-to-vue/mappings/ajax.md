---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://api.jquery.com/jQuery.ajax/
---
# AJAX

`$.ajax` and its shorthands to `fetch`, called from `onMounted` or a handler, the answer written into a `ref`. Keep what jQuery
sends and when it calls back; the sample (a job board against json-server) uses `ajax.01` to `ajax.03`, `ajax.05` and `ajax.06`.

| id | jQuery | Vue | Why |
|---|---|---|---|
| ajax.01 | `$.ajax({ url, method, success })`, no `error` | `fetch`, then `if (!res.ok) return`, then `res.json()` in a `try`; on any failure do nothing | jQuery calls `success` only for a 2xx answer whose body parses (`textStatus` "parsererror" goes to `error`). The sample passes no `error`: a failed request changes nothing on screen. |
| ajax.02 | `error: fn` or `.fail(fn)` | `catch` and the same branch for a status outside 200-299 | `fetch` rejects only on a network error; a 404 or 500 resolves. Check `res.ok` or the error branch never runs. *Docs only.* |
| ajax.03 | `data: { a: 1 }` on a POST or PATCH | A form-encoded body (`a=1`, spaces as `+`), content type `application/x-www-form-urlencoded; charset=UTF-8` | jQuery converts an object "into a query string using jQuery.param()"; that content type is its default. Sending JSON instead stores other values in json-server. |
| ajax.04 | `data` on a GET, an object or a string | Append it to the URL (`?a=1`, or `&text` for a string) | "If the HTTP method is one that cannot have an entity body, such as GET, the data is appended to the URL." The sample's sign-up asks for `/users?userName=kemi&kemi`. |
| ajax.05 | `contentType: 'application/json'` with `data: JSON.stringify(...)` | The same string as the body, the same content type | The key order of the string is the order the original wrote; keep it. |
| ajax.06 | A hard-coded API address (`http://localhost:3000`) | The same address, or one build-time setting that defaults to it | The proof's mock listens on the original's address so the original needs no change. |
| ajax.07 | `$.getJSON(url, fn)` | `fetch(url)` then `res.json()`, the callback only on success | "equivalent to `$.ajax({ dataType: "json", url, data, success })`"; a body that is not JSON "will usually fail silently". *Docs only.* |
| ajax.08 | `.done().fail().always()` | `try / catch / finally` around the `await` | `finally` runs after both. *Docs only.* |
| ajax.09 | A loading flag set before `$.ajax` and cleared in `complete` | A `ref(false)` set before the `await` and cleared in `finally` | A flag cleared only on success stays on after an error. *Docs only.* |
