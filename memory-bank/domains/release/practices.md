# release — practices

## 1. Topology — who serves what

| Host | Role | Serves |
| --- | --- | --- |
| `dogyun-hk` (VM81171) | access host — nginx | the SPA release tree + `/ctt-server/*` |
| `local-home-ubuntu` | home edge — Caddy | `/ctt-server/*` only, reverse-proxied |

The frontend publishes; the backend no longer writes the SPA tree. The release tree lives **outside**
the checkout: `RELEASE_ROOT=/var/www/ctt.ahogek.com` on the access host.

## 2. nginx vhost

- File — `/etc/nginx/conf.d/ctt-server.conf`; `root` points at `/var/www/ctt.ahogek.com/current`.
- `open_file_cache` is unset in the vhost, so nginx's default `off` applies. With `on`, nginx can keep
  a cached open handle to the old release directory after the symlink moves; the default is what makes
  rollback a flip (P4) — do not add the directive.
- Six security headers across **six locations**: `/`, `/assets/`, the SPA fallback and the error
  pages. Read §3 before touching one.
- Pre-cutover backup — `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775`.

## 3. `add_header` inheritance — the trap

Values and the inheritance rule are `docs/security.md` §2–§3; do not restate them here. What this
domain owns is where production applies them:

- Six locations serve a response — `/`, `/assets/`, the SPA fallback, the error pages — and each
  repeats the full set. A `location` that declares any `add_header` starts from an empty set, so the
  other five silently disappear on that route.
- Verify per route, not only `/`: document, `/assets/`, a deep SPA fallback, an error page.
- A header that shows on `/` and not on `/assets/` is this defect, not a browser cache.

## 4. Publishing a release

```bash
RELEASE_ROOT=/var/www/ctt.ahogek.com scripts/release.sh <commit-ish>
```

Gates (`install`, `build`, `check:bundle`), staging and the atomic rename are `docs/release.md`
§2–§3; do not re-derive them here. Verify the artifact before declaring it published:

```bash
cat /var/www/ctt.ahogek.com/current/release.json
entry=$(curl -s https://ctt.ahogek.com/release.json | jq -r .entry)
curl -sI "https://ctt.ahogek.com$entry"     # 200; the entry release.json names
```

## 5. Rollback

One symlink flip — no build, no gate, no `nginx -s reload` (P4):

```bash
RELEASE_ROOT=/var/www/ctt.ahogek.com scripts/rollback.sh --previous
```

Confirm `release.json` and the entry `200` afterwards. The P7.7 drill flipped `current` four times
this way inside two minutes.

## 6. Traps paid for

- **Copying the vhost to the home edge** — Caddy there only proxies `/ctt-server/*`; a static `root`
  is dead configuration that never serves the SPA. The cutover looked broken for one recon round
  because the config was read on the wrong host (P2).
- **Editing one location** — the six headers live in six locations (§3); the missing route reports it.
- **Chasing a lone `TLS unexpected eof`** — one handshake failed at 15:54Z during the drill and the
  immediate retries were clean. A single handshake error on a busy cutover is noise until it repeats.
