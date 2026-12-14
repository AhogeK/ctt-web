# Operations

> How to identify, check and triage the production frontend at <https://ctt.ahogek.com>.
>
> Release and rollback mechanics are documented in [release.md](release.md). nginx on the access
> host serves `/var/www/ctt.ahogek.com/current`, and the backend no longer publishes the frontend.
> This page answers three questions about the live deployment: what is running, is it healthy, and
> which layer broke.

## 1. Where production lives

| Thing                           | Location                                                                                           | Owner                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Frontend page and static assets | `https://ctt.ahogek.com/`, `/assets/*`, `/favicon.svg`, `/theme.js`, `/release.json`               | built from this repository; nginx on the access host serves `<root>/current`              |
| API                             | `https://ctt.ahogek.com/ctt-server/api/v1/*`                                                       | ctt-server (backend), behind the Caddy edge; only `/ctt-server/*` is tunneled there       |
| Release root                    | `/var/www/ctt.ahogek.com/` — `current` → `releases/<version>-<sha>`                                | release owner (build on `local-home-ubuntu`, flip on the access host)                     |
| Edge behaviour                  | TLS, static file serving, SPA fallback, cache headers, HTML security headers                       | nginx vhost `/etc/nginx/conf.d/ctt-server.conf` on the access host (`dogyun-hk`, VM81171) |
| Build host                      | `local-home-ubuntu`: temporary clone, `scripts/release.sh`, Node/pnpm, staging root `/srv/ctt-web` | ctt-web release owner                                                                     |
| Build-time API base             | `.env.production` sets `VITE_API_BASE_URL=/ctt-server`                                             | this repository's build — changing it requires a new build                                |

The access host terminates TLS for ctt.ahogek.com and serves the release itself; the backend is not
in that path. It has no checkout and no Node/pnpm: releases are built from a temporary clone on
`local-home-ubuntu` and copied to `/var/www/ctt.ahogek.com/releases/` (see
[release.md](release.md) §3). `current` is a symlink and the only mutable state — the release
directories beside it are immutable — and `open_file_cache` is off in the vhost, so a release or
rollback is visible on the next request instead of after a cache timeout.

The frontend and the API share one origin. The production build bakes the API base into the bundle,
so the browser requests `/ctt-server/api/v1/...` directly; nginx tunnels `/ctt-server` to the Caddy
edge, which fronts ctt-server. There is no separate API host.

Two routing rules matter when you read a response:

- **Unknown pages return the SPA.** Any non-asset path such as `/settings/profile` returns
  `index.html` with `200 text/html`; the router takes over in the browser.
- **Unknown assets return 404.** A path under `/assets/` that is not in the release returns
  `404` with the body `asset not found`. That distinction is how you tell a stale page from a bad
  route.

Because of the SPA fallback, **a wrong API path can still return `200` with HTML**. A health check
must inspect the body or content type, not the status code alone.

## 2. Identify the live version

`scripts/release.sh` writes `release.json` into the release directory, so production serves it next
to `index.html`. It names the build; `index.html` names its entry bundle with a content hash, and
that is the bytes production actually serves. Check both.

```json
{
  "version": "0.79.1",
  "commit": "27bab0f216eacfa24a541129f5dce6ba09f643cc",
  "shortCommit": "27bab0f216ea",
  "ref": "27bab0f216eacfa24a541129f5dce6ba09f643cc",
  "release": "0.79.1-27bab0f216ea",
  "createdAt": "2026-12-14T16:26:45.346Z",
  "entry": "/assets/index-BUEKeF2U.js",
  "indexSha256": "52b7b02b687190fa4dbc56db89ea1076fddccc239dbdbc027b79fd973659f664"
}
```

### 2.1 Read the release record and fingerprint

These snippets honour an exported `BASE` too (default `https://ctt.ahogek.com`):

```sh
node --input-type=module -e '
const base = process.env.BASE ?? "https://ctt.ahogek.com"
const release = await (await fetch(base + "/release.json")).json()
const html = await (await fetch(base + "/")).text()
const entry = html.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1]
const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]))]
if (!entry) throw new Error("no module entry in index.html")
console.log("release " + release.release)
console.log("commit  " + release.commit)
console.log("created " + release.createdAt)
console.log("record  " + release.entry)
console.log("entry   " + entry)
console.log("assets  " + assets.length)
console.log(entry === release.entry ? "match   entry equals release.json" : "MISMATCH entry differs from release.json")
for (const asset of assets) console.log(asset)
'
```

Run this now and keep the output. `release` and `commit` identify the build; `entry` must equal the
`index.html` script source. A `MISMATCH` means the served `index.html` was not written by that
`release.json`.

On the access host the same pair comes from the symlink and the directory it points at:

```sh
readlink /var/www/ctt.ahogek.com/current
cat /var/www/ctt.ahogek.com/current/release.json
```

`readlink` must print `releases/<release>` matching the served `release.json`. If it does not, the
files being served and the release `current` names disagree.

### 2.2 Match it against a clean checkout

Build the commit you believe is live and compare fingerprints. Same source, same lockfile and same
production environment produce the same hashes.

```sh
git status --short          # must be empty: local edits change the hashes
pnpm install --frozen-lockfile
pnpm build-only
node --input-type=module -e '
import { readFileSync } from "node:fs"
const base = process.env.BASE ?? "https://ctt.ahogek.com"
const local = readFileSync("dist/index.html", "utf8")
const live = await (await fetch(base + "/")).text()
const grab = (html) => new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]))
const a = grab(local)
const b = grab(live)
const shared = [...a].filter((asset) => b.has(asset))
console.log(`local ${a.size}, live ${b.size}, shared ${shared.length}`)
console.log("only in local build:", [...a].filter((asset) => !b.has(asset)))
console.log("only live:", [...b].filter((asset) => !a.has(asset)))
'
```

- Every local asset appears live and both lists are the same size: production was built from this
  checkout.
- Any difference: the live build is older, newer, or was built with different environment values
  (for example a different `VITE_OPERATOR_CONTACT`).

The local `index.html` hash must also equal `release.json`'s `indexSha256`:

```sh
node -e 'const { readFileSync } = require("node:fs"); const { createHash } = require("node:crypto"); console.log(createHash("sha256").update(readFileSync("dist/index.html")).digest("hex"))'
curl -fsS "${BASE:-https://ctt.ahogek.com}/" | shasum -a 256
```

Both lines must print `52b7b02b687190fa4dbc56db89ea1076fddccc239dbdbc027b79fd973659f664` for the
live `0.79.1-27bab0f216ea` release; the served value must also equal `indexSha256` in `release.json`.

`VITE_OPERATOR_CONTACT` is read at build time and changes strings in the bundle, so a deployment
that sets it will not match a build made without it. `VITE_API_BASE_URL` is fixed by
`.env.production` and normally matches.

### 2.3 Which commit is live

`release.json` names the full commit, and the build is reproducible, so the commit is verifiable
rather than something to ask for. Confirm it in three steps:

1. `readlink <root>/current` on the access host names `releases/<release>`, and the release
   directory's `release.json` is the one production serves (§2.1).
2. The served entry equals `release.json`'s `entry`, and the served `index.html` hash matches
   `indexSha256`.
3. Check out `commit` in a clean worktree and run §2.2. Every local asset must appear live with the
   same hashes.

If step 2 fails, production is not serving that release directory: treat it as a release or nginx
incident, not a frontend bug. Do not edit files in the served directory to "fix" a mismatch;
changing what is live is a release action (see [release.md](release.md)).

The first cutover record, with the release it published and the drill that followed, is in
[release.md](release.md) §3.5.

### 2.4 What a browser keeps between releases

The build ships a service worker (`/sw.js`) that precaches this release's own files — the entry,
the route chunks, styles, artwork — and answers navigations from a cached `index.html`. It caches
nothing else: `/ctt-server/**`, `/api/**` and `/release.json` are denied in the worker's navigation
route, no runtime cache is configured, and cross-origin requests (Sentry, hCaptcha) never reach it.
A signed-in response is therefore never replayed from disk, and signing out needs no cache purge.

**An installed browser serves the release its worker precached, not the one `current` points at.** A
deploy does not change that on its own: the worker is told to wait (`skipWaiting: false`), the app
offers "A new version is ready — Reload" and re-checks hourly, and until someone accepts, every tab
in that browser — including a newly opened one — is answered from the precache it already has.

#### A rollback does not reach an installed browser

Flipping `current` back to a release that predates the service worker is **invisible to a browser
that installed one**. That release has no `sw.js`, so nginx's SPA fallback answers the worker's
update request with `index.html` as `200 text/html`; the browser rejects it on the MIME type, no new
worker installs, and the old worker keeps serving the newer release from its precache. The switch
reaches only browsers that never installed the worker.

Recovery, in order of preference:

1. **Publish forward.** Build and serve a release containing the fix. Its `sw.js` installs the
   normal way, and installed browsers get the prompt on their next navigation or hourly check.
2. **Publish a build with the kill switch.** The flag must prefix `scripts/release.sh` (or be
   exported before it), because that script runs its own `pnpm build` gate — prefixing
   `pnpm build-only` alone builds a stub in a directory the script then overwrites, and the published
   worker stays the normal one. The release directory is `<version>-<sha>` and immutable, so the
   build must come from a clean checkout at a commit `current` does **not** already serve (the next
   commit on `master`, not the one being served); re-publishing the served commit is refused with
   `release ... already exists`:

   ```sh
   VITE_PWA_SELF_DESTROY=1 RELEASE_ROOT=/srv/ctt-web scripts/release.sh --keep 5 <a-commit-current-does-not-serve>
   ```

   The script flips its local staging `current`; production is flipped later in
   [release.md](release.md) §3.4. Before that flip, verify the **staged** release carries the stub,
   not a Workbox worker — this is the check that catches a lost flag:

   ```sh
   name=<version>-<short-sha>   # the name release.sh printed
   wc -c "/srv/ctt-web/releases/$name/sw.js"           # ~608 bytes
   grep -c 'registration.unregister()' "/srv/ctt-web/releases/$name/sw.js"   # 1
   ```

   A multi-kilobyte `sw.js` containing `precacheAndRoute` means the flag did not apply; do not
   transport that release. The stub's `activate` handler calls `registration.unregister()` and
   deletes every cache, so installed browsers drop the worker at their next update check and load
   from the network afterwards. Use it when the worker itself is what has to go.
   **`VITE_DISABLE_PWA=1` is not this switch**: it only stops the new build from registering, and an
   installed worker is never visited again, so it stays in place with its caches.

3. **One browser, now.** DevTools → Application → Service Workers → _Unregister_, then Storage →
   _Clear site data_. That person sees the served release immediately; nobody else is affected.

A rollback between two releases that both carry `sw.js` works through the normal update path: the
rolled-back release installs as a new worker and the prompt appears.

#### Serving the worker script

`/sw.js` and `/manifest.webmanifest` must be served `Cache-Control: no-cache`, or the browser keeps
the worker script it cached and the update check never sees a new one. Check a live origin with:

```sh
export BASE=${BASE:-https://ctt.ahogek.com}
curl -fsSI "$BASE/sw.js" | grep -i '^cache-control'
# expected: cache-control: no-cache
curl -fsSI "$BASE/manifest.webmanifest" | grep -i '^content-type'
# expected: content-type: application/manifest+json
```

The second check is the vhost's MIME map, which the build cannot control: if nginx serves the
manifest as `application/octet-stream` (or as `text/html` from the SPA fallback), browsers may log a
manifest error and the install prompt disappears even though the file is correct.

Put the header in a location matching exactly those two files, and mind nginx's inheritance rule:
`add_header` does not merge — a `location` block that declares **any** `add_header` drops every
`add_header` it would have inherited from `server`. The six security headers
([dev-handbook.md](dev-handbook.md) §8: `Content-Security-Policy`, `X-Frame-Options`,
`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`)
must therefore be repeated inside that block, or they disappear from `sw.js` and `manifest.webmanifest`
responses:

```nginx
location = /sw.js {
    add_header Cache-Control "no-cache" always;
    # repeat the six security headers from dev-handbook.md §8 here, or this block drops them
}

location = /manifest.webmanifest {
    add_header Cache-Control "no-cache" always;
    # same six headers again
}
```

Do **not** set this at `server` level: hashed files under `/assets/` are meant to stay immutable, and
a server-wide `no-cache` would give that up. If no location block is wanted at all, the vhost edit
has to reach the two paths some other way — any of them still repeats the security headers.

## 3. Health checks

Three checks cover the page, the API and one hashed asset. Each command is read-only and needs no
credentials. Set `BASE` once; it defaults to production but can point at a candidate served
locally from a staged release (see [release.md](release.md) §3.2):

```sh
export BASE=${BASE:-https://ctt.ahogek.com}
```

### 3.1 Page

```sh
curl -fsS -o /dev/null -w 'page %{http_code} %{content_type}\n' "$BASE/"
```

Expected: `page 200 text/html`. A `5xx`, a TLS error or an HTML error page means nginx or the
release it serves is the first suspect.

### 3.2 Public API config

```sh
curl -fsS "$BASE/ctt-server/api/v1/config/public" |
  node --input-type=module -e '
let raw = ""
for await (const chunk of process.stdin) raw += chunk
const body = JSON.parse(raw)
if (body.success !== true || typeof body.data?.termsVersion !== "string") {
  console.error("unexpected public config:", raw)
  process.exit(1)
}
console.log("config 200 success=true termsVersion=" + body.data.termsVersion)
'
```

Expected: `config 200 success=true termsVersion=...` and a JSON body shaped like:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": { "termsVersion": "1.0.0", "captchaSiteKey": "..." },
  "timestamp": "2026-12-12T18:23:52.064235924Z"
}
```

`captchaSiteKey` is public by design; it is the hCaptcha site key, not a secret. If this path
returns HTML, nginx is not tunneling `/ctt-server` and the frontend will fail on every API call
even though the page itself loads.

A `HEAD` monitor that sends an `Origin` header reads `403` on this route. That is the API's current
CORS handling, a known divergence from the document path, not an outage: monitor with `GET`, or
treat the `403` as the API's answer.

### 3.3 Hashed asset

```sh
entry=$(node --input-type=module -e '
const base = process.env.BASE ?? "https://ctt.ahogek.com"
const html = await (await fetch(base + "/")).text()
const entry = html.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1]
if (!entry) throw new Error("no module entry in index.html")
process.stdout.write(entry)
')
curl -fsS -o /dev/null -w "asset %{http_code} %{content_type}\n" "$BASE$entry"
echo "entry $entry"
```

Expected: `asset 200 application/javascript` and the fingerprint from §2.1. A `404` here while the
page returns `200` means the served `index.html` and the asset directory are out of sync — a
release or edge caching problem, not a frontend bug.

### 3.4 One-shot health check

```sh
node --input-type=module -e '
const base = process.env.BASE ?? "https://ctt.ahogek.com"
let failed = false
const fail = (message) => {
  console.error("FAIL " + message)
  failed = true
}

const page = await fetch(base + "/")
const html = await page.text()
if (page.status !== 200 || !page.headers.get("content-type")?.startsWith("text/html")) {
  fail("page " + page.status)
} else {
  console.log("page 200 text/html")
}

const entry = html.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1]
if (!entry) {
  fail("no module entry in index.html")
} else {
  const asset = await fetch(base + entry)
  if (asset.status !== 200) fail("asset " + entry + " " + asset.status)
  else console.log("asset 200 " + entry)
}

const config = await fetch(base + "/ctt-server/api/v1/config/public")
const body = await config.json().catch(() => null)
if (config.status !== 200 || body?.success !== true || typeof body?.data?.termsVersion !== "string") {
  fail("public config " + config.status + " " + JSON.stringify(body))
} else {
  console.log("config 200 success=true termsVersion=" + body.data.termsVersion)
}

if (failed) process.exit(1)
'
```

Exit code `0` and three `200` lines mean the page, the API and the asset are all being served. It
does not prove that sign-in, OAuth or writes work; for those, use a browser and the checks in §4.

### 3.5 Security headers

The page depends on security headers delivered by HTTP, not only the `<meta>` CSP in the bundle
(see [dev-handbook.md](dev-handbook.md#8-security-headers) and [security.md](security.md)). nginx
sends all six from the vhost with `always`, so `/`, `/assets/*`, the SPA fallback and error
responses carry them. Inspect what production actually sends:

```sh
curl -sSI "$BASE/" |
  grep -iE '^(content-security-policy|x-frame-options|x-content-type-options|referrer-policy|strict-transport-security|permissions-policy):'
```

If one is missing, the owner is the vhost `/etc/nginx/conf.d/ctt-server.conf`, not the frontend
release. `/ctt-server/*` keeps the Caddy/ctt-server set, which still differs from the document set
(`referrer-policy: no-referrer`, no `Permissions-Policy`); [security.md](security.md) §2 records
that gap. Check it separately when an API response is involved.

## 4. Read what failed

Work from the browser outwards. The goal is to name the layer before changing anything.

### 4.1 Browser console

Open DevTools → Console on the failing page.

- `Failed to fetch dynamically imported module` or a chunk `404` usually means the HTML predates
  the current assets: a stale tab, a proxy cache, or a release that removed old files too early.
  Reload once; if a fresh reload still fails, check §3.1 and §3.3 and treat it as a release/edge
  problem.
- `Refused to connect` or a CSP violation naming `connect-src` means the API base or an added
  origin is not allowed by the policy (see the CSP note in
  [dev-handbook.md](dev-handbook.md#8-security-headers)).
- An uncaught `TypeError` that starts right after a deploy is a frontend release problem: capture
  the message and the first stack frame, then roll back or forward.

### 4.2 Network panel

Filter Fetch/XHR and look at requests to `/ctt-server/api/v1/...`:

| Look at                      | Why                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------- |
| Status code                  | `4xx` is a request/auth problem; `5xx` is ctt-server or the proxy                 |
| `content-type`               | `text/html` on an API path means the request fell through to the SPA, not the API |
| Response body                | Carries the machine-readable `code` used by the UI's message mapping              |
| `x-trace-id` response header | Correlates the request with backend logs                                          |
| Request URL                  | Confirms the browser is calling `/ctt-server/...`, not `/api/...`                 |

`/api/v1/config/public` on this host returns `index.html` with `200`; only `/ctt-server/api/v1/...`
is the API. If the Network panel shows the wrong prefix, the live bundle was built with the wrong
`VITE_API_BASE_URL`, or an nginx rule rewrote the path.

### 4.3 API envelope

Success responses use the ctt-server envelope:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {},
  "timestamp": "2026-12-12T18:23:52.064235924Z"
}
```

Error responses carry the error code and trace id. A request rejected by the authentication filter
looks like this (values shortened):

```json
{
  "success": false,
  "message": "Token invalid",
  "data": {
    "code": "AUTH_003",
    "message": "Token invalid",
    "details": null,
    "traceId": "43c4846f66acb31594bf481ab1da0465",
    "httpStatus": 401,
    "retryAfter": null
  },
  "timestamp": 1797099847.77
}
```

The client accepts the code at the top level or under `data.code`; the exact timestamp
representation is not part of the contract the UI relies on. Known codes map to localized messages
through `src/lib/utils/api-error.ts`; unknown codes intentionally show a generic retry message and
never print the code to the user. That is why the Network panel, not the toast, tells you what
failed.

The trace id also appears in the `x-trace-id` response header. Give that value, the UTC time, the
request path and the HTTP status to the backend owner; it is the shortest path to the server log
line. Never paste cookies, `Authorization` headers or tokens into an issue.

### 4.4 What the page itself sees

Run this in the failing page's console. It uses the page's own origin and credentials, so a failure
here reproduces what the app experiences:

```js
await (await fetch('/ctt-server/api/v1/config/public')).json()
```

A parsed object means the API path and proxy are correct for this browser. An HTML parse error or a
`404` points at nginx or the build-time API base.

## 5. Who owns which step

| Step                                                                                                | Owner                                                                                         | Evidence to attach                                       |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Build on `local-home-ubuntu`, transport to `dogyun-hk`, flip `current`                              | ctt-web release owner                                                                         | Release name and sha, `release.json`, `readlink current` |
| Serve `<root>/current`: `index.html`, `/assets/*`, `/release.json`, SPA fallback, TLS, HTML headers | edge/reverse proxy owner — nginx vhost `/etc/nginx/conf.d/ctt-server.conf` on the access host | `curl -sSI` output, `readlink current`, vhost change     |
| Tunnel `/ctt-server/*` to the Caddy edge                                                            | edge/reverse proxy owner                                                                      | The tunnel configuration and the API response headers    |
| Decide and perform a rollback or forward fix                                                        | ctt-web release owner                                                                         | Before/after fingerprints, health checks, release names  |
| `/ctt-server/api/v1/*` responses, status codes, cookies, API headers                                | ctt-server (backend) owner                                                                    | `x-trace-id`, UTC timestamp, request path, response body |
| Public config values (`termsVersion`, `captchaSiteKey`)                                             | backend configuration                                                                         | Response from §3.2                                       |
| `VITE_*` values baked into the bundle                                                               | ctt-web release owner                                                                         | The build named by the served `release.json`             |

No frontend key, DSN or token belongs in this repository. If a check needs a credential, it is not a
check this runbook performs — hand it to the owner above.

## 6. Escalation: the three most likely failures

### 6.1 The page is blank, shows an old build, or fails to load a chunk

|              |                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First checks | §3.1, §3.3; console for a chunk `404`; compare the live fingerprint with the intended build                                                                                                                                                           |
| Likely owner | Frontend release, then edge cache                                                                                                                                                                                                                     |
| Action       | Reload once. If the asset is `404`, have the release owner verify the served build against `<root>/current` and roll back if needed (a rollback is a release action owned by the release owner). Do not copy files by hand into the served directory. |

### 6.2 The page loads but sign-in, data or writes fail

|              |                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First checks | §3.2; Network panel for `/ctt-server/api/v1/*`; status, body `code`, `x-trace-id`                                                                                                                                                                                     |
| Likely owner | Backend API for `5xx` and unexpected `401`/`403`; frontend release if the bundle calls the wrong base                                                                                                                                                                 |
| Action       | Send the backend owner the path, UTC time, status, body code and trace id. For a browser-side `401` that clears the session, include the auth code (`AUTH_003`, `AUTH_007`, `AUTH_009` are terminal; `AUTH_002` is a normal refresh). Never include the token itself. |

### 6.3 The API path returns HTML, or the browser blocks API requests

|              |                                                                                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| First checks | `content-type` on the response; console CSP message; request prefix in the Network panel                                                                                                                                                                                                                                 |
| Likely owner | Edge (missing `/ctt-server` proxy or an HTML fallback catching the API) or frontend release (wrong `VITE_API_BASE_URL` baked in)                                                                                                                                                                                         |
| Action       | If `curl` from §3.2 returns JSON but the browser gets HTML, compare the request URL with the live bundle's base. If `curl` also gets HTML, the `/ctt-server` tunnel is missing; hand it to the edge owner. If CSP names a blocked origin, update the vhost policy and the meta CSP together, then publish a new release. |

When a fix is not a release action, keep it read-only: collect the outputs above, identify the
owner, and hand over the evidence. Production changes go through the release owner, not through
manual edits on the server.
