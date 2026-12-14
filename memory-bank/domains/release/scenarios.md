# release — scenarios

## S1. Production serves the old build after a release

1. `cat /var/www/ctt.ahogek.com/current/release.json` on the **access host** — is `current` pointing
   at the new release at all?
2. Compare with `curl -s https://ctt.ahogek.com/release.json` — if they differ, the flip happened but
   the edge is not the one you think it is (P2).
3. If `current` is right and the response is stale, check the vhost for an added `open_file_cache`:
   with it on, nginx can hold the old directory. Remove it (the default `off` is load-bearing),
   re-request; do not rebuild.

## S2. Adding or changing a security header

1. Find **every** location that serves a response: `/`, `/assets/`, the SPA fallback, error pages.
2. Repeat the full six-header set in each of them (P5, `docs/security.md` §2–§3) — adding only the
   new header drops the rest.
3. Verify per route with `curl -sI`, including a deep SPA route and a 404 page, not only `/`.
4. Record the evidence on the owning issue; a header set that is only verified on `/` is unverified.

## S3. An incident needs a rollback

1. Run `scripts/rollback.sh --previous` (or name the release) with `RELEASE_ROOT` set on the access
   host. It takes the deployment lock, flips the symlink, and runs no gate or build.
2. Do not reload nginx — the (unset) default `off` makes the flip visible on the next request (P4).
3. Verify `release.json` and one hashed entry asset `200`. Attach both to the incident.
4. Fix forward afterwards; the rolled-back directory stays in place. Both releases are real
   directories, so retention counts them: `--keep 5` keeps the five newest, never pruning the
   served one even if it falls outside that window.

## S4. A config change "works" in staging but not in production

1. Check which host you edited. The home edge only proxies `/ctt-server/*`; a static `root` there is
   dead configuration (P2). This is the trap that cost a recon round during the cutover.
2. Check the backup path before overwriting: `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775` is the
   pre-cutover vhost.
3. Re-request from outside the home network; an internal DNS or cache layer is a different variable.

## S5. One route is missing a header the others have

This is S2's failure mode, not a new bug: a `location` that declares any `add_header` lost the
inherited set. Re-add all six there, then verify that route alone before re-checking the rest.

## S6. Errors are captured but Sentry stays empty

1. Check `connect-src` on **both** surfaces — the `index.html` meta tag and the live HTTP header.
   The SDK can capture an error while the browser blocks the ingest request; the console shows nothing.
2. An origin present in one surface and missing in the other is the defect: edit the meta tag and all
   six vhost locations together (`docs/security.md` §1–§3).
3. Confirm with a synthetic production error: the event must arrive with release
   `<version>+<shortsha>`. A blocked envelope is invisible client-side, so capture alone proves nothing.
