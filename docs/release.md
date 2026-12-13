# Release and rollback

> How to publish a built commit and how to serve the previous one again.
>
> Production is still served by the backend publish step. These scripts prepare and switch frontend
> releases, but nothing reaches users until the release owner performs the first cutover: point the
> edge at `<release-root>/current` in a change window and verify it. Until that cutover, running
> `scripts/release.sh` only stages a release on the host.
>
> Every production check below describes the release the edge serves **after the first cutover**.
> Before it, production still returns the backend's build, so a `curl`, browser or fingerprint
> check there says nothing about the staged release. The staged tree checks in §3 and §4 are
> collectible today.
>
> For what is live, health checks and failure triage, use [operations.md](operations.md). This page
> does not repeat those checks; it names which ones to attach to a release record.

## 1. What the scripts own

| Path | Mutability | Purpose |
| --- | --- | --- |
| `<root>/releases/<version>-<short-sha>/` | immutable | one built commit, written once |
| `<root>/current` | replaced by rename | the release the edge serves |

`<root>` is `--root DIR` or `RELEASE_ROOT`. Without either, it defaults to the checkout root, which
is convenient for local dry runs and is gitignored. **On the host the release owner must set
`RELEASE_ROOT` to the persistent directory the edge serves**, outside the checkout, so replacing the
checkout cannot remove a release.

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
4. `RELEASE_ROOT` is set for the host and is writable by the release user.

The release script itself refuses a dirty tree and refuses a `HEAD` that is not the commit-ish you
pass. Do not work around either refusal: they exist so the recorded sha is the artifact's sha.

## 3. Publish

```sh
RELEASE_ROOT=/path/the/edge/serves scripts/release.sh <commit-ish>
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

Verify the staged tree first. These checks work before the cutover and prove the artifact itself:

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

**Post-cutover production checks only.** Before the cutover these hit the backend's build, not the
staged release:

- `curl` checks from [operations.md](operations.md) §3: page `200 text/html`, one hashed asset
  `200 application/javascript`, public config `200` with a JSON body.
- In a browser, load `/`, then a deep route such as `/settings/profile` and the sign-in page.
  Console and Network must show no chunk `404` and no fatal error.
- The fingerprint production serves equals the `entry` just printed. Before the cutover it is the
  backend's fingerprint; do not compare it to a staged release and call that a failed release.

## 4. Roll back

Rollback is a symlink flip. It runs no gate, no install and no build, so it is safe during an
incident. It takes the same deployment lock as a release, so it cannot select a directory while a
release is pruning.

```sh
# the newest release that is not the one currently served
RELEASE_ROOT=/path/the/edge/serves scripts/rollback.sh --previous

# or a specific release recorded earlier
RELEASE_ROOT=/path/the/edge/serves scripts/rollback.sh <version>-<short-sha>
```

The command prints the same summary as a release. Verify the flip:

- `readlink current` names the release you chose, and its directory still has `index.html`.
- `release.json` and the `index.html` asset hashes are those of the chosen release (the §3 snippet
  works unchanged after a rollback).
- The release you came from still exists; rollback never deletes a release.

**Post-cutover production checks only:** the rolled-back build's page, a hashed asset and the public
config respond as in [operations.md](operations.md) §3, and the browser shows the old `entry`
fingerprint with no chunk `404`. Before the cutover these still describe the backend's build.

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
| version and sha | staged release | the summary above, or `cat <root>/releases/<release>/release.json` |
| entry fingerprint | staged release | `entry:` in the summary, or `cat <root>/releases/<release>/release.json` |
| artifact summary | staged release | the `index.html` and referenced-asset hashes from the §3 snippet |
| served path | staged release | `readlink <root>/current` |
| page, asset and API checks | post-cutover only | the `curl` outputs from [operations.md](operations.md) §3 |
| browser result | post-cutover only | the route you loaded, its console errors (none expected) and the entry it requested |
| served fingerprint equals `entry` | post-cutover only | the `entry` production returns, compared with `release.json` |

A release record without the fingerprint and the served `current` value is not verifiable: it names
neither the build nor the directory. Before the cutover, attach the staged `release.json`, the
`index.html`/asset hashes and `readlink current`; afterwards, attach the same fields plus the
production `curl` and fingerprint. A rollback record additionally needs the before/after
fingerprints and the reason it was taken.

## 7. Ownership

The release owner owns the cutover, the `RELEASE_ROOT` value, the passphrase-free access to the
host, and the decision to roll back or fix forward. The edge/reverse-proxy owner owns the server
block that resolves `<root>/current`. The backend owner is not involved in a frontend release; the
API path and `/ctt-server` proxy are unchanged by these scripts. See
[operations.md](operations.md) §5 for the full ownership table.
