# Archive: ai-workflow/practices.md trim (2026-12-27)

原文保留：从 `memory-bank/domains/ai-workflow/practices.md` 裁剪出的「Test accounts」段。

裁剪原因：该文件保持 ≤200 行（AGENTS §1.1、R24）。账号注册表本身在 `.sisyphus/.test-account-<prefix>`，
本文件只留指针行；事实没有丢失。

## Test accounts: reuse a prefix, never invent one

`.sisyphus/.test-account-<prefix>` is the account registry. **Pick an existing prefix** — a new one
registers a real server account that needs seeding, and there is no delete-account endpoint.

- `langtail` — canonical: 33 languages (a sub-0.1% tail), 13 projects. `lang` — 10 languages.
- `repro` — error/edge repro seeding; `tdd` — local unit-test work.
- `proj` — stray, created in error, empty (key purged): safe to reuse, do not add more.

Seeding writes need a SYNC-scoped API key on that account (`POST /v1/auth/api-keys`, body
`{"scopes":["READ","SYNC"],"expiresAt":null}` → `data.rawKey`); devices need a UUID `deviceId`
(`COMMON_001` otherwise). Purge when done: `DELETE /auth/api-keys/{id}` then `.../{id}/delete`.

> **lint 规则启用两步探针** → `archives/2026-12-18-ai-workflow-practices-trim-2.md` ✓
