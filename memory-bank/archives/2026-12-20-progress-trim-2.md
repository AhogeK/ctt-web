# Progress trim — 0.80.9 / 0.80.10 cutover records

> Trimmed from `memory-bank/progress.md` on 2026-12-20 to make room for the 0.80.12 record.

## 生产切流 0.80.9-197cb0430310（2026-12-17）
- **0.80.9-197cb0430310**：master `197cb04` 合并阶段交付 PR #155（交付 PR #154）；含 0.80.8
  产品树（#146/#151 日期选择器本地化、#145/#148 GitHub Release 自动创建修复、#147/#149 首访
  语言回归测试）、#150 vue 生态补丁升级、Jenkins host network MTU 修复（#153/#154）；版本
  0.80.9；entry `/assets/index-DLvfceph.js`、indexSha256 `96ab4858…438407`、createdAt
  2026-12-17T19:08:59.338Z；访问主机 15 版在盘，staging `--keep 5`；回滚目标
  `0.80.7-1c20684eb8f5`；tag `v0.80.9` 首次由 tag 流水线自动创建 GitHub Release；生产验证 PASS。
- **0.80.7/0.80.8 与 MTU 事故**：`v0.80.7`（`1c20684`）首次 tag 触发部署成功
  `0.80.7-1c20684eb8f5`（entry `/assets/index-CMEX0dZw.js`、indexSha256 `cfb22be9…029013`，
  回滚目标 `0.80.5-1de137848f84`），但 release job 缺 repo context（#145）手工补 Release；
  `v0.80.6` 流水线缺陷、`v0.80.8`（`c21e78b`）因 Jenkins host NIC MTU 1400 vs docker0 1500
  在 helper image build 失败（#153），均未部署且无 GitHub Release；#154 给 Jenkinsfile
  `docker build`/`docker run` 加 `--network host`；Jenkins 容器 eth0 MTU 1400 需临时
  `sudo nsenter ...` 设置且重启后必须重做，宿主永久 MTU 修复待做。

## 生产切流 0.80.10-c433f0b9d4a1（2026-12-18）
- **0.80.10-c433f0b9d4a1**：master `c433f0b9` 合并阶段交付 PR #165（17:21:54Z）；交付 #156–#161、
  #163 pnpm 12.30.1（`c0d5326`）、#164 `@sentry/*` 11.28.0（`cc47b0d`）、`8ef20bb` pnpm 文档 5 处与
  `08062b4` 出口 IP 排障 §3.8；版本 0.80.10；entry `/assets/index-BxCVMBwW.js`、
  indexSha256 `86872558…546e14`、createdAt 2026-12-18T17:42:24.392Z；访问主机十六版在盘、
  staging `--keep 5`；回滚目标 `0.80.9-197cb0430310`；tag `v0.80.10` → `c433f0b9`；GitHub Release
  `v0.80.10`（17:43:07Z，非草稿/非预发布）；Jenkins build #11 / publish run 50351188349 attempt 2 success。
- **出口 IP 事故**：首次发布 SSH 到 dogyun-hk 被拒——出口 IP `183.152.142.171`→`115.209.175.7`
  （`ipify` 报 212.87.194.248 是另一路径出口，非终端事实），`authorized_keys` 的 `restrict,from=`
  不匹配；只改 `from=`（密钥不变，备份 `authorized_keys.bak-1797615632`）后重跑成功。已知脆弱点：
  `from=` 仍为单个动态 IP；`docs/release.md` §3.8 记录诊断与恢复步骤。
- **#162（当时未合并）**：2026-12-19 22:04:47Z 已合并（`e322c60`），门禁真跑 lighthouse 13.9.0（见下节）。
- **文档**：记录 live release `0.80.10-c433f0b9d4a1`（README、operations、release、security）。
