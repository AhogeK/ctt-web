# Release and rollback

> How to publish a built commit and how to serve the previous one again.
>
> A release is **built on the build host** (`local-home-ubuntu`; clone the target commit there — it
> keeps no standing checkout) and **served from the access host** (`dogyun-hk`, VM81171), which has
> no checkout and no Node/pnpm:
> nginx there serves `/var/www/ctt.ahogek.com/current`. Publishing is build → transport → atomic
> symlink flip; the same flip is the rollback and the forward operation. The first cutover and the
> drill that followed are recorded in §3.5; later publishes in §3.6.
>
> For what is live, health checks and failure triage, use [operations.md](operations.md). This page
> does not repeat those checks; it names which ones to attach to a release record.

## 1. Hosts and paths

| Host                  | Path                                                      | Purpose                                                                    |
| --------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `local-home-ubuntu`   | a temporary clone of `origin/master` at the target commit | `scripts/release.sh`, `git`, Node and pnpm live here; no standing checkout |
| `local-home-ubuntu`   | `/srv/ctt-web/`                                           | staging root: `releases/<name>/` and a local `current`                     |
| `dogyun-hk` (VM81171) | `/var/www/ctt.ahogek.com/releases/<name>/`                | immutable release directory, written by the `tar` stream in §3.3           |
| `dogyun-hk` (VM81171) | `/var/www/ctt.ahogek.com/current`                         | the symlink nginx serves; the only mutable state                           |

`<root>` is whatever `--root DIR` or `RELEASE_ROOT` selects. Without either, scripts default to the
checkout root, which is convenient for local dry runs and is gitignored. **The two real roots are
on different machines**: `/srv/ctt-web` for `release.sh`, `/var/www/ctt.ahogek.com` for nginx. Do
not set `RELEASE_ROOT=/var/www/ctt.ahogek.com` from the build host — that path is not the serving
root there, so the publish would change nothing users see.

**Reality check (measured 2026-12-14).** Two earlier assumptions in this page were wrong and are
corrected below; do not reintroduce them:

1. The staging root on the build host is **`/srv/ctt-web`**, not `/srv/ctt-web-staging`. Every
   `RELEASE_ROOT` in this page names the real one.
2. The build host has **no ctt-web checkout** and **no `ssh` route to `dogyun-hk`**. Build from a
   throwaway clone of `origin/master` (§2.2) and transport with the `tar` stream in §3.3, run from a
   workstation that reaches both hosts. `rsync` between the two release hosts does not work.

The nginx vhost `/etc/nginx/conf.d/ctt-server.conf` sets
`root /var/www/ctt.ahogek.com/current;` with `open_file_cache` off, so a flip on the access host is
visible on the next request without a reload; only `/ctt-server/*` is tunneled to the Caddy edge.

`scripts/release.sh` builds in the build host's `dist/`, writes a hidden staging directory under
`releases/`, then renames it into place: a release directory never contains a partial build. Its
flip of the _staging_ `current` is one `rename(2)` of a temporary symlink (`mv -T` on GNU
coreutils). The same rename is performed on the access host in §3.4 and §4. A previous release is
left untouched, so rollback never recompiles anything. `scripts/rollback.sh` performs that rename
where a checkout and the root are on the same host; the access host has no checkout, so its flip is
the explicit `ssh` recipe below.

Concurrent release and rollback runs on a given root are refused by `<root>/.release.lock`. A failed
run removes the lock; if a process was killed, confirm nothing is publishing before deleting a
stale lock by hand.

## 2. Before a release

1. The commit is merged, reviewed and green in the gate that applies to it.
2. Clone the commit that is to be published on the build host — there is no standing checkout:

   ```sh
   ssh local-home-ubuntu
   rm -rf /tmp/ctt-web-release && git clone https://github.com/AhogeK/ctt-web.git /tmp/ctt-web-release
   cd /tmp/ctt-web-release
   git checkout --detach <commit>
   git status --short        # must print nothing
   git rev-parse HEAD        # must equal the commit you intend to publish
   ```

   The clone is disposable: remove it after the release so the next one starts from `origin/master`
   rather than from whatever the last release left behind.

3. **Load the toolchain in non-interactive shells.** Node is installed through nvm and is only on
   `PATH` in an interactive `~/.zshrc` login; `ssh host 'command'` does not source it, and
   `release.sh` dies with `node: command not found` otherwise:

   ```sh
   source "$HOME/.nvm/nvm.sh"
   node -v && pnpm -v      # both must print a version
   ```

4. **Both roots must exist before the first publish**, and the release user must be able to write
   them (on the access host, via `sudo`):

   ```sh
   ssh local-home-ubuntu 'mkdir -p /srv/ctt-web && test -w /srv/ctt-web'
   ssh dogyun-hk 'sudo install -d -m 0755 /var/www/ctt.ahogek.com/releases'
   ```

5. Transport runs **from a workstation**, not from the build host: the build host has no `ssh`
   route to `dogyun-hk`. The workstation can reach both; §3.3 pipes `tar` through it. The access
   host login is `root`, so no `sudo` is needed. The vhost there already points `root` at
   `/var/www/ctt.ahogek.com/current`.
6. **The published branch carries product code only.** Agent tooling — `memory-bank/`, `AGENTS.md`,
   `DESIGN.md`, `.plans/`, `.omp/`, `.agents/`, `skills/`, `.claude/`, `.opencode/`, `SKILL_GRAPH.md`,
   `skills-lock.json` — stays on `develop`. The master stage-delivery PR that brings this release
   must pass:

   ```sh
   node scripts/check-master-clean.mjs             # origin/master by default; exits 1 naming each path
   ```

   CI runs the same check on every pull request and push to `master`, against the checked-out tree.
   Green here means the tree you are about to build and publish contains no agent content.

7. **Release branches.** `master` is the stable release line. Do not create a long-lived
   `release/<major>.<minor>` branch for the single active line: it adds a second lineage to maintain
   and no release identity that a tag does not already give. Create a release branch only when an
   older line is maintained in parallel (hotfix/backport), and tag releases on that branch too.
   Rationale: GitHub Releases are built around an immutable Git tag that pins an exact commit, so the
   tag — not a branch — identifies a release
   ([GitHub Docs: About releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases));
   in Git Flow a release branch is a short-lived stabilisation branch merged back into the main
   lines, not a permanent parallel branch for the only active line
   ([A successful Git branching model](https://nvie.com/posts/a-successful-git-branching-model/)).

The release script refuses a dirty tree and refuses a `HEAD` that is not the commit-ish you pass.
Do not work around either refusal: they exist so the recorded sha is the artifact's sha.

## 3. Publish

### 3.1 Build and stage on `local-home-ubuntu`

```sh
source "$HOME/.nvm/nvm.sh"
cd /tmp/ctt-web-release                       # the clone from §2.2
RELEASE_ROOT=/srv/ctt-web scripts/release.sh --keep 5 <commit-ish>
```

The gates run in this order and stop the release on the first failure:

1. `pnpm install --frozen-lockfile`
2. `pnpm build` (type-check plus the production build)
3. `pnpm check:bundle` (the initial-JavaScript budget, run explicitly so a release never publishes a bundle over budget even though `build` chains it)

After the gates, the script prints:

```text
released <version>-<short-sha>

version: <package.json version>
sha: <12-character commit sha>
readlink current: releases/<version>-<short-sha>
entry: /assets/index-<hash>.js
root: /srv/ctt-web
```

Check the staged tree. Nothing is served yet; these checks prove the artifact itself:

- `sha` is the commit you approved, and `version` matches `package.json` at that commit.
- `readlink current` names the release the script just printed, and the directory contains
  `index.html`, `assets/`, `theme.js`, `favicon.svg`, `favicon.ico` and `release.json`.
- `release.json` repeats the same version, commit and `entry`.
- The assets `index.html` references exist and hash. Keep the output as evidence:

  ```sh
  root=/srv/ctt-web
  release="$root/$(readlink "$root/current")"
  cat "$release/release.json"
  sha256sum "$release/index.html"    # compare with indexSha256 in release.json
  grep -oE '/assets/[^"]+' "$release/index.html" | sort -u | while read -r asset; do
    sha256sum "$release$asset"
  done
  ```

  This is pure shell: it also works on the access host, which has no `node`.

- The previous release directory still exists.

### 3.2 Verify the candidate before it is live

Take the name from the staging symlink, then serve the staged tree locally:

```sh
release=$(readlink /srv/ctt-web/current | sed 's#^releases/##')
cd "/srv/ctt-web/releases/$release"
python3 -m http.server 8080 --bind 127.0.0.1   # leave this running
```

In a second shell, point the checks at it with `BASE`:

```sh
export BASE=http://127.0.0.1:8080
curl -fsS -o /dev/null -w 'page %{http_code} %{content_type}\n' "$BASE/"
curl -fsS "$BASE/release.json"   # same name, commit and entry as the summary
entry=$(curl -fsS "$BASE/release.json" | sed -n 's/.*"entry": "\([^"]*\)".*/\1/p')
curl -fsS -o /dev/null -w 'asset %{http_code} %{content_type}\n' "$BASE$entry"
```

`http.server` serves files only: it has no SPA fallback and no `/ctt-server`, so deep routes and
the API check stay post-flip. To exercise the fallback too, add a **loopback-only** nginx vhost on
the build host, reusing the certificate lines from `/etc/nginx/conf.d/ctt-server.conf`:

```nginx
server {
    listen 127.0.0.1:8443 ssl;
    server_name ctt.ahogek.com;
    ssl_certificate     /path/from/the/live/vhost/fullchain.pem;
    ssl_certificate_key /path/from/the/live/vhost/privkey.pem;
    root /srv/ctt-web/releases/<name>;
    location / { try_files $uri $uri/ /index.html; }
}
```

Never bind a candidate to `80` or `443`. Check it with SNI and a loopback override, then remove
the vhost:

```sh
export BASE=https://ctt.ahogek.com:8443
curl --resolve ctt.ahogek.com:8443:127.0.0.1 -fsS -o /dev/null \
  -w 'spa %{http_code} %{content_type}\n' "$BASE/settings/profile"
```

### 3.3 Transport to the access host

The access host has no checkout and no toolchain; copy the immutable directory, not the checkout.
The build host cannot reach the access host, so run this **from the workstation** — it plays one
`tar` stream between two `ssh` connections. The target directory must not exist yet:

```sh
release=$(ssh local-home-ubuntu 'readlink /srv/ctt-web/current | sed "s#^releases/##"')
ssh local-home-ubuntu "tar -C /srv/ctt-web/releases -cf - '$release'" \
  | ssh dogyun-hk "tar -C /var/www/ctt.ahogek.com/releases -xf -"
ssh dogyun-hk "sha256sum /var/www/ctt.ahogek.com/releases/$release/index.html"
ssh dogyun-hk "find /var/www/ctt.ahogek.com/releases/$release -type f | wc -l"
```

The hash must equal `indexSha256` in `release.json`, and the file count on both hosts must agree
(`0.79.1` transported 145). A partial directory means the stream was cut: delete it and repeat, do
not flip. Do not touch `current` yet: a transported release is inert until the flip.

### 3.4 Flip on the access host

This is the exact production operation — one `rename(2)`, no nginx reload (`open_file_cache` is
off), no rebuild. Replace the example name with the one you transported:

```sh
ssh dogyun-hk 'set -eu
root=/var/www/ctt.ahogek.com
name=0.79.1-27bab0f216ea
test -f "$root/releases/$name/index.html"
ln -s "releases/$name" "$root/.current.$$"
mv -T "$root/.current.$$" "$root/current"
readlink "$root/current"'
```

Expected: `releases/0.79.1-27bab0f216ea` (or the name you chose). `scripts/rollback.sh` performs
the same rename where a checkout and the root are colocated; there is no checkout on `dogyun-hk`,
which is why the flip is written out here.

**Production checks.** nginx serves the new `current` immediately, so these describe the release
just published. Point the [operations.md](operations.md) §3 checks at production with `BASE`:

```sh
export BASE=https://ctt.ahogek.com
```

- `curl` checks from §3: page `200 text/html`, one hashed asset `200 application/javascript`,
  public config `200` with a JSON body.
- `$BASE/release.json` returns the `version`, `commit` and `entry` just printed.
- In a browser, load `/`, then a deep route such as `/settings/profile` and the sign-in page.
  Console and Network must show no chunk `404` and no fatal error.
- A browser that has installed the service worker keeps the release that worker precached — in every
  tab, a newly opened one included — until its "A new version is ready" prompt is accepted. Only a new
  `sw.js` reaches it. That is the design, not a caching fault; the consequences for rollback are in
  [operations.md](operations.md) §2.4.
- The entry production serves equals the `entry` just printed, and `release.json`'s `indexSha256`
  equals the hash from the artifact snippet above.

### 3.5 First cutover — 2026-12-13

The frontend took ownership of the served files on this run. The backend stayed where it was;
only the `/ctt-server/*` tunnel reaches the Caddy edge in front of it.

- **Published** `0.78.3-725cb9696062` (commit `725cb969606219e9d2fdecd7ff74ef20b612d038`) at
  `15:25:13Z`; `current` → `releases/0.78.3-725cb9696062`.
- **Served by** nginx on the access host `dogyun-hk` (VM81171),
  `/var/www/ctt.ahogek.com/current`. The vhost `/etc/nginx/conf.d/ctt-server.conf` was repointed
  from the backend's directory to the symlink; the previous file is kept as
  `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775` (`15:29:35Z`).
- **Drill**: two directories were involved — the published
  `releases/0.78.3-725cb9696062` and a hand-made `releases/0.78.3-725cb9696062-drill`
  (`"drill": true` in its `release.json`, not produced by `release.sh`). Four symlink flips between
  `15:52Z` and `15:53Z` moved `current` between them, each verified by `/release.json` and a `200`
  on the entry asset. **The `…-drill` directory was deleted from production afterwards**, leaving
  only the published release; do not expect it to be a rollback target.
- **Verification output** after the cutover:

  ```text
  $ curl -fsS -o /dev/null -w '%{http_code}\n' https://ctt.ahogek.com/release.json
  200
  $ curl -fsS https://ctt.ahogek.com/release.json
  {
    "version": "0.78.3",
    "commit": "725cb969606219e9d2fdecd7ff74ef20b612d038",
    ...
    "release": "0.78.3-725cb9696062",
    "createdAt": "2026-12-13T15:25:13.102Z",
    "entry": "/assets/index-BZ7bwVon.js",
    "indexSha256": "be187d5f79ea04b776853b988a322f07c61f9a9a35a73616b0e9ccd03ac9fe35"
  }
  $ readlink /var/www/ctt.ahogek.com/current
  releases/0.78.3-725cb9696062
  $ curl -fsS -o /dev/null -w '%{http_code} %{content_type}\n' \
      https://ctt.ahogek.com/assets/index-BZ7bwVon.js
  200 application/javascript
  ```

### 3.6 Publishes after the cutover

Twelve releases followed, all built from `origin/master` and transported with §3.3:

| Release               | `createdAt` (UTC)      | Carried                                                                                                                    |
| --------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `0.79.0-b44a0cba1bdd` | `2026-12-13T17:35:35Z` | opt-in error reporting; landing-page capability count corrected to 34; `rollback.sh` usage matches its parser              |
| `0.79.1-27bab0f216ea` | `2026-12-14T16:26:45Z` | hCaptcha follows the interface language; full product name in the auth views; Renovate config; dependency security updates |
| `0.79.2-0e33e4e042bf` | `2026-12-14` (UTC)     | version bump only                                                                                                          |
| `0.79.3-4e2de7d00564` | `2026-12-14` (UTC)     | Sentry ingest origin added to `connect-src` in the meta tag and vhost; version bump                                        |
| `0.80.0-f8c72b5f9eb8` | `2026-12-14T19:49:42Z` | PWA (prompt-updated service worker caching only the build); Sentry localhost guard (#60); daily quota 429 copy (#61); Lighthouse gate stabilization (#65); dependency updates (#62/#63/#66/#67/#68); master sync (#69) |
| `0.80.0-c2e1c7a7308b` | `2026-12-15T15:31:02Z` | Dependency refresh (#75; vue-router held at 5.4.0 for #77); docs sync (#73); master sync (#78). Version unchanged at 0.80.0 per AGENTS.md §4.7 because the release is dependency-only |
| `0.80.0-51fa4cfeece9` | `2026-12-16T10:47:05Z` | Dependency upgrades only (#72 `@lucide/vue` 1.92.0, #85 `tw-animate-css` 1.5.0); master sync (#104). Version unchanged at 0.80.0 per AGENTS.md §4.7 because the release is dependency-only |
| `0.80.1-881ab6ce9afa` | `2026-12-16T11:20:38Z` | Version bump to 0.80.1; a11y form labels (#109); script guard and Sonar hardening (#107); repo hygiene (#108); release docs (#106); master sync (#110) |
| `0.80.1-4cc1008d71f8` | `2026-12-16T12:28:25Z` | Stage-delivery PR #117: dependency upgrades (`@lucide/vue` 1.93.0, vite-plus 1.11.0), Renovate release-age safeguards and the PR hygiene guard. Version unchanged at 0.80.1 |
| `0.80.3-1bc191a2a982` | `2026-12-16T15:19:00Z` | Stage-delivery PR #132 (`1bc191a`): product changes through 0.80.3 — SonarCloud on master only, resend-verification hCaptcha token, API-key 2FA code, dashboard reduced motion and tooltip escaping, accessible password toggles; docs refresh; version 0.80.3 |
| `0.80.4-6c9f1ccab679` | `2026-12-16T20:12:16Z` | Stage-delivery PRs #134 and #137 (`6c9f1cc`): external SonarCloud integration removed from the delivery pipeline; API-key RawKeyDialog icon rendering and spacing fix with component tests; release runbook updates; version 0.80.4 |
| `0.80.5-1de137848f84` | `2026-12-16T20:48:59Z` | Stage-delivery PR #140 (`1de1378`) delivering develop PR #139: DashboardFilters custom-range labels render with the shared `Label` component, with component tests; version 0.80.5 |

> **Historical naming note:** rows through `0.80.1-881ab6ce9afa` predate the stage-delivery PR
> rule, so their "master sync" and "docs sync" entries record the names those PRs actually used at
> the time. Current master PRs are stage-delivery PRs titled with the stage deliverable, never
> "sync"; the `0.80.1-4cc1008d71f8` row is the first published from such a PR.

`0.79.1` was the first release published through the clone-and-`tar` route in §2.2/§3.3: 145 files
on both hosts, served entry `/assets/index-BUEKeF2U.js`, `indexSha256` `52b7b0…`, flipped with no
nginx reload. `0.79.2` was a version-only publish; `0.79.3` was the rollback predecessor of
`0.80.0-f8c72b5f9eb8`, and `0.80.0-f8c72b5f9eb8` is the rollback predecessor of
`0.80.0-c2e1c7a7308b`; `0.80.0-c2e1c7a7308b` is the rollback predecessor of
`0.80.0-51fa4cfeece9`; `0.80.0-51fa4cfeece9` is the rollback predecessor of
`0.80.1-881ab6ce9afa`; `0.80.1-881ab6ce9afa` is the rollback predecessor of
`0.80.1-4cc1008d71f8`; `0.80.1-4cc1008d71f8` is the rollback predecessor of
`0.80.3-1bc191a2a982`; `0.80.3-1bc191a2a982` is the rollback predecessor of
`0.80.4-6c9f1ccab679`; `0.80.4-6c9f1ccab679` is the rollback predecessor of
`0.80.5-1de137848f84`. The seventh release serves entry `/assets/index-BPBPxx6E.js` with
`indexSha256` `33af9562…bb96d`; the eighth serves entry `/assets/index-B0lu7E9I.js` with
`indexSha256` `77c10ac1…1a7ba8`; the ninth serves entry `/assets/index-6lFLg-xR.js` with
`indexSha256` `de7d297b…accfdf`; the tenth serves entry `/assets/index-BoqE8YfM.js` with
`indexSha256` `00a93138…7acec9`; the eleventh serves entry `/assets/index-sCrT7EV5.js` with
`indexSha256` `5fd59875…7526a9`; the twelfth serves entry `/assets/index-9efPTTK6.js` with
`indexSha256` `4edeb518…57a478`; the thirteenth serves entry `/assets/index-DEQoIrak.js` with
`indexSha256` `c14e821d…61a6ea`. All thirteen releases remain on disk as rollback targets.

### 3.7 Tag and GitHub Release

After the production checks in §3.4 pass, tag the **deployed build** — not whatever `master` points
at later. A later CI or docs-only master commit is not the artifact users are served. Do not create
a release branch for this (see §2 item 7).

1. Take the commit from the deployed `/release.json` (it must equal the build summary's `sha`):

   ```sh
   export BASE=https://ctt.ahogek.com
   version=$(curl -fsS "$BASE/release.json" | sed -n 's/.*"version": "\([^"]*\)".*/\1/p')
   sha=$(curl -fsS "$BASE/release.json" | sed -n 's/.*"commit": "\([^"]*\)".*/\1/p')
   git fetch origin --tags
   git rev-parse "$sha^{commit}"                 # must be the master commit you published
   git ls-remote --tags origin "v$version"       # must print nothing before tagging
   ```

2. Create an annotated tag on that exact commit and push it:

   ```sh
   git tag -a "v$version" "$sha" -m "Release $version"
   git push origin "v$version"
   ```

3. Create the GitHub Release titled `v<version>` with release notes (what changed, the deployed sha
   and the verification result):

   ```sh
   gh release create "v$version" --verify-tag --title "v$version" \
     --notes "<release notes: contents, deployed sha, verification result>"
   ```

**Tags are immutable.** Never move, delete or reuse a published tag or GitHub Release. If a tag
points at the wrong commit, leave it and publish the fix under a new version with its own tag. The
annotated tag, the GitHub Release and `/release.json`'s `commit` must all name the same deployed
commit; record the tag in §6 evidence.

## 4. Roll back (or go forward)

**A release rollback is the symlink flip** — no gate, no install, no build, and no nginx reload
because `open_file_cache` is off. Run the §3.4 flip on `dogyun-hk` with the name of an older release
that is still in `releases/`:

```sh
ssh dogyun-hk 'set -eu
root=/var/www/ctt.ahogek.com
name=0.79.0-b44a0cba1bdd
test -f "$root/releases/$name/index.html"
ln -s "releases/$name" "$root/.current.$$"
mv -T "$root/.current.$$" "$root/current"
readlink "$root/current"'
```

If a checkout and the root are colocated, `scripts/rollback.sh` performs the same rename:

```sh
RELEASE_ROOT=/srv/ctt-web scripts/rollback.sh --previous   # newest other release
RELEASE_ROOT=/srv/ctt-web scripts/rollback.sh 0.79.0-b44a0cba1bdd
```

That form needs a checkout and root on the same host (the staging root here, or a future edge
checkout). Its arguments are `--root DIR`, `--previous`, or a release name; `--repo` belongs to
`release.sh`, not `rollback.sh`. Select the root with `--root`/`RELEASE_ROOT`. A missing or
incomplete release name exits non-zero and leaves `current` unchanged.

List the reachable releases on the access host before choosing:

```sh
ssh dogyun-hk 'ls -1dt /var/www/ctt.ahogek.com/releases/*/'
```

**A rollback to a release without a service worker does not reach browsers that installed one.** The
worker is still running from the newer release; it asks for `/sw.js`, gets the SPA fallback
(`index.html` as `200 text/html`) because the older release has no such file, and refuses it on the
MIME type — so it keeps serving the newer release from its precache. Curl checks all pass while
affected browsers still show the release you rolled back from. Choose the recovery deliberately:
publish forward, publish a kill-switch build, or clear site data per browser. The ladder is in
[operations.md](operations.md) §2.4.

The kill-switch publish has two traps that only show up on this path. The variable must prefix the
release script, because `release.sh` runs its own `pnpm build` gate — prefixing `pnpm build-only`
alone never reaches the published worker:

```sh
VITE_PWA_SELF_DESTROY=1 RELEASE_ROOT=/srv/ctt-web scripts/release.sh --keep 5 <a-commit-current-does-not-serve>
```

The commit must also be one `current` does not already serve, and the checkout must be clean at it as
always (the script refuses both): the directory is named `<version>-<sha>` and immutable, so
re-publishing the served commit exits with `release ... already exists`. Before §3.4 flips production,
confirm the staged `sw.js` is the self-destroying stub (about 608 bytes, containing
`registration.unregister()`); a multi-kilobyte worker with `precacheAndRoute` means the flag did not
apply.

Verify the flip:

- `readlink current` names the release you chose, and its directory still has `index.html`.
- `release.json` and the `index.html` hash are those of the chosen release (the §3.1 snippet works
  unchanged after a rollback).
- The release you came from still exists; rollback never deletes a release.

**Production checks:** with `BASE=https://ctt.ahogek.com`, the page, a hashed asset and the public
config respond as in [operations.md](operations.md) §3; `/release.json` names the release you chose;
the browser shows that `entry` with no chunk `404`.

**Going forward is the same flip with a newer release** (`rollback.sh <newer-release>` where a
checkout is available, or the `ssh` recipe above): no rebuild, just another atomic rename of
`current`.

### 4.1 Config revert is a different incident

Only revert the vhost when **nginx itself** is broken (config test fails, wrong `root`, headers
missing). Use the post-cutover known-good copy; restore config, test, then reload:

```sh
sudo cp -a "$(ls -1t /etc/nginx/conf.d/ctt-server.conf.good-* | head -1)" \
  /etc/nginx/conf.d/ctt-server.conf
sudo nginx -t && sudo systemctl reload nginx
```

Do **not** use `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775` for a release incident: it is the
pre-cutover file and predates the five security headers added to the document path, so restoring it
silently drops them. A release rollback never touches nginx config.

## 5. Retention

`--keep N` on `release.sh` keeps the N newest releases **in that root**, default `3`. The release
`current` points at is never deleted, even if an old timestamp would place it outside the window.

Reach-back is exactly that window. With the default `3`, a third publish prunes the first release;
`rollback.sh <that-old-name>` — or the §3.4 flip with that name — then exits `1` and leaves
`current` unchanged because the directory is gone. §3.1 uses `--keep 5` for a longer incident
window; `--keep 1` keeps no superseded release at all. Raising `--keep` only costs disk.

The access host has no automatic pruning: the `tar` stream only adds `releases/<name>/`. Reach-back
there is whatever has been transported. After the cutover drill's cleanup only
`0.78.3-725cb9696062` remained; the `0.79.0-b44a0cba1bdd` publish added the first real second
release, `0.79.1-27bab0f216ea` the third, `0.79.2-0e33e4e042bf` the fourth, `0.79.3-4e2de7d00564`
the fifth, `0.80.0-f8c72b5f9eb8` the sixth, `0.80.0-c2e1c7a7308b` the seventh,
`0.80.0-51fa4cfeece9` the eighth, `0.80.1-881ab6ce9afa` the ninth, `0.80.1-4cc1008d71f8` the
tenth, `0.80.3-1bc191a2a982` the eleventh, `0.80.4-6c9f1ccab679` the twelfth, and
`0.80.5-1de137848f84` the thirteenth — all thirteen are on disk, so §4's rollback has twelve targets
and `0.80.4-6c9f1ccab679` is the last known good predecessor of `0.80.5-1de137848f84`.
The build-host staging root `/srv/ctt-web` retains the five newest
(`0.80.5-1de137848f84`, `0.80.4-6c9f1ccab679`, `0.80.3-1bc191a2a982`, `0.80.1-4cc1008d71f8`,
`0.80.1-881ab6ce9afa`) after `--keep 5`; the access host keeps every transported directory.
Never delete the release `readlink current` names or its last known good predecessor; disk is
cheaper than an incident.

## 6. Evidence to attach

Write these into the release record (issue, changelog or handoff) for both publish and rollback:

| Field                             | Collectible             | How to capture it                                                                   |
| --------------------------------- | ----------------------- | ----------------------------------------------------------------------------------- |
| version and sha                   | staging or serving root | the summary above, or `cat <root>/releases/<release>/release.json`                  |
| entry fingerprint                 | staging or serving root | `entry:` in the summary, or `cat <root>/releases/<release>/release.json`            |
| artifact summary                  | staging or serving root | the `index.html` and referenced-asset hashes from the §3.1 snippet                  |
| served path                       | production              | `readlink /var/www/ctt.ahogek.com/current` and the served `/release.json`           |
| page, asset and API checks        | production              | the `curl` outputs from [operations.md](operations.md) §3                           |
| browser result                    | production              | the route you loaded, its console errors (none expected) and the entry it requested |
| served fingerprint equals `entry` | production              | the `entry` production returns, compared with `release.json`                        |
| release tag and GitHub Release    | GitHub                  | `git ls-remote --tags origin "v<version>"` and the Release URL; tag points at deployed `commit` |

A release record without the fingerprint and the served `current` value is not verifiable: it names
neither the build nor the directory. Attach the `release.json`, the `index.html`/asset hashes,
`readlink current` and the production `curl` output. A rollback record additionally needs the
before/after fingerprints and the reason it was taken.

## 7. Ownership

The release owner owns the build-host clone and staging root (`/srv/ctt-web`), the `tar` transport
to `dogyun-hk`, the `current` flips, and the decision to roll back or fix forward. The
edge/reverse-proxy owner owns the nginx vhost that resolves `/var/www/ctt.ahogek.com/current` and
the `/ctt-server/*` tunnel to the Caddy edge; that owner also decides when a config revert to
`ctt-server.conf.good-*` is needed. The backend owner is not involved in a frontend release; the
API path is unchanged by these scripts. See [operations.md](operations.md) §5 for the full
ownership table.
