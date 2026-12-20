# Progress trim — 0.80.11 切流记录

> 2026-12-20 从 `memory-bank/progress.md` 移出（为 0.80.13 切流记录腾出 200 行上限）。

## 生产切流 0.80.11-8bc6da566c7b（2026-12-19 UTC）
- **0.80.11-8bc6da566c7b**：master `8bc6da5` 合并阶段交付 PR #171（`release/stage-delivery-0811`）；
  交付 #162 `@lhci/cli` 0.18.0（`e322c60`，22:04:47Z）、#166 Playwright 1.66.1（`f70f0bf`，22:25:33Z）、
  #167 vue 3.5.48 / vue-router 5.7.6（`e31e95d`，22:25:40Z）；版本 0.80.11；entry
  `/assets/index-DWtISw3e.js`、indexSha256 `5bbb6c95…2b610d`、createdAt 2026-12-19T23:05:38.763Z；
  访问主机十七版在盘、staging `--keep 5`；回滚目标 `0.80.10-c433f0b9d4a1`；tag `v0.80.11` → `8bc6da56`；
  GitHub Release `v0.80.11`（23:06:19Z，非草稿/非预发布）；Jenkins build #13 / 生产验证 PASS。
- **发布事故（2026-12-19 05:23 CST）**：Jenkins 容器被 `docker_start.sh` 重建丢失 `--group-add`
  （uid 1000 `/var/run/docker.sock` permission denied）且 eth0 MTU 回 1500；临时 `setfacl -m
  g:1000:rw /var/run/docker.sock` + `nsenter ... ip link set dev eth0 mtu 1400` 后重跑成功（build #13）。
  **启动脚本已固化（2026-12-20）**：`/home/ahogek/jenkins/docker_start.sh`（备份 `.bak-20261220-070909`）
  加动态 `--group-add $(stat -c %g /var/run/docker.sock)`（gid 999）与幂等 MTU-1400 helper；`bash -n`/
  `zsh -n` 通过，未改 daemon.json/未重启容器；当前运行容器仍用旧参数，下次重建前 ACL/MTU 仍手动维持。
- **实测数据**：Lighthouse 门禁真跑 13.9.0（CI LHR：TBT max 79ms、LCP 1.48s、CLS 0.006、a11y 92）；
  Playwright 1.66.1 Chromium rev 1259→1260，全量 e2e 224 passed；vue-router 5.7.6 落地页 e2e 40 passed。
- **#169/#170 当时只合 develop**：`@tanstack/vue-query` 5.108.9（`745fd0c`）、vite-plus 1.11.1 /
  vite-plus-core 8.4.4001（`4a4ccd9`）22:49Z 合入 develop，在 0.80.11 之后；后随 0.80.12 上 master。
- **pnpm pending-approval 决策**：`vue-router` 5.7.6 tarball 带 `skills/`，pnpm 12.11+ 安装提示
  "Packages awaiting approval"（`qrcode.vue` 本就如此）；exit 0、lockfile 不变、无 CI 影响 ⇒ 保持现状，
  不跑 `pnpm approve`（会改 tracked `pnpm-workspace.yaml` 并建 symlink）；记入 dev-handbook §4.7。
- **文档**：记录 live release `0.80.11-8bc6da566c7b`（README、operations、release、security）。
