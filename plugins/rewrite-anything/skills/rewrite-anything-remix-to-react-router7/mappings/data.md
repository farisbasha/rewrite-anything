---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://remix.run/docs/en/main/start/future-flags#v3_singlefetch
---
# Loaders, actions, responses and their types

| id | Remix 2 | React Router 7 | Why |
|---|---|---|---|
| data.01 | `return json({ note })` | `return { note }` | Future flags guide (single fetch): "Single Fetch supports JSON objects and Promises out of the box, so you can return the raw data". |
| data.02 | `return json({ errors }, { status: 400 })` from an action ([login.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/routes/login.tsx), [join.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/routes/join.tsx), [notes.new.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/routes/notes.new.tsx)) | `return data({ errors }, { status: 400 })` | "If you were using the second parameter of `json`/`defer` to set a custom status or headers on your response, you can continue doing so via the new `data` API". A plain object would answer 200: the page looks the same, the status is not. |
| data.03 | `throw new Response("Not Found", { status: 404 })` from a loader ([notes.$noteId.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/routes/notes.$noteId.tsx)) | `throw data("Not Found", { status: 404 })` (a thrown `Response` is still accepted) | Error boundary how-to: "You can intentionally `throw data()` (with a proper status code) to the closest error boundary". `isRouteErrorResponse` sees both. |
| data.04 | `redirect(...)`, `throw redirect(...)` (the sample's `requireUserId`, `createUserSession`, `logout`) | The same, from `react-router` | Step 2's own example. A redirect that sets a cookie keeps its `headers` argument. |
| data.05 | `useLoaderData<typeof loader>()`, `useActionData<typeof action>()` | Still there; with typegen, `Route.ComponentProps` (`loaderData`, `actionData`) | Type safety page. Keep the hooks where a component is not the route module (the sample's `useUser`). |
| data.06 | `LoaderFunctionArgs`, `ActionFunctionArgs` | `Route.LoaderArgs`, `Route.ActionArgs` from `./+types/<route>` | Type safety page: "The following types are generated for each route: `LoaderArgs` ...". Run `react-router typegen` before `tsc` (`build.04`). |
| data.07 | `defer({ a, b })` and `<Await>` | `return { a, b }` with the promise inside, `<Await>` unchanged | Future flags guide: "`return defer({ tasks, lazyStuff })` ... `return { tasks, lazyStuff }`". *Docs only*: the sample never defers. |
| data.08 | `Form method="post"` posting to its own route, `Form action="/logout"` | Unchanged | `Form` moves package only (`imports.01`); its action resolves the same. |
