# release — meta

## Boundary

**How the built SPA reaches users**: which host serves it, where the release tree lives, how a release
is switched and rolled back, and who owns the security headers on the document path.

Owned facts: access-host topology, release-tree layout (`releases/<version>-<short-sha>` + `current`),
where production repeats the security header set, and the cutover drill record. Header values and the
`add_header` inheritance rule live in `docs/security.md` §2–§3.

Not this domain: the backend API (`backend-contract`), the build and bundle budget (CI gates), local
`pnpm dev`, and the release procedure itself — that is `docs/release.md`, this domain only points at it.

## Terminology

- **Access host** — `dogyun-hk` (VM81171). The machine DNS resolves to; runs nginx and holds the tree.
- **Home edge** — `local-home-ubuntu`. Caddy in front of the home network, `/ctt-server/*` only.
- **Release tree** — `<root>/releases/<version>-<short-sha>/`, immutable, written once.
- **Flip** — one atomic rename of `current` to a release directory; the whole rollback mechanism.
- **Vhost** — `/etc/nginx/conf.d/ctt-server.conf` on the access host.

## Where to start

1. `references.md` — hosts, paths, what production serves now, drill log.
2. `practices.md` — vhost shape, where the header set repeats, publish/rollback commands, traps.
3. `principles.md` / `scenarios.md` — which rule decides when two options look valid.

## Verification baseline

Checked **2026-12-13 16:10Z** against `https://ctt.ahogek.com/` and the P7.7 drill record on the
access host: `release.json` reads `0.78.3-725cb9696062`, the six headers are live on `/`, and the
release backup `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775` exists. The vhost lives on the host,
not in this repo — re-read it there (R24) before trusting a config claim after an ops change.

## Doc currency

`docs/release.md`, `docs/operations.md`, `docs/security.md` and `README.md` were corrected for the
post-cutover state by #36 (2026-12-13), after this baseline. No drift is known at the baseline;
re-read the doc on the host question (R24) before trusting a config claim after an ops change.
