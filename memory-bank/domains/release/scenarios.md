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

## S7. A rollback did not reach a browser

1. Is the browser served by an installed worker? DevTools → Application → Service Workers: an
   `active` worker with a controller means yes, and the flip is invisible there (P7).
2. Confirm the target release predates the worker (`test -f <release>/sw.js` on the access host). If
   it does, the ordinary update path cannot deliver it — stop flipping.
3. Publish forward, or publish a `VITE_PWA_SELF_DESTROY=1` release from a commit `current` does not
   serve, verify `sw.js` is the ~608 B stub, then transport and flip. Script and checks:
   `docs/operations.md` §2.4, §8 here.
4. The one-browser case (DevTools → Unregister → Clear site data) fixes only that person; do not
   report it as a release fix.

## S8. The manifest loads but install is unavailable

1. `curl -sI $BASE/manifest.webmanifest` — a `content-type` that is not
   `application/manifest+json` is the defect, not a stale browser.
2. The host's shared `mime.types` has no `webmanifest` mapping. Fix it inside the location with
   `default_type application/manifest+json`; do not edit the shared map.
3. Re-check the six headers on that route — it declares `add_header`, so it lost the inherited set
   (P5).

## S9. Errors are captured but Sentry stays empty

1. Check `connect-src` on **both** surfaces — the `index.html` meta tag and the live HTTP header.
   The SDK can capture an error while the browser blocks the ingest request; the console shows nothing.
2. An origin present in one surface and missing in the other is the defect: edit the meta tag and all
   six vhost locations together (`docs/security.md` §1–§3).
3. Confirm with a synthetic production error: the event must arrive with release
   `<version>+<shortsha>`. A blocked envelope is invisible client-side, so capture alone proves nothing.

## S10. Tag-triggered Jenkins deploy times out in checkout or helper image build

1. Check the host MTU: `ip link show enp3s0` (1400) versus `docker network inspect bridge` (1500).
2. Re-apply the Jenkins container `eth0` MTU 1400 (transient across restarts) and confirm
   `Jenkinsfile` passes `--network host` to `docker build` and `docker run`.
3. If the publish job fails with `/var/run/docker.sock: permission denied`, the container was
   rebuilt without `--group-add <host docker gid>` (uid 1000). Startup script is hardened now
   (2026-12-20); until the container is next rebuilt, apply temporary `setfacl -m g:1000:rw
   /var/run/docker.sock` and manual MTU 1400.
4. Do not move or delete the failed tag; fix forward under a new version and tag.

## S11. Tag deploy fails with `Permission denied (publickey)` after an egress IP change

1. Check the Jenkins console for `Permission denied (publickey)` from `publish-access.sh`; production
   still serves the previous release and no GitHub Release was created.
2. Read the rejected source address from the sshd log on `dogyun-hk` — it is authoritative. An
   IP-echo service is only a cross-check (egress is destination-dependent).
3. Back up `authorized_keys`, change only `from=` on the single `ctt-web-deploy` line (key and
   `restrict` unchanged), verify non-interactively, then re-run the same workflow/tag. Full procedure:
   `docs/release.md` §3.8.
4. Since 2026-12-22 `from=` uses `183.152.0.0/16,115.209.0.0/16` (both observed ISP pools); a move
   to a third pool still rejects the key, so widen rather than re-pin a single IP.
