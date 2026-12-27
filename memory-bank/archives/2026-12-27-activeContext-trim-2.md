# 2026-12-27 activeContext trim 2

Trimmed from `memory-bank/activeContext.md` to make room for the 0.80.18 live release record.
Durable rules remain in `domains/ai-workflow/` and `domains/release/`; these are the verbatim originals.

## 第二次出口 IP 事故 · CIDR 放宽（2026-12-22T01:27Z）
- **第二次出口 IP 事故 · CIDR 放宽（2026-12-22T01:27Z）**：build host SSH 出口 IP
  `115.209.175.7` → `183.152.139.229`，而 `authorized_keys` `from=` 仍钉单 IP，0.80.15 首次发布
  SSH `Permission denied (publickey)`；将 `from=` 放宽为两个观测 `/16` 池
  `183.152.0.0/16,115.209.0.0/16`（备份 `authorized_keys`、SSH 验证）后重跑 publish 成功并自动建
  Release。已知脆弱点：出口若移到第三个 `/16` 仍会被拒；尚无堡垒机。

## Renovate #181/#182 合并（2026-12-22 UTC）
- **Renovate #181/#182 合并（2026-12-22 UTC）**：develop 合入 #181 `lint-staged` 17.7.0→17.7.1
  （merge `869bbb5`，`package.json` + `pnpm-lock.yaml`）与 #182 `vue-tsc` 3.4.3→3.4.4
  （merge `f7bafc7`，仅 `pnpm-lock.yaml`）；两者均已过 24h `minimumReleaseAge`（2026-12-20 发布）。
  实现 lane 本地门禁全绿（frozen install / peers / type-check / lint / format:check / i18n / unit /
  build），评审通过；TypeScript 仍精确 6.0.3，`pnpm-workspace.yaml` 未动。合并前先把本地未推送的
  文档提交 `78d093e`（`docs/release.md` §3.6 计数修正）推到 `origin/develop`；develop head `f7bafc7`。
  Renovate PR 合并前须把 body 的 `- [ ] <!-- rebase-check -->` 改写为陈述句、由实现 lane 评论补
  fixed roles 行并附 evidence 评论（已连犯三次，见 `domains/ai-workflow/practices.md`）。

## CI 状态回源与合并后 watcher 规则（2026-12-17）
- **CI 状态回源与合并后 watcher 规则（2026-12-17）**：主 agent 在 CI 已过后仍据旧工具输出反复报告
  「CI still pending / waiting」，用户截图指出后才更正。AGENTS §5 与 `docs/dev-handbook.md` §4.10 新增：
  CI/PR/release/队列状态必须说话前当场重查并引用 UTC 时间戳与 run/PR id；合并 master 阶段交付 PR 后
  立即取 master push run id 并起后台 watcher 再交发布 lane（不等已合并 PR 的 PR-run checks）；lane
  只接收 run id/事件，不接收「等 CI 绿」轮询；用户报告状态立即回源核实并更正记录。
  `domains/ai-workflow/practices.md`、`principles.md` P1、`meta.md` 同步；公共 `~/.omp/agent/AGENTS.md`
  §6 加通用规则。
