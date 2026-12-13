# Security headers and release checks

This page is the exact header set the origin must send for a production deployment, the edge/nginx
lines that send it, and the commands that prove it. It is written for the P7.2 release lane, which
owns the origin configuration.

**The frontend cannot set any of this.** Response headers are chosen by whatever serves `dist/`; a
file in the bundle cannot add them. `index.html` carries a `Content-Security-Policy` as a
`<meta http-equiv>` tag, but that is a defence-in-depth fallback with two structural limits:

- `frame-ancestors` is ignored in a meta tag, so clickjacking protection cannot live there.
- `Strict-Transport-Security`, `X-Content-Type-Options` and `Permissions-Policy` have no meta form
  at all. (`Referrer-Policy` does have a `<meta name="referrer">` form, but the header also governs
  non-HTML responses and redirects, so the header is the authoritative one.)

The bundle also refuses to render when it finds itself framed (`src/main.ts`), but that check runs
after the page has loaded. It catches a forgotten header; it does not replace one.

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

## 2. Headers the origin must send

| Header                      | Value                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `Content-Security-Policy`   | The meta-tag policy above **plus** `frame-ancestors 'none';`                                                    |
| `X-Frame-Options`           | `DENY` — for clients that predate `frame-ancestors`                                                             |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` — HTTPS origins only                                                      |
| `X-Content-Type-Options`    | `nosniff`                                                                                                       |
| `Referrer-Policy`           | `strict-origin-when-cross-origin`                                                                               |
| `Permissions-Policy`        | `accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()` |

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

## 3. nginx

Add one `add_header` set, at one level of the config. nginx inherits `add_header` directives from the
parent level only when the current level defines none; a competing `add_header` in a nested
`location` silently drops every line below it.

```nginx
server {
    listen 443 ssl;
    server_name ctt.example.com;
    root /srv/ctt-web/dist;

    # `always` sends the headers on error responses too. Without it nginx drops them on 4xx/5xx,
    # which are exactly the responses a framing or sniffing attempt lands on.
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';" always;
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

Caddy:

```caddyfile
header {
    Content-Security-Policy "default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';"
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
  Content-Security-Policy: default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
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
ORIGIN=https://ctt.example.com

curl -sS -D - -o /dev/null "$ORIGIN/" |
  grep -iE '^(content-security-policy|strict-transport-security|x-content-type-options|x-frame-options|referrer-policy|permissions-policy):'
```

The expected output, in any order. Header-name case follows the protocol version (HTTP/2 lowercases
them), which is why every command greps case-insensitively:

```text
content-security-policy: default-src 'self'; script-src 'self' https://hcaptcha.com https://*.hcaptcha.com; frame-src 'self' https://*.hcaptcha.com; connect-src 'self' https://hcaptcha.com https://*.hcaptcha.com; img-src 'self' data: https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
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

# `always` works: an error response still carries the headers.
curl -sS -D - -o /dev/null "$ORIGIN/does-not-exist" |
  grep -iE '^(x-content-type-options|x-frame-options):'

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

The P7.2 release lane owns items 1–5, and the three checks in item 6 run in CI on every pull request
against `master`. The frontend repository can only prove the build; the origin configuration and the
recorded `curl` output belong to the deployment.
