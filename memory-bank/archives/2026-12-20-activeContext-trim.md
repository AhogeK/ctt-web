# activeContext archive — 2026-12-20 trim

原 `memory-bank/activeContext.md` 中 0.80.5/0.80.4/0.80.3/0.80.1 发布、tag 规则、Leaderboard、
PR hygiene、#101–#103 条目原文（裁剪前逐字）。

- **0.80.5 阶段交付 #140（develop #139）· 生产 0.80.5-1de137848f84（2026-12-17）**：master `1de1378`
  合并阶段交付 PR #140（交付 develop PR #139），修复 DashboardFilters 自定义范围标签改用共享
  `Label` 组件并补组件测试；版本 0.80.5；生产发布 `0.80.5-1de137848f84`，entry
  `/assets/index-DEQoIrak.js`、`indexSha256 c14e821d…61a6ea`、createdAt
  2026-12-16T20:48:59.167Z；访问主机 13 版在盘（staging `--keep 5` 保留最新 5 版），回滚目标
  `0.80.4-6c9f1ccab679`；已打 annotated tag `v0.80.5` 并建 GitHub Release（部署 commit `1de1378`）；
  生产验证 PASS。docs `99ac462` 记录线上版本。
- **0.80.4 阶段交付 #134/#137 · 生产 0.80.4-6c9f1ccab679（2026-12-16）**：master `6c9f1cc` 合并 PR #134
  （移除外部 SonarCloud 集成）与 #137（RawKeyDialog 图标/间距修复 + 组件测试）；生产发布
  `0.80.4-6c9f1ccab679`，entry `/assets/index-9efPTTK6.js`、`indexSha256 4edeb518…57a478`、
  createdAt 2026-12-16T20:12:16.147Z；访问主机 12 版在盘（staging `--keep 5` 保留最新 5 版），
  回滚前驱 `0.80.3-1bc191a2a982`；已打 annotated tag `v0.80.4` 并建 GitHub Release（部署 commit
  `6c9f1cc`）；生产验证 PASS。docs `0fd29a2` 记录线上版本。
- **RawKeyDialog 图标修复 · Label 修复（2026-12-16/17）**：RawKeyDialog 补 `@lucide/vue` 图标导入
  （AlertTriangle/Check/Copy）并去掉重复 `mr-2`（Button `gap-2` 已负责间距），补 3 条组件测试；
  已随 0.80.4 发布。#139（`2a36f0a`，develop）修复 DashboardFilters 自定义范围标签未导入共享
  `Label` 组件，补测试；该修复已随 0.80.5 发布（develop PR #139 → master 阶段交付 PR #140）。
- **发布 tag/Release 与分支规则（2026-12-17）**：`docs/release.md` §3.7 增加生产验证后在已部署 master
  commit 上打 annotated tag `v<version>`、推送并建同名 GitHub Release（含 notes）的步骤；tag/Release
  不可变，禁指向后续仅 CI/文档的 master commit。§2 item 7 明确 `master` 为稳定发布线，单活跃线不建
  长期 `release/<major>.<minor>`，仅并行维护旧线（hotfix/backport）时建并同样打 tag。AGENTS §6 同步；
  `v0.80.3` 已在 `1bc191a` 打 annotated tag 并建 GitHub Release。细节 → `domains/release/`。
- **0.80.3 阶段交付 #132 · 生产 0.80.3-1bc191a2a982（2026-12-16）**：master `1bc191a` 合并 PR #132
  （阶段交付：SonarCloud 仅 master 工作流、重发验证 hCaptcha token、API key 2FA code、仪表盘降动效与
  tooltip 转义、可访问密码显隐切换、版本 0.80.3 与文档刷新）；生产发布 `0.80.3-1bc191a2a982`，entry
  `/assets/index-sCrT7EV5.js`、`indexSha256 5fd59875…7526a9`、createdAt 2026-12-16T15:19:00.979Z；
  访问主机 11 版在盘（staging `/srv/ctt-web` 按 `--keep 5` 保留最新 5 版），回滚前驱
  `0.80.1-4cc1008d71f8`；生产验证 PASS。docs `5dd8956` 记录线上版本。
- **Leaderboard 领域沉淀 · issue #119（2026-12-16）**：决定为 `/leaderboard` 新建独立领域
  `memory-bank/domains/leaderboard/`（五件套：边界/基线/已知漂移、原则、场景、实践、引用）；捕获 7 维度 ×
  合法周期矩阵与页面策略（隐 GROWTH、STREAK/ACTIVE_DAYS 去 WEEK、ACTIVE_DAYS 默认 MONTH）、分数单位与
  `formatScore` 穷尽 switch、GROWTH 语义、非 GROWTH 排除 <=0 分、切榜占位/aria-busy、空榜/缩榜、语言目录、
  分页/自我跳转与路由陷阱。已更新 `index.yaml`、`domains/README.md`、`backend-contract` 归属指针；基线
  前端 v0.80.1 / 后端 v0.125.10。已知漂移仅源码注释仍称语言目录为全量词表（行为按默认仅成员榜）。
  未改源码/文档。
- **0.80.1 阶段交付 #117 · 生产 0.80.1-4cc1008d71f8（2026-12-16）**：master `4cc1008` 合并 PR #117
  （阶段交付：依赖升级、Renovate release-age 防护、PR hygiene guard）；生产发布
  `0.80.1-4cc1008d71f8`，entry `/assets/index-BoqE8YfM.js`、`indexSha256 00a93138…7acec9`、
  createdAt 2026-12-16T12:28:25.069Z；十版在盘，回滚前驱 `0.80.1-881ab6ce9afa` 保留；生产验证 PASS。
  首个由阶段交付 PR 发布的版本；docs `bb77de6` 记录线上版本，`b8a26fe` 对齐阶段交付流程。
- **PR hygiene guard · Renovate 配置 #114–#116（2026-12-16）**：#114 Renovate 描述性 PR 标题、
  assignee `AhogeK`、`minimumReleaseAge: "1 day"`、`internalChecksFilter: "strict"`；#115
  `.github/workflows/pr-hygiene.yml` 仅 master 阶段交付 PR + dispatch，`scripts/check-pr-hygiene.mjs`
  校验标题/四段正文/无未勾项/assignee/fixed roles，配套 AGENTS 与 dev-handbook 规则：固定
  implementer/reviewer 角色、worker 显式身份/不跨角色、不开 docs/memory-only PR、develop 增量 PR
  与 master 阶段交付 PR（不叫 sync）、依赖 release-age 精确 allow-list、系统时钟时间规则、owner
  sweep；#116 为 #101–#103 加精确 `minimumReleaseAgeExclude` allow-list。
- **依赖更新 #101–#103（2026-12-16）**：#101 `vue-i18n` 11.5.2/`vue-tsc` 3.4.2；#102
  `vite-plus` 1.11.0（`vite-plus-core` 8.4.4000、`tsrs` 7.1.0-rc.5）；#103 `@lucide/vue` 1.93.0；
  均合入 develop（12:05–12:10Z）。
