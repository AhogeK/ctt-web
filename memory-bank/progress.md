# Progress: ctt-web
## Milestone Overview

| Milestone                         | Status      | Target Version |
| --------------------------------- | ----------- | -------------- |
| Project Scaffold                  | ✅ Complete | 0.1.0          |
| Router Architecture               | ✅ Complete | 0.2.0-beta.2   |
| Layout System                     | ✅ Complete | 0.2.0-beta.3   |
| Auth Module                       | ✅ Complete | 0.3.0-beta.1   |
| Lazy Loading + Chunk Optimization | ✅ Complete | 0.4.0-beta.2   |
| GitHub OAuth                      | ✅ Complete | 0.8.3          |
| hCaptcha Integration              | ✅ Complete | 0.7.6          |
| Terms Acceptance                  | ✅ Complete | 0.7.0          |
| Set Password                      | ✅ Complete | 0.10.0         |
| CSRF Protection                   | ✅ Complete | 0.10.2         |
| API Key Management                | ✅ Complete | 0.16.0         |
| Device Management                 | ✅ Complete | 0.18.3         |
| Dashboard (框架 + 面板迭代)       | ✅ Complete | 0.58.0         |
| Achievements (奖杯系统)           | ✅ Complete | 0.42.0         |
| Leaderboard                       | ✅ Complete | 0.41.0         |
| Landing Page (P1–P4 交付：基元 / hero / 演示 / 收口三区) | ✅ Complete (P1–P4) · P5–P6 待做 | 0.54.0 |
| README / docs refresh | ✅ Complete (2026-10-27 · `5a19822`) | 0.67.0 |
| AuthLayout 展示面板 (指针光/3D)   | ✅ Complete | 0.51.0         |
| Settings                          | ✅ Complete (profile/security/devices/preferences/api-keys) | 1.0.0 |
| Interface Language (zh/en)        | ✅ Complete (2026-10-27 · v0.67.1) | 1.0.0 |
| E2E Test Coverage                 | 🚧 Partial  | 1.0.0          |
| Production Deploy                 | 🚧 Partial (0.80.11-8bc6da566c7b live 2026-12-19) | 1.0.0          |

## E2E Coverage

- [x] **v0.42.2 (2026-09-14)** 成就页与排行榜页补 E2E（此前零覆盖）：真实路由/query/DOM，每条**注入缺陷验证可证伪**；
  几何用 `getBoundingClientRect` 反算（jsdom `getBBox()` 全 0）。chromium 75/75。

## 第六阶段 S4b：账号与安全的界面（2026-10-28 · 随 v0.71.0 发布）
- 原文 → `archives/2026-12-16-progress-trim-4.md`。

## 认证与登录演进（2026-11-01–2026-11-05 · v0.73.0–v0.78.0）
- 原文 → `archives/2026-12-16-progress-trim-6.md`。

## P7 工程化（2026-12-13 起）与 0.78.3–0.80.0 发布
- 原文 → `archives/2026-12-16-progress-trim-7.md`。

## 生产 0.80.0 切流与文档同步（2026-12-15/16）
- 原文 → `archives/2026-12-16-progress-trim-5.md`。

## SonarQube Cloud 接入（2026-12-16 · P7.9 收口）
- 原文 → `archives/2026-12-18-progress-trim.md`。

## 依赖收口 #70/#83 · master 同步 #86/#84（2026-12-16）
- 原文 → `archives/2026-12-18-progress-trim.md`。

## vue-router 解钉 5.7.1 · issue #77 关闭（2026-12-16）
- 原文 → `archives/2026-12-18-progress-trim.md`。

## 依赖合并 #72/#85 · 依赖更新 #101–#103（2026-12-16）
- **PR #72（`d1da021`）**：`@lucide/vue` 1.91.0 → 1.92.0；**PR #85（`cd8ff39`）**：`tw-animate-css` 1.4.0 → 1.5.0；
  均 squash 合入 develop（10:26Z），门禁绿。
- **PR #101（`094cb6f`）**：`vue-i18n` 11.5.0 → 11.5.2、`vue-tsc` 3.4.1 → 3.4.2。
- **PR #102（`9a15171`）**：`vite-plus` 1.10.0 → 1.11.0（`vite-plus-core` 8.4.4000、`tsrs` 7.1.0-rc.5）。
- **PR #103（`c16d086`）**：`@lucide/vue` 1.92.0 → 1.93.0。三者 12:05–12:10Z 合入 develop。
- **外部 AGENTS.md 重构获多审阅者独立审查通过**（仓库外 `~/.omp/agent/AGENTS.md`）；
  ctt-web 的 `AGENTS.md` 未因此改动。

- 0.80.0/0.80.1 早期切流原文 → `archives/2026-12-19-progress-trim.md`。

## 生产切流 0.80.1-4cc1008d71f8（2026-12-16）
- **0.80.1-4cc1008d71f8**：master `4cc1008` 合并 PR #117（阶段交付：依赖升级、Renovate release-age
  防护、PR hygiene guard）；entry `/assets/index-BoqE8YfM.js`、`indexSha256 00a93138…7acec9`、createdAt
  2026-12-16T12:28:25.069Z；十版在盘，回滚前驱 `0.80.1-881ab6ce9afa` 保留；生产验证 PASS。
- **文档**：`b8a26fe` 对齐阶段交付流程；`bb77de6` 记录 live release `0.80.1-4cc1008d71f8`。
- **PR hygiene guard / Renovate（#114–#116）**：#114 描述性 PR 标题 + assignee AhogeK +
  `minimumReleaseAge: "1 day"` + `internalChecksFilter: "strict"`；#115 `.github/workflows/pr-hygiene.yml`
  仅 master 阶段交付 PR + dispatch，`scripts/check-pr-hygiene.mjs` 校验标题/四段正文/无未勾项/assignee/
  fixed roles，并落 AGENTS/dev-handbook 规则（固定 implementer/reviewer、worker 身份不跨角色、不开
  docs/memory-only PR、develop 增量 vs master 阶段交付 PR、release-age 精确 allow-list、系统时钟、
  owner sweep）；#116 加精确 `minimumReleaseAgeExclude` allow-list。
- **SonarCloud 剩余**：29 OPEN（28 a11y label/tabindex 主要 false positive + 1 `jssecurity:S8705`）；
  新代码重复率 0.0%。

- 0.80.3 切流原文 → `archives/2026-12-20-progress-trim.md`。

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
- **#169/#170 只合 develop**：`@tanstack/vue-query` 5.108.9（`745fd0c`）、vite-plus 1.11.1 /
  vite-plus-core 8.4.4001（`4a4ccd9`）22:49Z 合入 develop，在 0.80.11 之后、未上 master；运行时依赖
  vue-query 5.108.9 需下一次阶段交付发布。
- **pnpm pending-approval 决策**：`vue-router` 5.7.6 tarball 带 `skills/`，pnpm 12.11+ 安装提示
  "Packages awaiting approval"（`qrcode.vue` 本就如此）；exit 0、lockfile 不变、无 CI 影响 ⇒ 保持现状，
  不跑 `pnpm approve`（会改 tracked `pnpm-workspace.yaml` 并建 symlink）；记入 dev-handbook §4.7。
- **文档**：记录 live release `0.80.11-8bc6da566c7b`（README、operations、release、security）。

- 0.80.5/0.80.4 切流原文 → `archives/2026-12-19-progress-trim.md`、`2026-12-20-progress-trim.md`。

## 发布 tag/Release 与 release 分支策略（2026-12-17）
- **规则**：生产验收通过后在产出已部署产物的确切 master commit 上打 annotated tag
  `v<package.json version>` 并推送，再建同名 GitHub Release（含 release notes）；tag/Release 不可变；
  tag 不得指向后续仅 CI/文档的 master commit。
- **分支**：`master` 是稳定发布线；单活跃线不建长期 `release/<major>.<minor>`；仅并行维护旧版本线
  （hotfix/backport）时建发布分支并在该分支打 tag。落点：`docs/release.md` §2 item 7 / §3.7、AGENTS §6、
  `domains/release/`；首个 tag 为 `v0.80.3`（`1bc191a`）。

## Leaderboard 领域沉淀（issue #119 · 2026-12-16）
- **决定**：创建 `memory-bank/domains/leaderboard/` 独立领域，承接排行榜页面策略、单位/格式化、GROWTH 语义、
  零分排除、占位加载、语言榜、分页/跳转、路由与 E2E 夹具知识；`backend-contract` 只保留端点指针。
- **基线**：前端 `ctt-web` v0.80.1（vue-router 5.7.1）、后端 `ctt-server` v0.125.10（2026-12-16 回源）。
- **已更新**：`memory-bank/index.yaml`、`domains/README.md`、`backend-contract/{meta,references}.md`、
  `activeContext.md`、`progress.md`；未改源码/文档。

## CI 状态回源与合并后 watcher 规则（2026-12-17）
- **事故**：CI 已通过，主 agent 仍据旧工具输出反复报告「CI still pending / waiting」；用户截图后才更正。
- **根因**：状态陈述复述旧输出未当场回源；合并后等 PR-run 而非 master push run；lane 收到「等 CI 绿」
  轮询而非 run id；用户报告状态时用缓存输出争辩。
- **落点**：`AGENTS.md` §5、`docs/dev-handbook.md` §4.10、`domains/ai-workflow/{practices,principles,meta}.md`、
  公共 `~/.omp/agent/AGENTS.md` §6；等待只引用具体 run id（`gh run list --branch master --limit 1 ...`）。

## 依赖合并 #156/#157 与门禁清单修正（2026-12-18 UTC）
- **#156 `@lucide/vue` 1.93.0→1.94.0**（merge `774fe10`，2026-12-18T16:25Z）：图标面不变（62 个标识 =
  61 运行时组件 + 1 纯类型导出，0 缺失）、无新传递依赖、发布清单与 1.93.0 仅差 `version`；本地门禁全绿
  （frozen install / peers / type-check / build / unit 2006 / lint / check:i18n / format:check）。
- **#157 `lighthouse` 13.8.0→13.9.0**（merge `b959785`，同上）：上游 13.9.0 无破坏性变更条目，依赖差异
  全为传递依赖；但 **`@lhci/cli@0.17.0` 精确钉 `lighthouse: 13.8.0`**，CI 门禁仍跑 13.8.0 ⇒ 直接升级
  对门禁**惰性**。真正生效需 `@lhci/cli` → `0.18.0`（钉 13.9.0）—— 当时未完成；#162 已于
  2026-12-19 合并（见「生产切流 0.80.11」）。
- **门禁清单说谎已修**：AGENTS.md `126b21f` 列 CI 七项（`vp check` CI 不跑）；#160 前实测 145 命中 =
  134 AI 目录 + 11 产品文件；PR #160（`49473f6`）已修配置，见下节。
- **checklist 核对命令假阴性已修**：AGENTS.md `6117d7c` 用允许行首空白的正则对齐 hygiene 脚本
  （原 `grep -c '^- \[ \]'` 漏 Renovate 的 ` - [ ] <!-- rebase-check -->`）。Renovate PR：fixed roles 补评论、
  rebase 框改写陈述句，合并前当场重查。

## 第二批合并、钩子与 CPU 纪律（2026-12-18 UTC）
- **#158/#159 已合入 develop**：`@tanstack/vue-query` 5.108.7→5.108.8（`7635c3e`，`query-core` 同版，
  上游 `build/` 逐字节相同、只有 package.json 版本不同、无新传递依赖）；`vue-tsc` 3.4.2→3.4.3
  （`d910b86`，`@volar/*` 2.4.34）。**TS7 前置仍未满足**：两包 peer 仍 `typescript: <7`，TS 精确 6.0.3。
- **#160 已合入**（`49473f6`，16:40Z）：CI format 改成 `vp fmt --check .`（611 文件），`vite.config.ts`
  从 `scripts/check-master-clean.mjs` 导入 `AGENT_ONLY_PATHS` 供 fmt/lint 共用，11 个产品文件纯格式修正；
  `vp check` 首次 exit 0，lint 覆盖 584→585 未削弱。
- **#161 已合入**（`5acf3fd`，16:57Z）：删除死 `staged` 配置；生效链路只剩 `simple-git-hooks` →
  `pnpm lint-staged`（`src/**` 仍拦、AI 目录放行）。本 clone `core.hooksPath` 清为未设置、删
  `.vite-hooks/`、设 `vp.hooks.disabled=true`。
- **#162 已完成**：2026-12-19 22:04:47Z 合并（`e322c60`），门禁真跑 lighthouse 13.9.0（见「生产切流
  0.80.11」）。
- **Renovate body 反复恢复 rebase 框**（#158 出现，Main 改回陈述句后未再变）：合并前当场跑
  `grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'` 重查。
- **CPU 纪律（AGENTS.md `70feecb`）**：重型门禁（`test:lighthouse` 4 profile×3 含 puppeteer、unit/e2e/
  build/type-check）用 `nice -n 10` 起步，同一时刻只跑一个、不并行；评审 Lighthouse 变更优先便宜证据
  （require.resolve 版本、tarball 对比、diff、peers check），缺口才本地重跑。事件：用户投诉 CPU 100%，
  长期 84% 是用户 Chrome tab renderer（非我们），但我们的 Lighthouse 重跑也在吃多核，随后停掉。
- **0.80.10 阶段交付已完成**：PR #165 已合并并由 tag `v0.80.10` 发布（见「生产切流 0.80.10」）。
- **0.80.11 阶段交付已完成**：PR #171 已合并并由 tag `v0.80.11` 发布（见「生产切流 0.80.11」）。

## 工具链
- [x] **依赖更新（三轮）** `vp update -L`：TS7 每轮回退 6.0.3；vite-plus 1.3.0→1.4.0（vitest pin 仍 5.0.5）·
  新 peers 警告 = `@opentelemetry/api`（上游声明滞后）⇒ workspace 有界规则 · 未改版本号 · 详见 techContext · `53fd376`。
- [x] **依赖更新 #101–#103**：vue-i18n 11.5.2、vue-tsc 3.4.2、vite-plus 1.11.0（vitest 5.1.2）、
  @lucide/vue 1.93.0；均已合入 develop 并随 0.80.1-4cc1008d71f8 发布。

## Backlog
- [ ] **统计页手机端（10-11 · v0.55.29 · 待评估）**：列表/过滤栏/时长✓；热力图 ⇒ 条带（锚今天/整年）；周时段/柱/时段 ⇒ 减负（条/线/2×2）；悬停片/点选 ⇒ 不出/可恢复；桌面零变化；验证 ✓。
