# 2026-12-31 progress trim (0.80.15 publish original)

## 生产切流 0.80.15-daade341c471（2026-12-22 UTC）
- **0.80.15-daade341c471**：master `daade34` 合并阶段交付 PR #183（`release/stage-0815`），交付
  #181 `lint-staged` 17.7.0→17.7.1（merge `869bbb5`）与 #182 `vue-tsc` 3.4.3→3.4.4（merge `f7bafc7`）
  及文档更新；版本 0.80.15；entry `/assets/index-CInkCKlp.js`、indexSha256
  `6f946d45…97d76d8b`、createdAt 2026-12-22T01:31:37.908Z；访问主机二十一版在盘、staging `--keep 5`；
  回滚目标 `0.80.14-bbf14d403a7c`；annotated tag `v0.80.15` → `daade34`；GitHub Release `v0.80.15`
  （01:32:06Z，非草稿/非预发布，Latest）；master push CI `50940409525` SUCCESS、tag publish run
  `50944514594` SUCCESS。
- **第二次出口 IP 事故与 CIDR 放宽（2026-12-22T01:27Z）**：build host SSH 出口 IP 由 `115.209.175.7`
  变为 `183.152.139.229`，`from=` 仍钉单 IP ⇒ 0.80.15 首发 `Permission denied (publickey)`；把
  `authorized_keys` `from=` 改为两个观测 `/16` 池 `183.152.0.0/16,115.209.0.0/16`（先备份、SSH 验证）
  后重跑 publish 成功，Release 自动创建。已知脆弱点：若出口移到第三池仍会被拒。
- **文档**：记录 live release `0.80.15-daade341c471`（README、operations、release、security）。
