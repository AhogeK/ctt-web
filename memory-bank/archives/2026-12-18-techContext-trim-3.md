# 2026-12-18 techContext trim — historical toolchain drift notes

Moved verbatim from `memory-bank/techContext.md` to keep that file under 200 lines.
The current toolchain facts live in `techContext.md`; these are resolved history.

- **The `enableGlobalVirtualStore` drift warning was a lockfile/toolchain version skew** (root-caused 2026-09-26,
  **resolved 2026-10-11**): the lockfile was pnpm-11-era (`packageManagerDependencies: pnpm@11.18.0`) while installs
  ran pnpm 12, so pnpm 12 compared its `enableGlobalVirtualStore` default against a tree that never recorded it and
  warned on every `pnpm run`/`pnpm exec`. Fix shipped in one `chore(deps)` change: the lockfile was regenerated and
  `packageManager: pnpm@12.10.1` recorded in `package.json` — lockfile, README and this snapshot all read 12 now.

- **pnpm 跟随最新，不是"固定"（2026-10-13 用户澄清 ✓）**：`packageManager` 的版本与 lockfile 的对应记录随**用户自行升级**推进
  （12.10.1 → 12.11.2，2026-10-13）；提交与汇报的措辞用"升级到 X / 保持最新"，**不要写成"固定 / pin"** ✗。
