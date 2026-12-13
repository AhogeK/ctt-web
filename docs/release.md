# Release and rollback

> How to publish a built commit and how to serve the previous one again.
>
> Production is served by nginx on the access host (`dogyun-hk`, VM81171) out of
> `/var/www/ctt.ahogek.com/current`; the backend does not publish static artifacts.
> `scripts/release.sh` publishes an immutable release and flips `current`;
> `scripts/rollback.sh` flips it back. The first cutover and the drill that followed are recorded in
> §3.1.
>
> For what is live, health checks and failure triage, use [operations.md](operations.md). This page
> does not repeat those checks; it names which ones to attach to a release record.

## 1. What the scripts own

| Path | Mutability | Purpose |
| --- | --- | --- |
| `/var/www/ctt.ahogek.com/releases/<version>-<short-sha>/` | immutable | one built commit, written once |
| `/var/www/ctt.ahogek.com/current` | replaced by rename | the release nginx serves |

`<root>` is `--root DIR` or `RELEASE_ROOT`. Without either, it defaults to the checkout root, which
is convenient for local dry runs and is gitignored. **On the access host `<root>` is
`/var/www/ctt.ahogek.com`**, outside the checkout, so replacing the checkout cannot remove a
release. The nginx vhost `/etc/nginx/conf.d/ctt-server.conf` sets
`root /var/www/ctt.ahogek.com/current;` with `open_file_cache` off, so a flip is visible on the
next request; only `/ctt-server/*` is tunneled to the Caddy edge.

`scripts/release.sh` builds in the checkout's `dist/`, copies the finished tree into a hidden staging
directory under `releases/`, and renames that directory into place. A release directory therefore
never contains a partial build. Flipping `current` is one `rename(2)` of a temporary symlink
(`mv -T` on GNU coreutils); there is no moment where `current` is missing. The previous release is
left untouched, so `rollback` never recompiles anything.

Concurrent release and rollback runs are refused by `<root>/.release.lock`: it serializes a build
against another build, and a rollback against a release that is pruning. Both scripts take it
before touching `releases/`. A failed run removes the lock; if a process was killed, confirm no
release or rollback is running before deleting a stale lock by hand.

## 2. Before a release

1. The commit to publish is merged, reviewed and green in the gate that applies to it.
2. The checkout is clean and its `HEAD` is that commit:

   ```sh
   git status --short        # must print nothing
   git rev-parse HEAD        # must equal the commit you intend to publish
   ```

3. `git`, `node` and `pnpm` are on `PATH`. `pnpm install` uses the committed lockfile.
4. `RELEASE_ROOT=/var/www/ctt.ahogek.com` is set for the host and is writable by the release user.

The release script itself refuses a dirty tree and refuses a `HEAD` that is not the commit-ish you
pass. Do not work around either refusal: they exist so the recorded sha is the artifact's sha.

## 3. Publish

```sh
RELEASE_ROOT=/var/www/ctt.ahogek.com scripts/release.sh <commit-ish>
```

The gates run in this order and stop the release on the first failure:

1. `pnpm install --frozen-lockfile`
2. `pnpm build` (type-check plus the production build)
3. `pnpm check:bundle` (the initial-JavaScript budget)

After the gates, the script prints:

```text
released <version>-<short-sha>

version: <package.json version>
sha: <12-character commit sha>
readlink current: releases/<version>-<short-sha>
entry: /assets/index-<hash>.js
root: <root>
```

Verify the served tree before announcing the release. These checks prove the artifact itself. On
the access host `<root>/current` is what nginx reads, so these are the production bytes:

- `sha` is the commit you approved, and `version` matches `package.json` at that commit.
- `readlink current` names the release the script just printed, and the directory contains
  `index.html`, `assets/`, `theme.js`, `favicon.svg` and `release.json`.
- `release.json` repeats the same version, commit and `entry`.
- The assets `index.html` references exist and hash. Keep the output as evidence:

  ```sh
  release="<root>/$(readlink <root>/current)"
  cat "$release/release.json"
  node --input-type=module -e '
  import { readFileSync } from "node:fs"
  import { createHash } from "node:crypto"
  const [root, htmlPath] = process.argv.slice(1)
  const hash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex")
  const html = readFileSync(htmlPath, "utf8")
  console.log("index.html " + hash(htmlPath))
  for (const [, asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    console.log(asset + " " + hash(root + asset))
  }
  ' "$release" "$release/index.html"
  ```

- The previous release directory still exists.

**Production checks.** nginx serves the new `current` immediately, so these describe the release
just published:

- `curl` checks from [operations.md](operations.md) §3: page `200 text/html`, one hashed asset
  `200 application/javascript`, public config `200` with a JSON body.
- `https://ctt.ahogek.com/release.json` returns the `version`, `commit` and `entry` just printed.
- In a browser, load `/`, then a deep route such as `/settings/profile` and the sign-in page.
  Console and Network must show no chunk `404` and no fatal error.
- The entry production serves equals the `entry` just printed, and `release.json`'s `indexSha256`
  equals the hash from the artifact snippet above.

### 3.1 First cutover — 2026-12-13

The frontend took ownership of the served files on this run. The backend stayed where it was;
only the `/ctt-server/*` tunnel reaches the Caddy edge in front of it.

- **Published** `0.78.3-725cb9696062` (commit `725cb969606219e9d2fdecd7ff74ef20b612d038`) at
  `15:25:13Z`; `current` → `releases/0.78.3-725cb9696062`.
- **Served by** nginx on the access host `dogyun-hk` (VM81171),
  `/var/www/ctt.ahogek.com/current`. The vhost `/etc/nginx/conf.d/ctt-server.conf` was repointed
  from the backend's directory to the symlink; the previous file is kept as
  `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775` (`15:29:35Z`).
- **Drill**: four symlink flips between `15:52Z` and `15:53Z`, each verified by `/release.json` and
  a `200` on the entry asset. The release you left and the one you returned to both remained on
  disk.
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

## 4. Roll back

Rollback is a symlink flip. It runs no gate, no install and no build, so it is safe during an
incident. It takes the same deployment lock as a release, so it cannot select a directory while a
release is pruning.

```sh
# the newest release that is not the one currently served
RELEASE_ROOT=/var/www/ctt.ahogek.com scripts/rollback.sh --previous

# or a specific release recorded earlier
RELEASE_ROOT=/var/www/ctt.ahogek.com scripts/rollback.sh <version>-<short-sha>
```

Run it from the checkout holding `scripts/`. It replaces only `<root>/current`, which is what nginx
reads.

The command prints the same summary as a release. Verify the flip:

- `readlink current` names the release you chose, and its directory still has `index.html`.
- `release.json` and the `index.html` asset hashes are those of the chosen release (the §3 snippet
  works unchanged after a rollback).
- The release you came from still exists; rollback never deletes a release.

**Production checks:** the rolled-back build's page, a hashed asset and the public config respond
as in [operations.md](operations.md) §3; `/release.json` names the release you chose; and the
browser shows the old `entry` fingerprint with no chunk `404`.

A missing or incomplete release name exits non-zero and leaves `current` unchanged. Do not create
the directory by hand, and do not rebuild during a rollback: name another existing release.

## 5. Retention

`--keep N` keeps the N newest releases, default `3`. The release `current` points at is never
deleted, even if an old timestamp would place it outside that window. A typical sequence is:

```sh
scripts/release.sh --keep 2 <commit-ish>
```

The last release that worked stays available for `--previous`. Raising `--keep` only costs disk;
lowering it to `1` removes every superseded release.

## 6. Evidence to attach

Write these into the release record (issue, changelog or handoff) for both publish and rollback:

| Field | Collectible | How to capture it |
| --- | --- | --- |
| version and sha | release directory | the summary above, or `cat <root>/releases/<release>/release.json` |
| entry fingerprint | release directory | `entry:` in the summary, or `cat <root>/releases/<release>/release.json` |
| artifact summary | release directory | the `index.html` and referenced-asset hashes from the §3 snippet |
| served path | production | `readlink <root>/current` and the served `/release.json` |
| page, asset and API checks | production | the `curl` outputs from [operations.md](operations.md) §3 |
| browser result | production | the route you loaded, its console errors (none expected) and the entry it requested |
| served fingerprint equals `entry` | production | the `entry` production returns, compared with `release.json` |

A release record without the fingerprint and the served `current` value is not verifiable: it names
neither the build nor the directory. Attach the `release.json`, the `index.html`/asset hashes,
`readlink current` and the production `curl` output. A rollback record additionally needs the
before/after fingerprints and the reason it was taken.

## 7. Ownership

The release owner owns releases and rollbacks, the `RELEASE_ROOT` value
(`/var/www/ctt.ahogek.com`), the access to the host, and the decision to roll back or fix forward.
The edge/reverse-proxy owner owns the nginx vhost that resolves `<root>/current` and the
`/ctt-server/*` tunnel to the Caddy edge. The backend owner is not involved in a frontend release;
the API path is unchanged by these scripts. See [operations.md](operations.md) §5 for the full
ownership table.
