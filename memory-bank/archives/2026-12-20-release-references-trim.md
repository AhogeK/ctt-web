# release references trim — 0.79.x 发布日志原文

> 2026-12-20 从 `memory-bank/domains/release/references.md` 移出（为 0.80.14 记录腾出 200 行上限）。

- **`0.79.0-b44a0cba1bdd`** (2026-12-13 17:35:35Z) — opt-in error reporting, landing-page count
  fix, `rollback.sh` usage. First second release on disk.
- **`0.79.1-27bab0f216ea`** (2026-12-14 16:26:45Z) — hCaptcha language, full product name, Renovate,
  dependency security updates. First publish through clone → build → `tar`; 145 files on both hosts,
  `index.html` hash agreed at all three points (`release.json`, access disk, live `curl`).
- **`0.79.2`** — version bump only; published between the 0.79.1 and 0.79.3 builds.
- **`0.79.3-4e2de7d00564`** (2026-12-15) — Sentry ingest origin added to `connect-src` in the meta tag and
  all six vhost locations (`3d79d66`), plus the version bump. First build missed `VITE_SENTRY_DSN`; the
  artifact was rebuilt with the repo variable before publish. 146 files; entry hash agreed live.
