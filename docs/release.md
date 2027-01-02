# Release and rollback

> How to publish a built commit and how to serve the previous one again.
>
> A release is **built on the build host** (`local-home-ubuntu`; a throwaway clone is made there — it
> keeps no standing checkout) and **served from the access host** (`dogyun-hk`, VM81171), which has
> no checkout and no Node/pnpm:
> nginx there serves `/var/www/ctt.ahogek.com/current`. Publishing is build → transport → atomic
> symlink flip; the same flip is the rollback and the forward operation. The release order is
> **tag on the exact master commit → automatic deploy through Jenkins → production verification →
> GitHub Release** (§3.1). The manual staging, transport and flip commands remain as the emergency
> procedure in §3.2–§3.4. The first cutover and the drill that followed are recorded in §3.5; later
> publishes in §3.6.
>
> For what is live, health checks and failure triage, use [operations.md](operations.md). This page
> does not repeat those checks; it names which ones to attach to a release record.

## 1. Hosts and paths

| Host                  | Path                                                      | Purpose                                                                                                                                                               |
| --------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `local-home-ubuntu`   | a temporary clone of `origin/master` at the target commit | `scripts/release.sh`, `git`, Node and pnpm live here; no standing checkout                                                                                            |
| `local-home-ubuntu`   | `/srv/ctt-web/`                                           | staging root: `releases/<name>/` and a local `current`; mounted into the helper                                                                                       |
| `local-home-ubuntu`   | `/home/ahogek/.ssh/ctt-web-deploy/`                       | dedicated deploy key (`id_ed25519`) and `known_hosts` for `206.237.13.41`; mounted read-only at `/run/deploy` in the helper, authenticates `ctt-deploy@206.237.13.41` |
| `dogyun-hk` (VM81171) | `/var/www/ctt.ahogek.com/releases/<name>/`                | immutable release directory, written by `scripts/publish-access.sh` or the manual `tar` stream                                                                        |
| `dogyun-hk` (VM81171) | `/var/www/ctt.ahogek.com/current`                         | the symlink nginx serves; the only mutable state                                                                                                                      |

`<root>` is whatever `--root DIR` or `RELEASE_ROOT` selects. Without either, scripts default to the
checkout root, which is convenient for local dry runs and is gitignored. **The two real roots are
on different machines**: `/srv/ctt-web` for `release.sh`, `/var/www/ctt.ahogek.com` for nginx. Do
not set `RELEASE_ROOT=/var/www/ctt.ahogek.com` from the build host — that path is not the serving
root there, so the publish would change nothing users see.

**Reality check (measured 2026-12-14).** Two earlier assumptions in this page were wrong and are
corrected below; do not reintroduce them:

1. The staging root on the build host is **`/srv/ctt-web`**, not `/srv/ctt-web-staging`. Every
   `RELEASE_ROOT` in this page names the real one.
2. The build host has **no standing ctt-web checkout**. Automated releases clone the pushed tag into a
   temporary directory inside the helper container (§3.1) and remove it on exit; manual emergency
   releases build from a throwaway clone (§3.2). The helper does not rely on a `dogyun-hk` SSH alias
   or Host block: it connects explicitly to `ctt-deploy@206.237.13.41` using the dedicated key and
   `known_hosts` directory mounted read-only at `/run/deploy` (`-v
   /home/ahogek/.ssh/ctt-web-deploy:/run/deploy:ro`). Until that directory exists and the key is
   authorized for `ctt-deploy` on the access host, the automated transport cannot reach it; a manual
   emergency transport (§3.3) can run from a workstation that reaches both hosts. `rsync` between
   the two release hosts does not work.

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

1. The commit is merged, reviewed and green in the gate that applies to it. It must be the exact
   `master` commit delivered by a stage-delivery PR whose `package.json` version matches the tag
   `v<version>` that will be pushed.
2. **Create the annotated tag only after the version bump is merged to `master`.** The tag is pushed
   before the deploy and pins the exact commit:

   ```sh
   git fetch origin master --tags
   git rev-parse <commit>^{commit}                 # must be the master commit being released
   git ls-remote --tags origin "v<version>"        # must print nothing before tagging
   git tag -a "v<version>" <commit> -m "Release <version>"
   git push origin "v<version>"
   ```

   The push triggers `.github/workflows/publish.yml`, which calls Jenkins; see §3.1. The workflow
   must already be on `master` before the tag push; a tag pushed before the workflow is merged does
   not trigger it. Tags are immutable: never move, delete or reuse a published tag.

3. **Toolchain in the helper image.** Automated releases run inside the one-shot helper built from
   `deploy/jenkins/Dockerfile`: `node:26-bookworm` (matching CI) with `pnpm@12.31.0`, `git`,
   `openssh-client`, `curl`, `jq` and `tar`. Manual emergency shells on the build host still load
   Node from nvm because `ssh host 'command'` does not source `~/.zshrc`:

   ```sh
   source "$HOME/.nvm/nvm.sh"
   node -v && pnpm -v      # both must print a version
   ```

   **Jenkins host network requirement.** The Jenkins host NIC has MTU 1400 while Docker's default
   bridge is 1500, which stalls large TLS/apt/git packets (`apt-get update` in the helper image build
   and `git clone` in the helper container both time out). `Jenkinsfile` therefore passes
   `--network host` to both `docker build` and `docker run` so both use the host network stack
   (MTU 1400). If the host NIC changes, verify that Docker's default bridge MTU still matches (or
   keep host networking and confirm the host interface MTU is appropriate) before relying on the
   pipeline; `scripts/release-tooling-tests.mjs` guards both commands.

   **Jenkins container MTU (transient).** The Jenkins controller/agent container
   (`jenkins-blueocean`) also runs the checkout stage over the Docker bridge, so its own `eth0`
   must have MTU 1400 as well. The setting is runtime-only and reverts when the container restarts;
   re-apply it after every restart until the host-level MTU mismatch is fixed permanently:

   ```sh
   sudo nsenter -t $(docker inspect -f '{{.State.Pid}}' jenkins-blueocean) -n ip link set dev eth0 mtu 1400
   ```

   `--network host` in `Jenkinsfile` covers only the helper image build and helper container; it
   does not change the Jenkins container's own `eth0`. A permanent host-level fix (aligning the
   Docker bridge MTU with the `enp3s0` NIC MTU 1400) is still pending. A container recreated by
   `docker_start.sh` also lost `--group-add <host docker gid>`, so uid 1000 got `permission denied`
   on `/var/run/docker.sock` during the 0.80.11 publish. **Done (2026-12-20):** the host startup
   script `/home/ahogek/jenkins/docker_start.sh` (backup `.bak-20261220-070909`) now adds dynamic
   `--group-add $(stat -c %g /var/run/docker.sock)` (gid 999) and an idempotent MTU-1400 helper
   (`docker run --rm --network container:jenkins-blueocean --cap-add NET_ADMIN alpine ip link set
   dev eth0 mtu 1400`); `bash -n` and `zsh -n` pass, with no `daemon.json` change and no container
   restart. The running container keeps its old parameters until the next rebuild, so the
   `setfacl` ACL and `nsenter` MTU 1400 remain manually applied for now.

4. **Both roots and the dedicated deploy key must exist before the first automated publish.** The
   staging root must be writable by uid 1000 (the helper user), the access releases root must exist
   on the access host, and the dedicated key directory must hold the private key and a `known_hosts`
   entry for `206.237.13.41`, with the matching public key in `ctt-deploy`'s `authorized_keys`.
   That line is restricted to the build host's egress address or CIDR range (`restrict,from="<build
   host egress CIDR>" ssh-ed25519 ... ctt-web-deploy`); if the egress address moves outside the
   range, the key is rejected until `from=` is updated (§3.8):

   ```sh
   ssh local-home-ubuntu 'install -d -m 0755 /srv/ctt-web && test -w /srv/ctt-web'
   ssh local-home-ubuntu 'install -d -m 0700 /home/ahogek/.ssh/ctt-web-deploy'
   # put id_ed25519 (0600) and known_hosts (0644) in that directory; mount is read-only in the helper
   ssh dogyun-hk 'install -d -m 0755 /var/www/ctt.ahogek.com/releases'
   ```

   The helper mounts `/srv/ctt-web` read-write, `/home/ahogek/.ssh/ctt-web-deploy` read-only at
   `/run/deploy`, runs as `1000:1000`, and receives **no Docker socket**. On the access host the
   helper logs in as user `ctt-deploy` at `206.237.13.41`, never as `root`; the setup commands above
   may use the operator's existing root login. The vhost already points `root` at
   `/var/www/ctt.ahogek.com/current`.

5. **Transport routes.** The automated helper connects explicitly to `ctt-deploy@206.237.13.41`
   with the dedicated key mounted at `/run/deploy` and the `known_hosts` entry for `206.237.13.41`;
   it uses no `dogyun-hk` alias or Host block. The manual emergency transport in §3.3 can run from a
   workstation that reaches both hosts (using its own `dogyun-hk` route), or from the build host
   with the dedicated key.
6. **The published branch carries product code only.** Agent tooling and per-agent configuration
   directories stay on `develop`; `scripts/check-master-clean.mjs` owns the list of forbidden
   top-level paths. The helper runs this check on the tagged tree before building, and CI runs the
   same check on every pull request and push to `master`:

   ```sh
   node scripts/check-master-clean.mjs             # origin/master by default; exits 1 naming each path
   ```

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

The normal release path is automatic and runs in the order **tag → auto deploy → verify → GitHub
Release** (§3.1). The manual commands in §3.2–§3.4 are the emergency procedure, used when the
automation is unavailable; they publish the same immutable staging directory and flip the same
symlink.

### 3.1 Tag → auto deploy → verify → GitHub Release

1. **Merge the stage-delivery PR and push the tag.** The master commit must already carry the
   matching `package.json` version, and `.github/workflows/publish.yml` must already be on `master`
   (a workflow that only exists on the tag or an unmerged branch is not the trigger configuration).
   Create the annotated tag `v<version>` on that exact master commit and push it (§2.2). The tag push
   triggers `.github/workflows/publish.yml`. The tag is immutable; if the deploy fails, fix forward
   under a new version and tag rather than moving or deleting the tag.

2. **GitHub Actions calls Jenkins from a GitHub-hosted runner.** ctt-web is a public repository, so
   self-hosted GitHub Actions runners are forbidden. `publish.yml` runs on `ubuntu-latest`; the
   `deploy` and `release` jobs are gated to `github.repository == 'AhogeK/ctt-web'`, share
   concurrency group `production-deploy` with `cancel-in-progress: false` so a later tag cannot race
   verification or Release creation, and the deploy job only calls Jenkins. It requires the
   repository secrets `JENKINS_URL`, `JENKINS_USER` and `JENKINS_API_TOKEN` and fails loudly when any
   is missing. It reads the Jenkins crumb, POSTs `TAG` and `COMMIT` to
   `/job/ctt-web-prod/buildWithParameters`, and polls the queue item and build until completion
   (30-minute timeout). Authentication is passed to `curl` as a config on stdin, so the token is
   never in argv or logs. Jenkins can report its root URL as `http://` while nginx redirects to
   `https://`; the workflow upgrades queue/build URLs to `https://` when the Jenkins base is https
   or the reported host differs, follows redirects on GETs with `--location`, and fails with a clear
   message when the `Location` is not a Jenkins `/queue/item/<id>/` URL, when any queue/build URL's
   normalized host (lowercase, including port) differs from `JENKINS_URL`'s host, or when a response
   is not JSON.
   The Jenkins Location configuration itself should be `https://jenkins.ahogek.com/` so Jenkins
   emits https URLs directly. The job fails unless the Jenkins build result is `SUCCESS`.

3. **Jenkins runs the `ctt-web-prod` job defined by the root `Jenkinsfile`.** The pipeline is
   declarative with parameters `TAG` and `COMMIT`, `options { disableConcurrentBuilds() }`, and no
   triggers: only the workflow starts it. It validates `TAG` against
   `^v[0-9]+\.[0-9]+\.[0-9]+$` and `COMMIT` as 40 lowercase hex characters, checks out the tag's
   tooling, and builds the one-shot helper image from `deploy/jenkins/Dockerfile`
   (`node:26-bookworm` with `pnpm@12.31.0`, `git`, `openssh-client`, `curl`, `jq`, `tar`).

4. **The helper container validates and builds the artifact.** The helper runs once with `--rm` as
   `--user 1000:1000` with `-v /srv/ctt-web:/srv/ctt-web` and read-only
   `-v /home/ahogek/.ssh/ctt-web-deploy:/run/deploy:ro`. Its script is passed as the `bash -c`
   argument with stdin on `/dev/null` (never through stdin), so `release.sh` and its children cannot
   consume later script lines. It receives **no Docker socket** and no `--volumes-from`. Inside it:

   - clones the tag into a temporary directory and removes it on exit;
   - verifies the tag is annotated (`git cat-file -t` reports `tag`);
   - verifies the tag's commit equals `COMMIT`;
   - verifies `COMMIT` equals the `origin/master` tip (and is an ancestor of it);
   - verifies `package.json` version equals `TAG` without the leading `v`;
   - runs `node scripts/check-master-clean.mjs HEAD`;
   - if the same-name staging release directory already exists from an earlier partial run, reads
     production `/release.json`: if production serves that release it fails telling you to bump the
     version; if production is unreadable it refuses to delete anything; otherwise it removes the
     unpublished staging directory and flips staging `current` to the newest other release;
   - runs `RELEASE_ROOT=/srv/ctt-web scripts/release.sh --keep 5 "$TAG"`;
   - runs `scripts/publish-access.sh` after `release.sh` has produced the staged release.

   `release.sh` runs the build gates (`pnpm install --frozen-lockfile`, `pnpm build`,
   `pnpm check:bundle`), writes the immutable release directory and `release.json`, flips the
   **staging** `current` symlink and prunes to five releases.

5. **`scripts/publish-access.sh` transports, flips and verifies production.** The helper invokes it
   with the staged release name (read from `/srv/ctt-web/current`), expected version and commit,
   access host `ctt-deploy@206.237.13.41`, access root `/var/www/ctt.ahogek.com`, base URL
   `https://ctt.ahogek.com`, and `/run/deploy/id_ed25519` + `/run/deploy/known_hosts`. It:

   - validates `release.json` (`version`, `commit`, `release`, `indexSha256`) against the expected
     version/commit and the staged `index.html` hash;
   - confirms the remote release directory does not already exist;
   - streams `tar -C /srv/ctt-web/releases -cf - <name>` through `ssh
     ctt-deploy@206.237.13.41 tar -C /var/www/ctt.ahogek.com/releases -xf -` with `pipefail`;
   - verifies the remote file count equals staging and the remote `index.html` sha256 equals
     `indexSha256` from `release.json`;
   - atomically flips `/var/www/ctt.ahogek.com/current` with a temporary symlink and `mv -T`;
   - verifies external `https://ctt.ahogek.com/release.json` (version, commit, release id, entry,
     `indexSha256`), the entry asset returning `200`, `/` returning `200`, and the six security
     headers on `/` (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`,
     `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy`).

   **Failure auto-rollback.** On any pre-flip failure (early validation, transport, remote
   hash/count mismatch, flip failure) it removes a partially transported remote directory when
   `current` does not point at it and restores the staging `current` symlink to the previous release
   before exiting non-zero. When the flip SSH call returns non-zero ambiguously, it re-reads the
   remote `current` first: if `current` already points at the new release it continues to
   verification instead of deleting the served directory; if the re-read itself fails it leaves the
   remote directory in place. On any post-flip failure (external `/release.json`, entry, `/`,
   headers or body check) it atomically flips production back to the previous release, verifies the
   previous `/release.json`, and exits non-zero. The newly transported directory stays inert on
   disk; nothing is deleted from production. Jenkins `post.always` removes the helper container,
   image and workspace regardless of outcome.

6. **After Jenkins succeeds, GitHub Actions verifies production again and creates the GitHub
   Release.** The workflow's `release` job (needs: `deploy`, `contents: write`) fetches production
   `/release.json` and checks version, commit, release id and entry; checks the entry returns `200`;
   checks `/` returns `200`, references the entry, matches `indexSha256`, and carries all six
   security headers. Only then does it create the GitHub Release with release notes naming the
   deployed commit, release id and verification. The job has no checkout, so it sets `GH_REPO` to
   the repository; it checks `gh release view "$TAG"` first and leaves an existing Release
   unchanged, making a re-run idempotent (#145/#148). `v0.80.9` was the first Release created
   automatically; a failed deploy or verification leaves no GitHub Release.

### 3.2 Manual emergency build, stage and verify

#### Build and stage on `local-home-ubuntu`

The helper clones the tag into a temporary directory for automated releases. For a manual emergency
run, make a disposable clone of the tagged commit on the build host and remove it afterwards:

```sh
source "$HOME/.nvm/nvm.sh"
rm -rf /tmp/ctt-web-release && git clone https://github.com/AhogeK/ctt-web.git /tmp/ctt-web-release
cd /tmp/ctt-web-release && git checkout --detach <commit>
git status --short        # must print nothing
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

#### Verify the candidate before it is live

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

### 3.3 Manual emergency transport to the access host

The access host has no checkout and no toolchain; copy the immutable directory, not the checkout.
The automated helper reaches `ctt-deploy@206.237.13.41` with the dedicated key mounted at
`/run/deploy`; a manual emergency run can use the same key from the build host, or run **from a
workstation** that reaches both hosts — it plays one `tar` stream between two `ssh` connections.
The target directory must not exist yet:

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

### 3.4 Manual emergency flip and production checks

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
which is why the flip is written out here. Publish through `scripts/publish-access.sh` whenever
possible instead: it performs this flip and automatically rolls production back to the previous
release when the post-flip checks fail.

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
- `/` carries all six security headers (`Content-Security-Policy`, `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`,
  `Permissions-Policy`) as checked by [operations.md](operations.md) §3.5.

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

Thirty releases followed the cutover: the first twelve were built from `origin/master` and
transported with the manual clone-and-`tar` path (§3.3), and
`0.80.7`/`0.80.9`/`0.80.10`/`0.80.11`/`0.80.12`/`0.80.13`/`0.80.14`/`0.80.15`/`0.80.16`/`0.80.17`/`0.80.18`/`0.80.19`/`0.80.20`/`0.80.21`/`0.80.22`/`0.80.23`/`0.80.24` used the tag-triggered
pipeline (§3.1):

| Release                | `createdAt` (UTC)      | Carried                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0.79.0-b44a0cba1bdd`  | `2026-12-13T17:35:35Z` | opt-in error reporting; landing-page capability count corrected to 34; `rollback.sh` usage matches its parser                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `0.79.1-27bab0f216ea`  | `2026-12-14T16:26:45Z` | hCaptcha follows the interface language; full product name in the auth views; Renovate config; dependency security updates                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `0.79.2-0e33e4e042bf`  | `2026-12-14` (UTC)     | version bump only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `0.79.3-4e2de7d00564`  | `2026-12-14` (UTC)     | Sentry ingest origin added to `connect-src` in the meta tag and vhost; version bump                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `0.80.0-f8c72b5f9eb8`  | `2026-12-14T19:49:42Z` | PWA (prompt-updated service worker caching only the build); Sentry localhost guard (#60); daily quota 429 copy (#61); Lighthouse gate stabilization (#65); dependency updates (#62/#63/#66/#67/#68); master sync (#69)                                                                                                                                                                                                                                                                                                                                                                                                           |
| `0.80.0-c2e1c7a7308b`  | `2026-12-15T15:31:02Z` | Dependency refresh (#75; vue-router held at 5.4.0 for #77); docs sync (#73); master sync (#78). Version unchanged at 0.80.0 per the dependency-upgrade policy because the release is dependency-only                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `0.80.0-51fa4cfeece9`  | `2026-12-16T10:47:05Z` | Dependency upgrades only (#72 `@lucide/vue` 1.92.0, #85 `tw-animate-css` 1.5.0); master sync (#104). Version unchanged at 0.80.0 per the dependency-upgrade policy because the release is dependency-only                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `0.80.1-881ab6ce9afa`  | `2026-12-16T11:20:38Z` | Version bump to 0.80.1; a11y form labels (#109); script guard and Sonar hardening (#107); repo hygiene (#108); release docs (#106); master sync (#110)                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `0.80.1-4cc1008d71f8`  | `2026-12-16T12:28:25Z` | Stage-delivery PR #117: dependency upgrades (`@lucide/vue` 1.93.0, vite-plus 1.11.0), Renovate release-age safeguards and the PR hygiene guard. Version unchanged at 0.80.1                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `0.80.3-1bc191a2a982`  | `2026-12-16T15:19:00Z` | Stage-delivery PR #132 (`1bc191a`): product changes through 0.80.3 — SonarCloud on master only, resend-verification hCaptcha token, API-key 2FA code, dashboard reduced motion and tooltip escaping, accessible password toggles; docs refresh; version 0.80.3                                                                                                                                                                                                                                                                                                                                                                   |
| `0.80.4-6c9f1ccab679`  | `2026-12-16T20:12:16Z` | Stage-delivery PRs #134 and #137 (`6c9f1cc`): external SonarCloud integration removed from the delivery pipeline; API-key RawKeyDialog icon rendering and spacing fix with component tests; release runbook updates; version 0.80.4                                                                                                                                                                                                                                                                                                                                                                                              |
| `0.80.5-1de137848f84`  | `2026-12-16T20:48:59Z` | Stage-delivery PR #140 (`1de1378`) delivering develop PR #139: DashboardFilters custom-range labels render with the shared `Label` component, with component tests; version 0.80.5                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `0.80.7-1c20684eb8f5`  | `2026-12-17`           | Stage-delivery PR #144 (`1c20684`): retry-safe tag-triggered release pipeline (Jenkins URL normalization/host pin, helper stdin fix, staging re-run cleanup); version 0.80.7. First tag-triggered production deploy; its workflow release step failed without repo context, so the GitHub Release was created manually as a stopgap                                                                                                                                                                                                                                                                                              |
| `0.80.9-197cb0430310`  | `2026-12-17T19:08:59Z` | Stage-delivery PR #155 (`197cb04`) delivering PR #154 and the 0.80.8 product tree: Jenkins `docker build` and helper on `--network host` for the MTU 1400/1500 mismatch (#153); localized dashboard date picker (#146/#151); publish workflow Release repo context and rerun idempotence (#145/#148); first-visit locale regression coverage (#147/#149); vue ecosystem patch updates (#150); version 0.80.9. First tag-triggered deploy whose GitHub Release was created automatically                                                                                                                                          |
| `0.80.10-c433f0b9d4a1` | `2026-12-18T17:42:24Z` | Stage-delivery PR #165 (`c433f0b`) delivering PRs #156–#161 plus pnpm 12.30.1 (#163), `@sentry/*` 11.28.0 (#164), pnpm doc updates (`8ef20bb`) and the deploy egress-IP recovery runbook (§3.8, `08062b4`); version 0.80.10. First publish attempt failed when the build-host SSH egress IP changed (§3.8); after the `authorized_keys` `from=` update the rerun succeeded (Jenkins build #11, publish run 50351188349 attempt 2)                                                                                                                                                                                                |
| `0.80.11-8bc6da566c7b` | `2026-12-19T23:05:38Z` | Stage-delivery PR #171 (`8bc6da5`) delivering #162 (`@lhci/cli` 0.18.0, so the Lighthouse gate actually runs lighthouse 13.9.0), #166 (Playwright 1.66.1, Chromium rev 1260) and #167 (vue 3.5.48, vue-router 5.7.6); version 0.80.11. First publish attempt failed after a Jenkins container rebuild by `docker_start.sh` dropped `--group-add` for `/var/run/docker.sock` (uid 1000 `permission denied`) and reset `eth0` MTU to 1500; temporary `setfacl` on the socket plus `nsenter` MTU 1400 allowed `gh run rerun 50550962381 --failed` to succeed (Jenkins build #13 SUCCESS) without restarting Docker or the container |

| `0.80.12-9fff17017e7f` | `2026-12-19T23:48:21Z` | Stage-delivery PR #172 (`9fff170`) delivering #169 (`@tanstack/vue-query` 5.108.9, runtime dependency with query-core at the same version), #170 (vite-plus 1.11.1 / vite-plus-core 8.4.4001) and docs updates (0.80.11 release, Jenkins startup script hardening, pnpm pending-approval note); version 0.80.12. Published with no manual intervention (egress IP unchanged; Jenkins container `docker.sock` permissions and MTU did not need manual repair): master push CI run 50554221112 SUCCESS, tag-triggered publish run 50555585606 SUCCESS, Jenkins build #14 SUCCESS |
| `0.80.13-a83e863def9e` | `2026-12-20T08:01:46Z` | Stage-delivery PR #176 (`a83e863`) delivering #173 (`lighthouse` 13.9.1 lockfile update) and #175 (VS Code extension copy update for #174); version 0.80.13. Published by the automatic pipeline (tag → Jenkins → deploy → verification → GitHub Release): master push CI run 50598183832 SUCCESS, tag-triggered publish run 50599328713 SUCCESS, GitHub Release `v0.80.13` published 2026-12-20T08:02:20Z |
| `0.80.14-bbf14d403a7c` | `2026-12-20T09:11:22Z` | Stage-delivery PR #179 (`bbf14d4`) delivering the terms 1.1.0 legal mirror from develop PR #178 (`34983b8`, `ec4e4c8`); version 0.80.14. Published by the automatic pipeline (tag → Jenkins → deploy → verification → GitHub Release): master push CI run 50601614111 SUCCESS, tag-triggered publish run 50605857534 SUCCESS, GitHub Release `v0.80.14` published 2026-12-20T09:11:55Z |
| `0.80.15-daade341c471` | `2026-12-22T01:31:37Z` | Stage-delivery PR #183 (`daade34`) delivering #181 (`lint-staged` 17.7.0→17.7.1) and #182 (`vue-tsc` 3.4.3→3.4.4), plus docs updates; version 0.80.15. First publish attempt failed when the build-host SSH egress IP changed to `183.152.139.229` (§3.8); after widening `authorized_keys` `from=` to `183.152.0.0/16,115.209.0.0/16` the rerun succeeded: master push CI run 50940409525 SUCCESS, tag-triggered publish run 50944514594 SUCCESS, GitHub Release `v0.80.15` published 2026-12-22T01:32:06Z |
| `0.80.16-ad7bd801ec86` | `2026-12-23T11:32:54Z` | Stage-delivery PR #187 (`ad7bd80`) delivering #184 (`vue-i18n` 11.5.2→11.5.3), #185 (`@sentry/vue` and `@sentry/vite-plugin` 11.28.0→11.29.0) and #186 (`@lucide/vue` 1.94.0→1.95.0), plus docs updates; version 0.80.16. Published by the automatic pipeline: master push CI run 51319164373 SUCCESS, tag-triggered publish run 51321638418 SUCCESS, GitHub Release `v0.80.16` published as Latest |
| `0.80.17-29344fbe1bf1` | `2026-12-25T05:09:35Z` | Stage-delivery PR #190 (`29344fb`) delivering #188 (`@lucide/vue` 1.95.0→1.96.0) and #189 (`vite-plus` 1.11.1→1.12.0, `vite-plus-core` 8.4.4001→8.4.5000, `oxfmt` 0.84.0 formatting), plus docs updates; version 0.80.17. Published by the automatic pipeline: master push CI run 51727797591 SUCCESS, tag-triggered publish run 51729404520 SUCCESS, GitHub Release `v0.80.17` published as Latest |
| `0.80.18-d18f9809307b` | `2026-12-27T15:13:34Z` | Stage-delivery PR #197 (`d18f980`) delivering #191 (`vue-i18n` 11.6.0, `vue-router` 5.7.7), #192 (`pnpm` 12.31.0), #193 (`reka-ui` 2.13.0), #194 (`@tanstack/vue-query` 5.108.10), #195 (`vue-tsc` 3.4.5), #196 (`reka-ui` 2.13.1), plus docs updates; version 0.80.18. The #193 review condition (green master `ci.yml` with full e2e and Lighthouse before merging runtime dependency upgrades) was met by CI run 52123292111. Published by the automatic pipeline: annotated tag `v0.80.18` (tag object `d2eb8dc5`) → `d18f980`, master push CI run 52125499753 SUCCESS (first verified Sentry source map upload), tag-triggered publish run 52127260119 SUCCESS (Jenkins build #21), GitHub Release `v0.80.18` (not draft, not prerelease) published 2026-12-27T15:14:20Z |
| `0.80.19-539da5728111` | `2026-12-28T11:53:02Z` | Stage-delivery PR #200 (`539da57`) delivering #198 (`vue-i18n` 11.7.0) plus the documentation follow-up in `README.md`, `docs/operations.md`, `docs/release.md` and `docs/security.md`; version 0.80.19. Published by the automatic pipeline: annotated tag `v0.80.19` (tag object `4e5677a7`) → `539da57`, master push CI run 52286806546 SUCCESS, tag-triggered publish run 52288967572 SUCCESS (Jenkins build #22), GitHub Release `v0.80.19` (not draft, not prerelease) published 2026-12-28T11:53:40Z |
| `0.80.20-a1aad4b3c524` | `2026-12-28T12:31:45Z` | Stage-delivery PR #201 (`a1aad4b`) delivering #199 (`@tanstack/vue-query` 5.108.11) plus the 0.80.19 release record; version 0.80.20. Published by the automatic pipeline: annotated tag `v0.80.20` (tag object `934ea71c`) → `a1aad4b`, master push CI run 52292753211 SUCCESS (12m46s), tag-triggered publish run 52294941063 SUCCESS (12:28:02Z→12:32:19Z, Jenkins build #23), GitHub Release `v0.80.20` (not draft, not prerelease) published 2026-12-28T12:32:17Z |
| `0.80.21-c01cff094114` | `2026-12-29T12:07:58Z` | Stage-delivery PR #204 (`c01cff0`) delivering #202 (`vue-i18n` 11.7.2), #203 (`@tanstack/vue-query` 5.109.0) and the 0.80.20 release record; version 0.80.21. Published by the automatic pipeline: annotated tag `v0.80.21` (tag object `17d3f68e`) → `c01cff0`, master push CI run 52513830060 SUCCESS (11:46:39Z→12:02:26Z, 15m47s), tag-triggered publish run 52516759668 SUCCESS (12:05:17Z→12:08:46Z, Jenkins build #24), GitHub Release `v0.80.21` (not draft, not prerelease) published 2026-12-29T12:08:44Z |
| `0.80.22-9ec52ce37e4e` | `2026-12-31T14:18:59Z` | Stage-delivery PR #208 (`9ec52ce3`, master commit `0fd7c41f`) delivering #205 (`vue-i18n` 11.7.3), #207 (`@lucide/vue` 1.97.0), #206 (`@sentry/vue` and `@sentry/vite-plugin` 11.30.0) and the 0.80.21 release record; version 0.80.22. PR #208 CI run 52975309428 SUCCESS. Published by the automatic pipeline: annotated tag `v0.80.22` (tag object `e2877821`) → `9ec52ce3`, master push CI run 52978178200 SUCCESS (14:03:44Z→14:16:11Z), tag-triggered publish run 52980064159 SUCCESS (14:16:28Z→14:19:34Z), GitHub Release `v0.80.22` (not draft, not prerelease) published 2026-12-31T14:19:32Z |
| `0.80.23-af6ac3377aeb` | `2027-01-01T14:10:18Z` | Stage-delivery PR #213 (`af6ac337`) delivering #209 `reka-ui` 2.13.0→2.13.2, #210 `@lucide/vue` 1.97.0→1.98.0, #212 / issue #211 dashboard preset inference fix and the 0.80.22 release record, plus develop version bump `387eaa3f` and docs(security) table realignment `6ffee564`; version 0.80.23. PR #213 CI run 53146064052 SUCCESS, PR hygiene runs 53146063940 and 53147789980 SUCCESS. Published by the automatic pipeline: annotated tag `v0.80.23` (tag object `673a2d0f`) → `af6ac337`, master push CI run 53147967547 SUCCESS (13:54:17Z→14:06:01Z, 11m44s), tag-triggered publish run 53149328190 SUCCESS (14:06:26Z→14:10:49Z, Jenkins build #26), GitHub Release `v0.80.23` (not draft, not prerelease) published 2027-01-01T14:10:46Z |
| `0.80.24-0065e71dacc1` | `2027-01-02T08:37:21Z` | Stage-delivery PR #215 (`0065e71d`, `release/stage-delivery-0824`) delivering #214 (vue 3.5.48→3.5.49; `724e5a00` bump and `87371c98` dedupe of transitive `@vue/*` onto 3.5.49), the `heatmap-layout.spec.ts` clock freeze (`3a5a48d0`) and the 0.80.23 release record; version 0.80.24 (`0d878ad9`, keep-bump-last re-bump after the pushed bump `b8c215ba` was reverted by `e848e9b1`). PR #215 CI run 53269140123 SUCCESS (17m56s), PR hygiene runs 53269140104 and 53271052924 SUCCESS. Published by the automatic pipeline: annotated tag `v0.80.24` (tag object `53257fcf`) → `0065e71d`, master push CI run 53271306738 SUCCESS, tag-triggered publish run 53272972458 SUCCESS, GitHub Release `v0.80.24` (not draft, not prerelease) published 2027-01-02T08:37:51Z |

> **Historical naming note:** rows through `0.80.1-881ab6ce9afa` predate the stage-delivery PR
> rule, so their "master sync" and "docs sync" entries record the names those PRs actually used at
> the time. Current master PRs are stage-delivery PRs titled with the stage deliverable, never
> "sync"; the `0.80.1-4cc1008d71f8` row is the first published from such a PR.
>
> **Undeployed tags:** `v0.80.6` (`3efa456`) and `v0.80.8` (`c21e78b`) were tagged but never
> reached production. `v0.80.6` exposed defects in the first tag pipeline that `v0.80.7` fixed;
> `v0.80.8` failed in the Jenkins helper image build because of the host NIC/bridge MTU mismatch
> (#153), fixed by `--network host` in `v0.80.9`. Neither has a release directory or GitHub Release;
> the immutable tags remain in history, and `v0.80.8`'s product changes shipped in `0.80.9`.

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
`0.80.5-1de137848f84`; `0.80.5-1de137848f84` is the rollback predecessor of `0.80.7-1c20684eb8f5`;
and `0.80.7-1c20684eb8f5` is the rollback predecessor of `0.80.9-197cb0430310`; `0.80.9-197cb0430310`
is the rollback predecessor of `0.80.10-c433f0b9d4a1`; `0.80.10-c433f0b9d4a1` is the rollback
predecessor of `0.80.11-8bc6da566c7b`; `0.80.11-8bc6da566c7b` is the rollback predecessor of
`0.80.12-9fff17017e7f`; `0.80.12-9fff17017e7f` is the rollback predecessor of
`0.80.13-a83e863def9e`; `0.80.13-a83e863def9e` is the rollback predecessor of
`0.80.14-bbf14d403a7c`; `0.80.14-bbf14d403a7c` is the rollback predecessor of
`0.80.15-daade341c471`; `0.80.15-daade341c471` is the rollback predecessor of
`0.80.16-ad7bd801ec86`; `0.80.16-ad7bd801ec86` is the rollback predecessor of
`0.80.17-29344fbe1bf1`, and `0.80.17-29344fbe1bf1` is the rollback predecessor of
`0.80.18-d18f9809307b`, which is the rollback predecessor of `0.80.19-539da5728111`,
which is the rollback predecessor of `0.80.20-a1aad4b3c524`, which is the rollback predecessor of
`0.80.21-c01cff094114`, which is the rollback predecessor of
`0.80.22-9ec52ce37e4e`, which is the rollback predecessor of `0.80.23-af6ac3377aeb`, which is the
rollback predecessor of `0.80.24-0065e71dacc1` (`0.80.8` was never deployed). The seventh
release serves entry `/assets/index-BPBPxx6E.js` with
`indexSha256` `33af9562…bb96d`; the eighth serves entry `/assets/index-B0lu7E9I.js` with
`indexSha256` `77c10ac1…1a7ba8`; the ninth serves entry `/assets/index-6lFLg-xR.js` with
`indexSha256` `de7d297b…accfdf`; the tenth serves entry `/assets/index-BoqE8YfM.js` with
`indexSha256` `00a93138…7acec9`; the eleventh serves entry `/assets/index-sCrT7EV5.js` with
`indexSha256` `5fd59875…7526a9`; the twelfth serves entry `/assets/index-9efPTTK6.js` with
`indexSha256` `4edeb518…57a478`; the thirteenth serves entry `/assets/index-DEQoIrak.js` with
`indexSha256` `c14e821d…61a6ea`; the fourteenth serves entry `/assets/index-CMEX0dZw.js` with
`indexSha256` `cfb22be9…029013`; the fifteenth serves entry `/assets/index-DLvfceph.js` with
`indexSha256` `96ab4858…438407`; the sixteenth serves entry `/assets/index-BxCVMBwW.js` with
`indexSha256` `86872558…546e14`; the seventeenth serves entry `/assets/index-DWtISw3e.js` with
`indexSha256` `5bbb6c95…2b610d`; the eighteenth serves entry `/assets/index-DuHA4KIP.js` with
`indexSha256` `5bd6b2f3…5308c4`; the nineteenth serves entry `/assets/index-xRH_budv.js` with
`indexSha256` `08dd9252…86d032`; the twentieth serves entry `/assets/index-Dy4gik2n.js` with
`indexSha256` `a411e49d…b054943d`; the twenty-first serves entry `/assets/index-CInkCKlp.js` with
`indexSha256` `6f946d45…97d76d8b`; the twenty-second serves entry `/assets/index-BX3fnAnA.js` with
`indexSha256` `f08fdc90…8d06297`; the twenty-third serves entry `/assets/index-DheaAUsn.js` with
`indexSha256` `c84883e3…3a3e412`; the twenty-fourth serves entry `/assets/index-B6rQjm9D.js` with
`indexSha256` `1f681b91…76cc7`; the twenty-fifth serves entry `/assets/index-DMbh7yGg.js` with
`indexSha256` `79b99739…4cff`; the twenty-sixth serves entry `/assets/index-CL1AzTo_.js` with
`indexSha256` `b9cc0585…e58f9`; the twenty-seventh serves entry `/assets/index-ytIo-epy.js` with
`indexSha256` `f25e2751…d84d30`; the twenty-eighth serves entry `/assets/index-DfpxYHHP.js` with
`indexSha256` `3ba7175f…4275`; the twenty-ninth serves entry `/assets/index-BfmYEMox.js` with
`indexSha256` `817dcc59…8957`; the thirtieth serves entry `/assets/index-Co9Qhg_h.js` with
`indexSha256` `8da969d9…de9b`. All thirty releases remain on disk as rollback targets; the
current rollback target for `0.80.24-0065e71dacc1` is `0.80.23-af6ac3377aeb`.

### 3.7 Tag, GitHub Release and immutability

The release order is **tag → auto deploy → verify → GitHub Release**. The annotated tag `v<version>`
is created on the exact master commit whose `package.json` version is `<version>` **before** the
deploy, and pushing it starts the automated path in §3.1. The tag must not point at a later
CI/docs-only master commit, because the deployed artifact is the tagged commit. Do not create a
release branch for this (see §2 item 7).

1. Confirm the deployed `/release.json` matches the tag and commit after the deploy:

   ```sh
   export BASE=https://ctt.ahogek.com
   curl -fsS "$BASE/release.json"
   git fetch origin --tags
   git rev-parse "v<version>^{commit}"           # must equal release.json commit
   git ls-remote --tags origin "v<version>"
   ```

2. The workflow's `release` job creates the GitHub Release titled `v<version>` only after
   verification succeeds, using `gh release create "v<version>" --verify-tag` and English notes that
   name the deployed commit, the release id (`<version>-<short-sha>`) and the verification result.
   It sets `GH_REPO` to the repository because the job has no checkout, and it skips creation when
   `gh release view "$TAG"` finds an existing Release, so a re-run is safe (#145/#148).
   If the automated path is unavailable after a manual emergency publish, create the same Release
   by hand once production is verified:

   ```sh
   gh release create "v<version>" --verify-tag --title "v<version>" \
     --notes "<deployed commit, release id, verification result>"
   ```

**Tags are immutable.** Never move, delete or reuse a published tag or GitHub Release. If the tag
or Release is wrong, leave it and publish the fix under a new version with its own tag. The
annotated tag, the GitHub Release and `/release.json`'s `commit` must all name the same deployed
commit; record the tag and Release URL in §6 evidence.

### 3.8 Troubleshooting: SSH to `dogyun-hk` rejected after an egress IP change

The deploy key in `/home/ctt-deploy/.ssh/authorized_keys` on `dogyun-hk` is pinned to a source
address or CIDR range:

```text
restrict,from="<build host egress CIDR>" ssh-ed25519 AAAA... ctt-web-deploy
```

Prefer CIDR ranges covering the observed ISP pools over a single IP. The build host's home
connection has been observed in two `/16` blocks: `183.152.0.0/16` (`183.152.142.171`,
`183.152.139.229`) and `115.209.0.0/16` (`115.209.175.7`). Since 2026-12-22 the key uses
`from="183.152.0.0/16,115.209.0.0/16"`, so a change within either pool no longer rejects the key.

Jenkins (`ctt-web-prod`) runs on the build host, and the helper container uses `--network host`, so
`scripts/publish-access.sh` connects from the build host's egress address. A home connection's
address can change, and it can differ by destination: the address that reaches an IP-echo service
is not necessarily the address `dogyun-hk` sees. When the address no longer matches `from=`, sshd
rejects the key and the deploy fails before transporting anything.

**Symptom.** Jenkins console shows the transport step failing with
`Permission denied (publickey).` from `publish-access.sh`, the workflow's `deploy` job fails, and
production keeps serving the previous release (`release.json` and `readlink current` unchanged).
No GitHub Release is created.

**Diagnose.**

1. Read the Jenkins `ctt-web-prod` console for the failed build and confirm the error is
   `Permission denied (publickey)` from `publish-access.sh`, not a timeout, MTU stall or missing
   key mount.
2. On the access host (`dogyun-hk`), find the source address sshd recorded for the rejected attempt.
   This is the authoritative address for the `from=` match — prefer it over an IP-echo service:

   ```sh
   ssh dogyun-hk 'sudo journalctl -u ssh --since "30 min ago" | grep -E "ctt-deploy|Invalid user|from=" | tail -n 20'
   # or, where auth.log is used:
   ssh dogyun-hk 'sudo grep -E "ctt-deploy|from=" /var/log/auth.log | tail -n 20'
   ```

   The rejected attempt logs the connecting address (e.g. `Connection from <address> port ...` /
   `Did not receive identification` or `not from a permitted host ... host=<address>` for a
   `from=` rejection). Use that address to decide whether it already falls inside an existing
   CIDR; if not, widen to the covering ISP `/16` rather than pinning the single new IP.

   The default-route address is a useful cross-check only:

   ```sh
   ssh local-home-ubuntu 'curl -fsS https://api.ipify.org; echo'
   ```

   Egress is destination-dependent on this host: the address that reaches an IP-echo service can
   differ from the address `dogyun-hk` sees. The sshd log from the rejected attempt is the
   authoritative source for `from=`.

3. From the build host, repeat the non-interactive connection with `-v` to confirm the key is
   rejected by sshd rather than by a missing file, wrong permissions or host-key mismatch:

   ```sh
   ssh local-home-ubuntu 'ssh -v -i /home/ahogek/.ssh/ctt-web-deploy/id_ed25519 \
     -o UserKnownHostsFile=/home/ahogek/.ssh/ctt-web-deploy/known_hosts \
     -o BatchMode=yes ctt-deploy@206.237.13.41 true' 2>&1 \
     | grep -E 'Offering public key|Authentications that can continue|Permission denied'
   ```

   `Offering public key` followed by `Authentications that can continue: publickey` and
   `Permission denied (publickey)` means the key was sent and refused by the server's
   `authorized_keys` constraints; compare the address from step 2 with the line below.

4. On `dogyun-hk`, inspect the key line and check whether the address from step 2 falls inside an
   existing `from=` CIDR:

   ```sh
   ssh dogyun-hk 'grep -n ctt-web-deploy /home/ctt-deploy/.ssh/authorized_keys'
   ```

**Recover.** Back up the file and change only the `from=` value on that line, keeping `restrict`,
the public key and the `ctt-web-deploy` comment intact. Replace `<build host egress CIDR(s)>` below
with the CIDR range(s) spanning the observed pools from step 2 (e.g.
`183.152.0.0/16,115.209.0.0/16`) before running:

```sh
ssh dogyun-hk 'bash -s' <<'EOF'
set -eu
f=/home/ctt-deploy/.ssh/authorized_keys
old=$(grep -c 'ctt-web-deploy' "$f")
test "$old" -eq 1 || { echo "expected exactly one ctt-web-deploy line, found $old" >&2; exit 1; }
new='<build host egress CIDR(s)>'
cp -a "$f" "$f.bak-$(date +%Y%m%d%H%M%S)"
awk -v ip="$new" 'index($0,"ctt-web-deploy") { sub(/from="[^"]*"/, "from=\"" ip "\"") } { print }' "$f" > "$f.new"
diff -u "$f" "$f.new" || true
chmod --reference="$f" "$f.new"
chown --reference="$f" "$f.new"
mv "$f.new" "$f"
grep -n ctt-web-deploy "$f"
EOF
```

Check that the `diff` output shows only the `from="..."` value changing on the one
`ctt-web-deploy` line; nothing else — not `restrict`, not the key, not the permissions — changes.
`authorized_keys` is read per login, so **no `sshd` reload or restart is needed** (and do not
reload it on production for this).

**Verify and republish.**

1. Probe the connection non-interactively from the build host with the same key and `known_hosts`
   the helper uses; `BatchMode=yes` forbids prompts, so it must exit `0`:

   ```sh
   ssh local-home-ubuntu 'ssh -o BatchMode=yes \
     -i /home/ahogek/.ssh/ctt-web-deploy/id_ed25519 \
     -o UserKnownHostsFile=/home/ahogek/.ssh/ctt-web-deploy/known_hosts \
     ctt-deploy@206.237.13.41 true && echo ctt-deploy-ok'
   ```

2. Re-run the failed `publish.yml` workflow run (or re-run the Jenkins `ctt-web-prod` build with the
   same `TAG` and `COMMIT`). Do not move, delete or recreate the tag: it is immutable and the same
   commit is published. The helper `publish-access.sh` will transport, flip and verify as usual.
3. Confirm the publish succeeded end to end:
   - Jenkins console shows `published <release> to ctt-deploy@206.237.13.41`, the external
     `/release.json` check, entry `200`, `/` `200` and the six security headers;
   - `curl -fsS https://ctt.ahogek.com/release.json` names the expected `version`, `commit` and
     `release`, and `ssh dogyun-hk 'readlink /var/www/ctt.ahogek.com/current'` points at that
     release (§3.7);
   - the tag points at that commit (`git ls-remote --tags origin "v<version>"`) and the GitHub
     Release `v<version>` exists (`gh release view "v<version>"`).

**Prevention.** Prefer `from=` CIDR ranges spanning the observed ISP pools (currently
`183.152.0.0/16,115.209.0.0/16`) over a single IP, so normal DHCP changes within the pool do not
reject the key. If the build host's egress address can be made stable, request a fixed address or
use the ISP's stable allocation and narrow `from=` to match. Alternatively move `publish-access.sh`
behind a fixed-address bastion/VPN/tunnel — each narrows or changes the security boundary, so record
the decision and update the authorization deliberately. Never replace `from=` with an unrestricted
key; keep the backup of the previous `authorized_keys` until the next successful publish.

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
tenth, `0.80.3-1bc191a2a982` the eleventh, `0.80.4-6c9f1ccab679` the twelfth,
`0.80.5-1de137848f84` the thirteenth, `0.80.7-1c20684eb8f5` the fourteenth,
`0.80.9-197cb0430310` the fifteenth, `0.80.10-c433f0b9d4a1` the sixteenth,
`0.80.11-8bc6da566c7b` the seventeenth, `0.80.12-9fff17017e7f` the eighteenth,
`0.80.13-a83e863def9e` the nineteenth, `0.80.14-bbf14d403a7c` the twentieth,
`0.80.15-daade341c471` the twenty-first, `0.80.16-ad7bd801ec86` the twenty-second, and
`0.80.17-29344fbe1bf1` the twenty-third, `0.80.18-d18f9809307b` the twenty-fourth,
`0.80.19-539da5728111` the twenty-fifth, `0.80.20-a1aad4b3c524` the twenty-sixth,
`0.80.21-c01cff094114` the twenty-seventh, `0.80.22-9ec52ce37e4e` the twenty-eighth,
`0.80.23-af6ac3377aeb` the twenty-ninth, and `0.80.24-0065e71dacc1` the thirtieth — all thirty are
on disk, so §4's rollback has twenty-nine targets and `0.80.23-af6ac3377aeb` is the last known good
predecessor of `0.80.24-0065e71dacc1` (`0.80.6` and `0.80.8` were never deployed).
The build-host staging root `/srv/ctt-web` retains the five newest
(`0.80.24-0065e71dacc1`, `0.80.23-af6ac3377aeb`, `0.80.22-9ec52ce37e4e`,
`0.80.21-c01cff094114`, `0.80.20-a1aad4b3c524`) after `--keep 5`; the access host keeps every
transported directory.
The automated helper runs `release.sh --keep 5`, so the staging root retains five releases after
each automated publish; the access host still keeps every transported directory. Never delete the
release `readlink current` names or its last known good predecessor; disk is cheaper than an
incident.

## 6. Evidence to attach

Write these into the release record (issue, changelog or handoff) for both publish and rollback:

| Field                             | Collectible              | How to capture it                                                                                                                                 |
| --------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| version and sha                   | staging or serving root  | the summary above, or `cat <root>/releases/<release>/release.json`                                                                                |
| entry fingerprint                 | staging or serving root  | `entry:` in the summary, or `cat <root>/releases/<release>/release.json`                                                                          |
| artifact summary                  | staging or serving root  | the `index.html` and referenced-asset hashes from the §3.1 snippet                                                                                |
| served path                       | production               | `readlink /var/www/ctt.ahogek.com/current` and the served `/release.json`                                                                         |
| page, asset and API checks        | production               | the `curl` outputs from [operations.md](operations.md) §3                                                                                         |
| browser result                    | production               | the route you loaded, its console errors (none expected) and the entry it requested                                                               |
| served fingerprint equals `entry` | production               | the `entry` production returns, compared with `release.json`                                                                                      |
| release tag and GitHub Release    | GitHub                   | `git ls-remote --tags origin "v<version>"` and the Release URL; tag points at deployed `commit`                                                   |
| workflow run and Jenkins build    | GitHub Actions / Jenkins | `gh run view <id>` for `publish.yml` and the `ctt-web-prod` build URL from the queue/build poll                                                   |
| publish and verification output   | Jenkins console          | `publish-access.sh` output (`published <release> to ctt-deploy@206.237.13.41`) and external `/release.json`, entry `200`, `/` `200` + six headers |
| auto-rollback result (if any)     | Jenkins console          | pre-flip cleanup / staging restore, or post-flip rollback target and verified previous `/release.json`                                            |

A release record without the fingerprint and the served `current` value is not verifiable: it names
neither the build nor the directory. Attach the `release.json`, the `index.html`/asset hashes,
`readlink current` and the production `curl` output. A rollback record additionally needs the
before/after fingerprints and the reason it was taken.

## 7. Ownership

The release owner owns the build-host staging root (`/srv/ctt-web`), the dedicated deploy key
directory (`/home/ahogek/.ssh/ctt-web-deploy`) and its authorization for
`ctt-deploy@206.237.13.41`, the `publish-access.sh` transport and flips, the Jenkins
`ctt-web-prod` job and its `JENKINS_URL`/`JENKINS_USER`/`JENKINS_API_TOKEN` secrets, and the
decision to roll back or fix forward. The
edge/reverse-proxy owner owns the nginx vhost that resolves `/var/www/ctt.ahogek.com/current` and
the `/ctt-server/*` tunnel to the Caddy edge; that owner also decides when a config revert to
`ctt-server.conf.good-*` is needed. The backend owner is not involved in a frontend release; the
API path is unchanged by these scripts. See [operations.md](operations.md) §5 for the full
ownership table.
