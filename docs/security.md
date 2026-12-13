# Security headers and release checks

This page is the header set the origin must send for a production deployment, the nginx lines that
send it, and the commands that prove it. The document path is enforced and verified on the access
host. The `/ctt-server/*` API route is owned by the Caddy edge and ctt-server, and still diverges
from the document set (§2.1); it is recorded as current behaviour, not as a closed target.

**The frontend cannot set any of this.** Response headers are chosen by whatever serves `dist/`; a
file in the bundle cannot add them. `index.html` carries a `Content-Security-Policy` as a
`<meta http-equiv>` tag, but that is a defence-in-depth fallback with two structural limits:

- `frame-ancestors` is ignored in a meta tag, so clickjacking protection cannot live there.
- `Strict-Transport-Security`, `X-Content-Type-Options` and `Permissions-Policy` have no meta form
  at all. (`Referrer-Policy` does have a `<meta name="referrer">` form, but the header also governs
  non-HTML responses and redirects, so the header is the authoritative one.)

The bundle also refuses to render when it finds itself framed (`src/main.ts`), but that check runs
after the page has loaded. It catches a forgotten header; it does not replace one.

In production the policy arrives as the `content-security-policy` response header from the nginx
vhost; the `<meta http-equiv>` tag is the fallback for an origin that does not set one, and it is
not what protects the live document.

`docs/dev-handbook.md` §8 describes the same set with the reasoning behind each value. When a value
changes, change both.

## 1. What the meta tag currently sends

From `index.html` — the directives a response header must repeat:

```text
default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self';
```

`style-src 'unsafe-inline'` is required by the component library's runtime styles and is the only
inline allowance. `script-src` must never gain `'unsafe-inline'` or `'unsafe-eval'`: the access
token sits in `localStorage`, so an injected script that runs can act as the reader until the token
expires.

## 2. Headers: enforced on the document path, current on the API path

The document path is the target and is live. The API route is listed beside it so nobody reads the
left column as the API contract: those headers are set by the Caddy edge and ctt-server, not by the
nginx vhost.

| Header | Document path `/`, `/assets/*`, SPA fallback, errors — **enforced** | API route `/ctt-server/*` — **current, pending the backend's fix** |
| --- | --- | --- |
| `Content-Security-Policy` | The meta-tag policy above **plus** `frame-ancestors 'none';` and the bare `https://hcaptcha.com` origin in `frame-src` | Same policy with `frame-ancestors 'none'` and the bare `frame-src` origin, but `img-src` omits `https://hcaptcha.com` and keeps only `https://*.hcaptcha.com` |
| `X-Frame-Options` | `DENY` — for clients that predate `frame-ancestors` | `DENY` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` — HTTPS origins only | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | `no-referrer` — **diverges** |
| `Permissions-Policy` | `accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()` | absent — **diverges** |
| `X-XSS-Protection` | not sent | `1; mode=block` — legacy, undocumented, no target value |

Notes that change the value, not just its spelling:

- **HSTS** is sent only over HTTPS, and `includeSubDomains` commits every subdomain to HTTPS. If one
  is not ready, drop `includeSubDomains` rather than serve a broken record. `preload` is omitted
  until the domain is actually submitted to the preload list.
- **`Referrer-Policy`** matters because the OAuth callback carries a token in the query string for a
  moment; a permissive policy would leak the full URL to the next origin.
- **`Permissions-Policy`** disables every capability the app does not use, including inside the
  hCaptcha iframe. A feature that is never requested cannot be requested by injected code.
- **`connect-src`** is `'self'`. A deployment whose `VITE_API_BASE_URL` is an absolute URL on another
  origin must add that origin to `connect-src` **in both the meta tag and the header**, or every API
  request fails the policy.

### 2.1 The API route's open gap

Observed on `https://ctt.ahogek.com/ctt-server/api/v1/config/public` on 2026-12-13 after the
document-path cutover. Issue #33 captured the opposite state before it — five of the six headers
were missing on the document path — which is why this table now records both columns instead of one:

- `referrer-policy: no-referrer`, where the document path sends `strict-origin-when-cross-origin`.
- No `Permissions-Policy` at all.
- `x-xss-protection: 1; mode=block`, a header this page does not require.
- `img-src` lacks the bare `https://hcaptcha.com` origin the document policy allows.
- A `HEAD` request that carries an `Origin` header reads `403`, so a `HEAD`-based uptime monitor
  fails against a healthy API. Use `GET`.

The CSP itself is still strict (`script-src` has no `'unsafe-inline'` or `'unsafe-eval'`), and the
API sends HSTS, `nosniff` and `DENY`. The divergence is with the backend/Caddy owner; do not weaken
the document values to match it, and do not treat this page as the API's contract until that owner
closes the gap.

## 3. nginx

The live vhost is `/etc/nginx/conf.d/ctt-server.conf` on the access host. Its `root` points at the
`current` symlink (`/var/www/ctt.ahogek.com/current`) and `open_file_cache` is off, so a release
flip is visible on the next request. All six headers are set in the vhost with `always`, so `/`,
`/assets/*`, the SPA fallback and error pages all carry them. `/ctt-server/` is tunneled to the
Caddy edge and keeps that edge's set instead (§2.1).

For a config incident, restore the post-cutover copy `/etc/nginx/conf.d/ctt-server.conf.good-*`,
never the pre-cutover `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775`: the latter predates the
five headers added to the document path. Restoring config is not how you roll back a release — that
is the `current` symlink flip described in [release.md](release.md) §4.

Add one `add_header` set, at one level of the config. nginx inherits `add_header` directives from the
parent level only when the current level defines none; a competing `add_header` in a nested
`location` silently drops every line below it.

```nginx
server {
    listen 443 ssl;
    server_name ctt.ahogek.com;
    root /var/www/ctt.ahogek.com/current;
    open_file_cache off;

    # `always` sends the headers on error responses too. Without it nginx drops them on 4xx/5xx,
    # which are exactly the responses a framing or sniffing attempt lands on.
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://hcaptcha.com https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';" always;
    add_header X-Frame-Options "DENY" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()" always;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## 4. Other edges

The API route is served by the Caddy edge today, and its current set is the right column of §2 —
`referrer-policy: no-referrer`, no `Permissions-Policy`, an undocumented `X-XSS-Protection`. The
block below is the target for that edge if it ever serves the document; it is not what the API
sends now.

Caddy:

```caddyfile
header {
    Content-Security-Policy "default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://hcaptcha.com https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';"
    X-Frame-Options "DENY"
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "strict-origin-when-cross-origin"
    Permissions-Policy "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()"
}
```

Static hosts that read a `_headers` file (Netlify, Cloudflare Pages) use the same six lines, one
`Name: value` per line, under `/*`:

```text
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://hcaptcha.com https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()
```

A CDN in front of an origin must not strip or override them; if it does, fix the CDN rule rather
than the origin.

## 5. Verify with curl

Set the deployment's origin once, then check the response headers. `-D -` prints them, `-o
/dev/null` discards the body, and `-sS` keeps errors visible.

```bash
ORIGIN=${ORIGIN:-https://ctt.ahogek.com}

curl -sS -D - -o /dev/null "$ORIGIN/" |
  grep -iE '^(content-security-policy|strict-transport-security|x-content-type-options|x-frame-options|referrer-policy|permissions-policy):'
```

The expected output, in any order; this is also what the document path returned when captured after
the 2026-12-13 cutover. Header-name case follows the protocol version (HTTP/2 lowercases them),
which is why every command greps case-insensitively:

```text
content-security-policy: default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://hcaptcha.com https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
strict-transport-security: max-age=31536000; includeSubDomains
x-content-type-options: nosniff
x-frame-options: DENY
referrer-policy: strict-origin-when-cross-origin
permissions-policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()
```

Check the parts a single glance misses:

```bash
# The directive that cannot live in the meta tag is actually present.
curl -sS -D - -o /dev/null "$ORIGIN/" | grep -o "frame-ancestors 'none'"

# `always` works: an error response still carries the headers. `/does-not-exist` is answered by the
# SPA fallback with `200`, so it proves nothing here; an unknown asset is a real `404`.
curl -sS -D - -o /dev/null "$ORIGIN/assets/does-not-exist.js" |
  grep -iE '^(x-content-type-options|x-frame-options):'

# The API route today: different values, owned by the backend/Caddy edge.
curl -sS -D - -o /dev/null "$ORIGIN/ctt-server/api/v1/config/public" |
  grep -iE '^(content-security-policy|referrer-policy|permissions-policy|x-xss-protection):'

# A hashed asset is served with nosniff too, not just index.html.
ASSET=$(curl -sS "$ORIGIN/" | grep -oE '/assets/[^"]+\.js' | head -1)
curl -sS -D - -o /dev/null "$ORIGIN$ASSET" | grep -i '^x-content-type-options:'

# HSTS is an HTTPS-only header: check it on the https:// response, not on http://.
curl -sS -D - -o /dev/null "$ORIGIN/" | grep -i '^strict-transport-security:'
```

Fail the release if any of these exits non-zero:

```bash
headers=$(curl -sS -D - -o /dev/null "$ORIGIN/")
missing=0
for header in content-security-policy strict-transport-security x-content-type-options x-frame-options referrer-policy permissions-policy; do
  printf '%s\n' "$headers" | grep -qi "^$header:" || { echo "missing header: $header"; missing=1; }
done
[ "$missing" -eq 0 ]
```

## 6. Release-lane and CI checks

Run from the repository root. Scripts exit non-zero on a violation.

```bash
pnpm build-only                                      # produces dist/ for the bundle scan
node scripts/scan-secrets.mjs                        # tracked files plus dist/; fails if dist/ is missing
node scripts/check-privacy-parity.mjs                # notice tables versus keys the source writes

# Release lane: the full advisory table (package, GHSA, patched version). Record the release
# note from this output; a filtered run cannot supply the patched version.
pnpm audit --prod

# CI gate: only HIGH or CRITICAL fails, and a registry outage is not a failure. A moderate is
# filtered out of this output, so this command is not the source of the release record.
pnpm audit --prod --audit-level=high --ignore-registry-errors
```

### What CI checks

The `gate` job in `.github/workflows/ci.yml` runs all three, in this order, immediately after
`pnpm build-only` and before the Chromium end-to-end run. A violation stops the job there, so the
ten-minute browser suite never starts on a pull request the repository must not merge.

| Step                  | Command                                 | Fails when                                                                                              |
| --------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Dependency audit      | `pnpm audit --prod --audit-level=high --ignore-registry-errors` | a HIGH or CRITICAL advisory affects a production dependency; a registry outage deliberately does not fail it, because it names no vulnerability |
| Secret scan           | `node scripts/scan-secrets.mjs`         | a credential shape appears in a tracked file or in `dist/`, or `dist/` is absent                        |
| Privacy notice parity | `node scripts/check-privacy-parity.mjs` | a storage key the source writes is missing from a notice, a listed key has no writer, or the two notice languages disagree |

The secret scan runs after the build on purpose: it fails closed when `dist/` is missing, so a
pre-build run would scan only the tracked files. A deliberate pre-build run passes `--without-dist`,
and the summary says so.

`pnpm audit --prod` exits non-zero while any advisory is open, and prints the full table: package,
GHSA and patched version. That unfiltered run is what the release record is written from. Treat a
HIGH or CRITICAL advisory as blocking; a moderate one is recorded in the release pull request with
its patched version, and the upgrade is scheduled rather than silently accepted.

The CI gate runs a different command, and answers a different question: `--audit-level=high` fails
only on HIGH or CRITICAL, `--ignore-registry-errors` keeps a registry outage from failing the job,
and a moderate advisory is filtered out of its output. It decides whether the merge may proceed; it
is not the report a reader copies an advisory from.

The nginx vhost on the access host owns items 1–5 for the document path; the `/ctt-server` header
set belongs to the Caddy edge and ctt-server, and is pending the backend's fix (§2.1). The three
checks in item 6 run in CI on every pull request against `master`. The frontend repository can only
prove the build; the origin configuration and the recorded `curl` output belong to the deployment.
