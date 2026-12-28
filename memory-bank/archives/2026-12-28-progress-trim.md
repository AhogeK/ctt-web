# 2026-12-28 progress trim

裁剪自 `memory-bank/progress.md`，为 2026-12-28 的依赖批次 #191–#198 与 0.80.19 条目腾出空间（AGENTS §1.1、
R24：`progress.md` 上限 200 行）。下面是逐字原文。

0.80.12 这次切流的真值仍在 `memory-bank/domains/release/references.md`（§Publish log 与
§What production serves now 都记了 0.80.12），本归档只是保底副本。

## 生产切流 0.80.12-9fff17017e7f（2026-12-19 UTC）
- **0.80.12-9fff17017e7f**：master `9fff170` 合并阶段交付 PR #172（`release/stage-delivery-0812`，
  2026-12-19T23:32:27Z 合并）；交付 #169 `@tanstack/vue-query` 5.108.9（`745fd0c`，运行时依赖，
  query-core 同版）、#170 vite-plus 1.11.1 / vite-plus-core 8.4.4001（`4a4ccd9`）及文档更新（0.80.11
  发布、Jenkins 启动脚本加固、pnpm pending-approval 说明）；版本 0.80.12；entry
  `/assets/index-DuHA4KIP.js`、indexSha256 `5bd6b2f3…5308c4`、createdAt 2026-12-19T23:48:21.000Z；
  访问主机十八版在盘、staging `--keep 5`；回滚目标 `0.80.11-8bc6da566c7b`；annotated tag `v0.80.12`
  → `9fff170`；GitHub Release `v0.80.12`（23:49:05Z，非草稿/非预发布）；生产验证 PASS。
- **全程无手工干预**：出口 IP 未变，Jenkins 容器 `docker.sock` 权限与 eth0 MTU 均未触发问题（启动
  脚本加固已就位）；master push CI `50554221112` SUCCESS；tag publish run `50555585606` SUCCESS；
  Jenkins build #14 SUCCESS。
- **#169/#170 已上 master 并随 0.80.12 发布**：此前仅合 develop（22:49Z），PR #172 带入 master 并上线；
  Vue Query 5.108.9 运行时依赖从此生效。
- **文档**：记录 live release `0.80.12-9fff17017e7f`（README、operations、release、security）。
