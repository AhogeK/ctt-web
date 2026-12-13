# Operations

> How to identify, check and triage the production frontend at <https://ctt.ahogek.com>.
>
> Release and rollback mechanics are documented in [release.md](release.md). Production is still
> served by the backend publish step until the release owner performs the first frontend cutover;
> until then every release action goes through the release owner. This page answers three questions
> about the live deployment: what is running, is it healthy, and which layer broke.

## 1. Where production lives

| Thing                           | Location                                                                                  | Owner                                                                        |
| ------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Frontend page and static assets | `https://ctt.ahogek.com/`, `https://ctt.ahogek.com/assets/*`, `/favicon.svg`, `/theme.js` | built from this repository; the backend publish step and the edge serve them |
| API                             | `https://ctt.ahogek.com/ctt-server/api/v1/*`                                              | ctt-server (backend)                                                         |
| Edge behaviour                  | TLS, static file serving, SPA fallback, cache headers, HTML security headers              | edge/reverse proxy configuration                                             |
| Build-time API base             | `.env.production` sets `VITE_API_BASE_URL=/ctt-server`                                    | this repository's build — changing it requires a new build                   |

The frontend and the API share one origin. The production build bakes the API base into the bundle,
so the browser requests `/ctt-server/api/v1/...` directly; the edge must proxy `/ctt-server` to
ctt-server. There is no separate API host in the current deployment.

Two routing rules matter when you read a response:

- **Unknown pages return the SPA.** Any non-asset path such as `/settings/profile` returns
  `index.html` with `200 text/html`; the router takes over in the browser.
- **Unknown assets return 404.** A path under `/assets/` that is not in the release returns
  `404` with the body `asset not found`. That distinction is how you tell a stale page from a bad
  route.

Because of the SPA fallback, **a wrong API path can still return `200` with HTML**. A health check
must inspect the body or content type, not the status code alone.

## 2. Identify the live version

The served `index.html` names its entry bundle with a content hash, for example
`/assets/index-De9mOaCL.js`. That filename is the build fingerprint: it changes when the entry
chunk, its imports, or the build-time environment changes. It is not a semantic version, and the
`package.json` version is not embedded in the served HTML.

### 2.1 Read the fingerprint (no production access)

```sh
node --input-type=module -e '
const html = await (await fetch("https://ctt.ahogek.com/")).text()
const entry = html.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1]
const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]))]
if (!entry) throw new Error("no module entry in index.html")
console.log("entry  " + entry)
console.log("assets " + assets.length)
for (const asset of assets) console.log(asset)
'
```

Run this now and keep the output. The entry line and the asset list together identify the build.

### 2.2 Match it against a clean checkout

Build the commit you believe is live and compare fingerprints. Same source, same lockfile and same
production environment produce the same hashes.

```sh
git status --short          # must be empty: local edits change the hashes
pnpm install --frozen-lockfile
pnpm build-only
node --input-type=module -e '
import { readFileSync } from "node:fs"
const local = readFileSync("dist/index.html", "utf8")
const live = await (await fetch("https://ctt.ahogek.com/")).text()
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

`VITE_OPERATOR_CONTACT` is read at build time and changes strings in the bundle, so a deployment
that sets it will not match a build made without it. `VITE_API_BASE_URL` is fixed by
`.env.production` and normally matches.

### 2.3 Which commit is live (needs the release owner)

The fingerprint proves a build identity, not a commit or version. There is no public version or
commit endpoint, and the frontend publish step has not cut over yet: as of this writing, the backend
publishes the SPA. A `current` symlink exists only in the release root on the host once
`scripts/release.sh` has run; it is never exposed over HTTP, so do not look for it or for a release
log in production.

**The release procedure is in [release.md](release.md).** Until the cutover, ask the release owner
which commit is deployed, then check it mechanically:

1. Check out that commit in a clean worktree and run §2.2.
2. Compare the `<script type="module" src="...">` value in the served `index.html` with the one in
   `dist/index.html` from the local build. The full asset lists must match too.
3. If they match, the deployed build is that commit. If they do not, the deployed build is not that
   commit: hand both asset lists to the release owner.

Do not infer the commit from the asset filename, and do not edit files in the served directory to
"fix" a mismatch. Changing what is live is a release action; today only the release owner can do it.

When the first frontend cutover lands, attach its release record here (version, sha, fingerprint and
the checks from §3).

## 3. Health checks

Three checks cover the page, the API and one hashed asset. Each command is read-only and needs no
credentials.

### 3.1 Page

```sh
curl -fsS -o /dev/null -w 'page %{http_code} %{content_type}\n' https://ctt.ahogek.com/
```

Expected: `page 200 text/html`. A `5xx`, a TLS error or an HTML error page means the edge or the
static release is the first suspect.

### 3.2 Public API config

```sh
curl -fsS https://ctt.ahogek.com/ctt-server/api/v1/config/public |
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
returns HTML, the edge is not proxying `/ctt-server` and the frontend will fail on every API call
even though the page itself loads.

### 3.3 Hashed asset

```sh
entry=$(node --input-type=module -e '
const html = await (await fetch("https://ctt.ahogek.com/")).text()
const entry = html.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1]
if (!entry) throw new Error("no module entry in index.html")
process.stdout.write(entry)
')
curl -fsS -o /dev/null -w "asset %{http_code} %{content_type}\n" "https://ctt.ahogek.com$entry"
echo "entry $entry"
```

Expected: `asset 200 application/javascript` and the fingerprint from §2.1. A `404` here while the
page returns `200` means the served `index.html` and the asset directory are out of sync — a
release or edge caching problem, not a frontend bug.

### 3.4 One-shot health check

```sh
node --input-type=module -e '
const base = "https://ctt.ahogek.com"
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

### 3.5 Edge headers

The page depends on security headers delivered by HTTP, not only the `<meta>` CSP in the bundle
(see [dev-handbook.md](dev-handbook.md#8-security-headers)). Inspect what the edge actually sends:

```sh
curl -sSI https://ctt.ahogek.com/ |
  grep -iE '^(content-security-policy|x-frame-options|x-content-type-options|referrer-policy|strict-transport-security):'
```

If a required header is missing, the owner is the edge configuration, not the frontend release. The
API sends its own headers on `/ctt-server/api/*`; check those separately when an API response is
involved.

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
`VITE_API_BASE_URL`, or an edge rule rewrote the path.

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
`404` points at the edge or the build-time API base.

## 5. Who owns which step

| Step                                                                 | Owner                      | Evidence to attach                                        |
| -------------------------------------------------------------------- | -------------------------- | --------------------------------------------------------- |
| Build artifacts; backend publishes until the first frontend cutover  | ctt-web release owner      | Deployed commit, entry fingerprint, publish timestamp     |
| Serve `index.html`, `/assets/*`, SPA fallback, TLS, HTML headers     | edge/reverse proxy owner   | `curl -sSI` output, edge configuration change             |
| Decide and perform a rollback or forward fix                         | ctt-web release owner      | Before/after fingerprints, health checks, deployed commit |
| `/ctt-server/api/v1/*` responses, status codes, cookies, API headers | ctt-server (backend) owner | `x-trace-id`, UTC timestamp, request path, response body  |
| Public config values (`termsVersion`, `captchaSiteKey`)              | backend configuration      | Response from §3.2                                        |
| `VITE_*` values baked into the bundle                                | ctt-web release owner      | The build that produced the live fingerprint              |

No frontend key, DSN or token belongs in this repository. If a check needs a credential, it is not a
check this runbook performs — hand it to the owner above.

## 6. Escalation: the three most likely failures

### 6.1 The page is blank, shows an old build, or fails to load a chunk

|              |                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First checks | §3.1, §3.3; console for a chunk `404`; compare the live fingerprint with the intended build                                                                                                                     |
| Likely owner | Frontend release, then edge cache                                                                                                                                                                               |
| Action       | Reload once. If the asset is `404`, have the release owner verify or restore the served build (a rollback is a release action owned by the release owner). Do not copy files by hand into the served directory. |

### 6.2 The page loads but sign-in, data or writes fail

|              |                                                                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First checks | §3.2; Network panel for `/ctt-server/api/v1/*`; status, body `code`, `x-trace-id`                                                                                                                                                                                     |
| Likely owner | Backend API for `5xx` and unexpected `401`/`403`; frontend release if the bundle calls the wrong base                                                                                                                                                                 |
| Action       | Send the backend owner the path, UTC time, status, body code and trace id. For a browser-side `401` that clears the session, include the auth code (`AUTH_003`, `AUTH_007`, `AUTH_009` are terminal; `AUTH_002` is a normal refresh). Never include the token itself. |

### 6.3 The API path returns HTML, or the browser blocks API requests

|              |                                                                                                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First checks | `content-type` on the response; console CSP message; request prefix in the Network panel                                                                                                                                                                                                        |
| Likely owner | Edge (missing `/ctt-server` proxy or an HTML fallback catching the API) or frontend release (wrong `VITE_API_BASE_URL` baked in)                                                                                                                                                                |
| Action       | If `curl` from §3.2 returns JSON but the browser gets HTML, compare the request URL with the live bundle's base. If `curl` also gets HTML, the edge proxy is missing; hand it to the edge owner. If CSP names a blocked origin, update the edge policy and the meta CSP together, then rebuild. |

When a fix is not a release action, keep it read-only: collect the outputs above, identify the
owner, and hand over the evidence. Production changes go through the release owner, not through
manual edits on the server.
