# release — principles

## P1. The frontend publishes the frontend

The SPA tree was written by the backend publish step; since the cutover it is a frontend release
(issue #7, tooling #28). Ownership is the deciding rule: a backend deploy must not change what
`/` serves, and a frontend release must not wait on a backend deploy.

## P2. The served root is the access host, not the home edge

Only `dogyun-hk` has the tree and the nginx vhost. The home edge is a reverse proxy for
`/ctt-server/*` and has no business holding a static `root`. When a deployment change "does
nothing", the first question is *which host's config did you read* — not *why is nginx ignoring it*.

## P3. Immutable releases, one mutable pointer

`releases/<version>-<short-sha>/` is written once and never edited; `current` is the only thing a
release changes. That is what makes rollback a flip instead of a rebuild, and it is why the release
script refuses a dirty tree or an existing target: the recorded sha must be the artifact's sha.

## P4. A flip is only visible because nginx's cache default is off

`open_file_cache` is unset in the vhost, so nginx's default `off` applies — load-bearing, not luck.
With `on`, nginx may keep an open handle to the old release after `current` moves. A change that adds
the directive is a regression: with the default, rollback is one rename and needs no
`nginx -s reload`, which is exactly what makes it usable during an incident.

## P5. Security headers are per-location, not global

nginx `add_header` does not merge with the parent block: any `location` that declares one header
starts with an empty header set. So "add the header once" is always wrong — the correct unit is the
**six-header set, repeated in every location that serves a response**. A header missing on one route
is a design defect of that location, not a browser cache.

## P6. One procedure document

`docs/release.md` owns gates, staging, lock and rollback commands. This domain records the topology,
the invariants and the traps; if the two disagree about a command, the doc is the procedure and the
domain is stale — unless the drift is about who owns production, which is P1.

## P8. A published tag is immutable and names the deployed commit

The release's identity is the annotated tag `v<version>` on the exact master commit that produced the
deployed artifact, together with the GitHub Release titled `v<version>`. A published tag is never
moved, deleted or reused; a later CI/docs-only master commit is not the deployed build. `master` is
the only stable release line; a `release/<major>.<minor>` branch exists only while an older line is
maintained in parallel (hotfix/backport), never for the single active line.

## P7. An installed worker holds the release it precached

`current` decides what the network serves; a service worker decides what an installed browser
serves. Both are real, and for anyone whose browser installed the worker a rollback is honestly
"publish forward". The only lever that reaches that browser is a `sw.js` that unregisters itself,
served from a commit `current` does not already serve — so the kill switch is a release, not a
config toggle.
