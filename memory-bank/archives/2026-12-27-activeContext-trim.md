# Archive: activeContext trim (2026-12-27)

原文保留：从 `memory-bank/activeContext.md` 裁剪出的发布轮次条目（0.80.13 / 0.80.12 / 0.80.9 阶段交付、
0.80.6–0.80.8 发布流水线与 MTU 事故、#146–#155 结果）。

裁剪原因：`activeContext.md` 保持 ≤200 行，时间线层只留最近状态（AGENTS §1.1、R24）。发布事实的
当前真值见 `memory-bank/domains/release/references.md`（live release 与历史轮次），发布流程与陷阱见
`memory-bank/domains/release/practices.md`。

## 0.80.13 阶段交付 #176 · 生产 0.80.13-a83e863def9e（2026-12-20 UTC）

master `a83e863` 合并阶段交付 PR #176（`release/vscode-copy-stage`），交付 #173（`lighthouse` 13.9.1
lockfile 更新）与 #175（VS Code 扩展文案，issue #174 关闭）；版本 0.80.13；生产
`0.80.13-a83e863def9e`，commit `a83e863def9e6880ba6abaa28ba403b8e86df3f8`，entry
`/assets/index-xRH_budv.js`，indexSha256
`08dd92522023b36513c242261e0a1c9ac352bd33218729fc31157bd82486d032`，createdAt
2026-12-20T08:01:46.641Z；访问主机十九版在盘（staging `--keep 5`），回滚目标
`0.80.12-9fff17017e7f`；annotated tag `v0.80.13` → `a83e863`；GitHub Release `v0.80.13`
（08:02:20Z，非草稿/非预发布）；自动流水线 tag → Jenkins → 部署 → 验证 → Release 全程成功：
master push CI `50598183832` SUCCESS、tag publish run `50599328713` SUCCESS；生产验证 PASS
（`release.json`、`index.html` sha256、entry 200 均核对）。

## 0.80.12 阶段交付 #172 · 生产 0.80.12-9fff17017e7f（2026-12-19 UTC）

master `9fff170` 合并阶段交付 PR #172（`release/stage-delivery-0812`，23:32:27Z 合并），交付 #169
（`@tanstack/vue-query` 5.108.9，运行时依赖，query-core 同版）、#170（vite-plus 1.11.1 /
vite-plus-core 8.4.4001）与文档更新（0.80.11 发布、Jenkins 启动脚本加固、pnpm pending-approval
说明）；版本 0.80.12；生产 `0.80.12-9fff17017e7f`，commit
`9fff17017e7f44a53d6f19008a953eb0ce8cccb0`，entry `/assets/index-DuHA4KIP.js`，indexSha256
`5bd6b2f3f5fad1aeab8079d6f92716ad1dda505ef3b32856c13044fbc75308c4`，createdAt
2026-12-19T23:48:21.000Z；访问主机十八版在盘（staging `--keep 5`），回滚目标
`0.80.11-8bc6da566c7b`；annotated tag `v0.80.12` → `9fff170`；GitHub Release `v0.80.12`
（23:49:05Z，非草稿/非预发布）；**全程无手工干预**（出口 IP 未变、Jenkins 容器权限与 MTU 均未
触发问题）；master push CI `50554221112` SUCCESS；tag publish run `50555585606` SUCCESS；
Jenkins build #14 SUCCESS；生产验证 PASS。

## 0.80.9 阶段交付 #155 · 生产 0.80.9-197cb0430310（2026-12-17）

master `197cb04` 合并阶段交付 PR #155（交付 PR #154），将 0.80.8 产品树（#146/#151 日期选择器本地化、
#145/#148 发布 GitHub Release 修复、#147/#149 首访语言回归测试）、#150 vue 生态补丁升级与 Jenkins
`--network host` MTU 修复一起发布；版本 0.80.9；生产 `0.80.9-197cb0430310`，commit
`197cb04303102502a0b259df5f9ff32efe307c29`，entry `/assets/index-DLvfceph.js`，
indexSha256 `96ab4858…438407`，createdAt 2026-12-17T19:08:59.338Z；访问主机 15 版在盘，
staging `--keep 5`，回滚目标 `0.80.7-1c20684eb8f5`；tag `v0.80.9` 首次全自动完成部署与
GitHub Release（publish run 50134254185 success）；生产验证 PASS。

## 0.80.6/0.80.7/0.80.8 发布流水线与 MTU 事故（2026-12-16/17）

`v0.80.6`（`3efa456`）tag 触发首版流水线暴露重试/URL 缺陷，0.80.7（`1c20684`）修重试安全并首次
成功部署 `0.80.7-1c20684eb8f5`（entry `/assets/index-CMEX0dZw.js`、indexSha256
`cfb22be9…029013`），但 release job 无 git checkout 造成 `gh release create` 失败（#145），
0.80.7 Release 手工补建；#148 给 publish.yml 加 `GH_REPO` 与 `gh release view` 幂等检查。
`v0.80.8`（`c21e78b`）因 MTU 失配在 Jenkins helper image build 失败（#153），未部署；
修复 #154 给 Jenkinsfile `docker build`/`docker run` 加 `--network host`。
**MTU 根因**：宿主 NIC `enp3s0` MTU 1400 vs `docker0` 1500，Jenkins 容器 git fetch/apt
timeout；临时把容器 eth0 降到 1400：
`sudo nsenter -t $(docker inspect -f '{{.State.Pid}}' jenkins-blueocean) -n ip link set dev eth0 mtu 1400`
（容器重启后失效，必须重跑），宿主机级别永久修复仍待做。

## #146/#147/#150/#151/#152/#153/#154/#155 结果（2026-12-17）

#146 自定义日期范围改用 `LocalizedDatePicker` 本地化（月/星期/日期格式/键盘/焦点/固定宽度，#151）
随 #152 交付 master（0.80.8 未部署，实际随 0.80.9 上线）；#147 审计无产品缺陷，由 #149 补单测与
Playwright 首访语言回归（zh-TW/zh-Hans/en/空 languages/存储优先/首帧无英文闪烁）；#150
升级 vue-router 5.7.2、pinia 4.1.1、@pinia/testing 2.0.3；#153 由 #154 修复，#155 把
0.80.9 交付 master；docs/release.md 记录 Jenkins 容器 eth0 MTU 重启后需重设。
