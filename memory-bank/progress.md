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
| Production Deploy                 | 🚧 Partial (0.80.9-197cb0430310 live 2026-12-17) | 1.0.0          |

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
- **owner 侧完成**：org `ahogek`（Free 计划、无支付方式）；GitHub App 仅授权 `ctt-web` 仓库；项目
  `AhogeK_ctt-web`（公开）AutoScan 零配置 ⇒ 无 `SONAR_TOKEN`、无 CI/工作流改动、无 `sonar-project.properties`。
- **首轮分析**：63k LOC · 117 open issues（Overall code）· 重复率 8.9% · 覆盖率暂无数据 · 安全评级 C ·
  1 条分析 warning · 质量门禁未计算；推送自动分析，PR 新推送同跑。详见开发计划 P7.9。
- **剩余分诊（2026-12-16 复核）**：29 OPEN = 28 a11y（25 `Web:InputWithoutLabelCheck`、2 `Web:S6853`、
  1 `Web:S6845`，主要按 false positive 分诊）+ 1 `jssecurity:S8705`；新代码重复率 0.0%。

## 依赖收口 #70/#83 · master 同步 #86/#84（2026-12-16）
- **PR #83（`734160e`）**：`eslint-plugin-oxlint` `~1.97.0 → ~1.98.0`（devDependency，本地门禁绿，24h 门满足）。
- **PR #70（`af0d787`）**：`eslint-plugin-playwright` `2.12.2 → 2.12.3`（devDependency；等满 pnpm 内置
  `minimumReleaseAge` 24h 门，18:47Z 通过；本地门禁绿）。
- **PR #86（master `d2849dc`）**：master 只同步 develop 依赖清单（`package.json` + `pnpm-lock.yaml`）；
  master 全量 CI 绿 13m19s、SonarCloud 检查通过、`check-master-clean` 通过、与 develop 字节一致。
- **PR #84（master `d7dedd8`）**：`docs/dev-handbook.md` 补 SonarCloud AutoScan 说明；AutoScan 已在 PR/push 生效。
- **无生产重发布**：仅 devDependencies，bundle 未变。
- **Renovate 队列**：#72/#85 已合入 develop；#101/#102/#103 经 #116 精确 release-age allow-list 后合入（见下）。

## vue-router 解钉 5.7.1 · issue #77 关闭（2026-12-16）
- **PR #91（`d544fc8`）**：`vue-router` `5.4.0` → `5.7.1`；移除 Renovate hold 规则（回 vue ecosystem 组）；pnpm 12.29.0 见 #87。
- **根因/修法**：vue-router 5.5.0 将 scroll restoration 由内存 Map 改为 sessionStorage（同 URL reload 恢复滚动）；
  `e2e/landing/composition.spec.ts` 加 `loadFreshPage`（reload 前 `scrollTo(0,0)`，断言未改），已核实 reveal 渲染正确。
- **验证（PR head）**：frozen install · peers · type-check · unit 156 文件/1932 · lint · i18n · build · e2e 205 ✓。

## 依赖合并 #72/#85 · 依赖更新 #101–#103（2026-12-16）
- **PR #72（`d1da021`）**：`@lucide/vue` 1.91.0 → 1.92.0；**PR #85（`cd8ff39`）**：`tw-animate-css` 1.4.0 → 1.5.0；
  均 squash 合入 develop（10:26Z），门禁绿。
- **PR #101（`094cb6f`）**：`vue-i18n` 11.5.0 → 11.5.2、`vue-tsc` 3.4.1 → 3.4.2。
- **PR #102（`9a15171`）**：`vite-plus` 1.10.0 → 1.11.0（`vite-plus-core` 8.4.4000、`tsrs` 7.1.0-rc.5）。
- **PR #103（`c16d086`）**：`@lucide/vue` 1.92.0 → 1.93.0。三者 12:05–12:10Z 合入 develop。
- **外部 AGENTS.md 重构获多审阅者独立审查通过**（仓库外 `~/.omp/agent/AGENTS.md`）；
  ctt-web 的 `AGENTS.md` 未因此改动。

## 生产切流 0.80.0-51fa4cfeece9（2026-12-16）
- **0.80.0-51fa4cfeece9**：entry `/assets/index-B0lu7E9I.js`、`indexSha256 77c10ac1…1a7ba8`、createdAt
  2026-12-16T10:47:05.273Z；仅依赖升级（#72 `@lucide/vue` 1.92.0、#85 `tw-animate-css` 1.5.0），版本仍 0.80.0。
  八版在盘，回滚前驱 `0.80.0-c2e1c7a7308b`。

## 生产切流 0.80.1-881ab6ce9afa（2026-12-16）
- **0.80.1-881ab6ce9afa**：entry `/assets/index-6lFLg-xR.js`、`indexSha256 de7d297b…accfdf`、createdAt
  2026-12-16T11:20:38.339Z；九版在盘，回滚前驱 `0.80.0-51fa4cfeece9`。内容：版本 0.80.1、a11y 表单标签（#109）、
  脚本守卫与 Sonar 修复（#107）、仓库卫生（#108）、发布文档（#106）、master 同步（#110）。
- **SonarCloud UI 分诊**：19 个 OPEN 全部处置（Accept 12 / False positive 7；登记表已随 2026-12-16 SonarCloud 移除而删除）。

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

## 生产切流 0.80.3-1bc191a2a982（2026-12-16）
- **0.80.3-1bc191a2a982**：master `1bc191a` 合并 PR #132（阶段交付：SonarCloud 仅 master 工作流、
  重发验证 hCaptcha token、API key 2FA code、仪表盘降动效与 tooltip 转义、可访问密码显隐切换、
  文档刷新）；entry `/assets/index-sCrT7EV5.js`、`indexSha256 5fd59875…7526a9`、createdAt
  2026-12-16T15:19:00.979Z；访问主机 11 版在盘，staging `/srv/ctt-web` 按 `--keep 5` 保留最新
  5 版；回滚前驱 `0.80.1-4cc1008d71f8`；生产验证 PASS。
- **文档**：`5dd8956` 记录 live release `0.80.3-1bc191a2a982`（README、operations、release、security）。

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

## 生产切流 0.80.5-1de137848f84（2026-12-17）
- **0.80.5-1de137848f84**：master `1de1378` 合并阶段交付 PR #140（交付 develop PR #139
  DashboardFilters 自定义范围标签改用共享 `Label` 组件 + 组件测试）；版本 0.80.5；entry
  `/assets/index-DEQoIrak.js`、`indexSha256 c14e821d…61a6ea`、createdAt
  2026-12-16T20:48:59.167Z；访问主机 13 版在盘，staging `/srv/ctt-web` 按 `--keep 5` 保留最新 5 版；
  回滚目标 `0.80.4-6c9f1ccab679`；生产验证 PASS。
- **tag/Release**：annotated tag `v0.80.5` 打在部署 commit `1de1378`，GitHub Release 同名。
- **文档**：`99ac462` 记录 live release `0.80.5-1de137848f84`（README、operations、release、security）。

## 生产切流 0.80.4-6c9f1ccab679（2026-12-16）
- **0.80.4-6c9f1ccab679**：master `6c9f1cc` 合并阶段交付 PR #134（移除外部 SonarCloud 集成）与
  #137（RawKeyDialog 图标渲染与间距修复 + 组件测试）；entry `/assets/index-9efPTTK6.js`、
  `indexSha256 4edeb518…57a478`、createdAt 2026-12-16T20:12:16.147Z；访问主机 12 版在盘，
  staging `/srv/ctt-web` 按 `--keep 5` 保留最新 5 版；回滚前驱 `0.80.3-1bc191a2a982`；生产验证 PASS。
- **tag/Release**：annotated tag `v0.80.4` 打在部署 commit `6c9f1cc`，GitHub Release 同名。
- **RawKeyDialog / Label**：RawKeyDialog 补 `@lucide/vue` 图标导入并去重复 `mr-2`，补 3 条组件测试；
  #139（`2a36f0a`，develop）修复 DashboardFilters 自定义范围标签改用共享 `Label` 并补测试，
  已随 0.80.5 经 master PR #140 发布。
- **文档**：`0fd29a2` 记录 live release `0.80.4-6c9f1ccab679`（README、operations、release、security）。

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
  对门禁**惰性**。真正生效需 `@lhci/cli` → `0.18.0`（钉 13.9.0）—— **未完成**，截至 2026-12-19 无
  对应 PR。
- **门禁清单说谎已修**：AGENTS.md `126b21f` 把门禁条目改成 CI 实际执行的七项（`vp check` CI 不跑）。
  PR #160 合并前实测 `vp fmt --check .`：145 个格式命中 = 134 个 AI 目录文件 + 11 个会进 master 的产品
  文件（CI 的 format 从来只查 `src/`）。
- **配置侧也已修**：**PR #160（2026-12-18T16:40:50Z 合并，`49473f6`）** 把 CI format 步扩到全产品树、
  在 `vite.config.ts` 排除 `AGENT_ONLY_PATHS`、重排那 11 个产品文件 ⇒ `vp fmt --check .` 现 611 文件全绿。
- **checklist 核对命令假阴性已修**：AGENTS.md `6117d7c` 改用允许行首空白的正则，与
  `scripts/check-pr-hygiene.mjs` 的 `/^\s*[-*+]\s+\[\s\]/` 对齐（原 `grep -c '^- \[ \]'` 会漏掉 Renovate
  的 ` - [ ] <!-- rebase-check -->`）。Renovate PR 另有两个陷阱：fixed roles 必须补评论、rebase 框只能
  改写成陈述句，且合并前要当场重查未勾项。
- **发布现状**：生产 `0.80.9-197cb0430310`（2026-12-19 复核未变）；tag → Jenkins → 部署 → 验证 → 自动
  GitHub Release 的链路已实证（`v0.80.9`，publish run 50134254185 success）。**未完成**：宿主级 MTU 永久
  修复 —— 容器 eth0 1400 仍是运行时临时设置（重启回到 1500），恢复命令在 `docs/release.md` §2 item 3。

## 工具链
- [x] **依赖更新（三轮）** `vp update -L`：TS7 每轮回退 6.0.3；vite-plus 1.3.0→1.4.0（vitest pin 仍 5.0.5）·
  新 peers 警告 = `@opentelemetry/api`（上游声明滞后）⇒ workspace 有界规则 · 未改版本号 · 详见 techContext · `53fd376`。
- [x] **依赖更新 #101–#103**：vue-i18n 11.5.2、vue-tsc 3.4.2、vite-plus 1.11.0（vitest 5.1.2）、
  @lucide/vue 1.93.0；均已合入 develop 并随 0.80.1-4cc1008d71f8 发布。

## Backlog
- [ ] **统计页手机端（10-11 · v0.55.29 · 待评估）**：列表/过滤栏/时长✓；热力图 ⇒ 条带（锚今天/整年）；周时段/柱/时段 ⇒ 减负（条/线/2×2）；悬停片/点选 ⇒ 不出/可恢复；桌面零变化；验证 ✓。
