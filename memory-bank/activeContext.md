- **0.80.10 阶段交付 #165 · 生产 0.80.10-c433f0b9d4a1（2026-12-18）**：master `c433f0b9` 合并阶段交付
  PR #165（2026-12-18T17:21:54Z），交付 #156–#161、#163（pnpm 12.30.1，17:28:09Z 合入）、
  #164（`@sentry/*` 11.28.0，17:27:20Z 合入）、`8ef20bb`（pnpm 文档 5 处）与 `08062b4`（§3.8）；版本 0.80.10；
  生产 `0.80.10-c433f0b9d4a1`，commit `c433f0b9d4a10d75c55c183c541aad58b47b80b6`，entry
  `/assets/index-BxCVMBwW.js`，indexSha256 `86872558…546e14`，createdAt 2026-12-18T17:42:24.392Z；
  访问主机十六版在盘（staging `--keep 5`），回滚目标 `0.80.9-197cb0430310`；annotated tag `v0.80.10` →
  `c433f0b9`，GitHub Release `v0.80.10`（17:43:07Z，非草稿/非预发布）；publish run 50351188349
  attempt 2 success（Jenkins build #11）；生产验证 PASS。
- **出口 IP 事故与恢复（2026-12-18）**：首次 0.80.10 发布失败根因是构建机 SSH 到 `dogyun-hk` 的出口 IP 从
  `183.152.142.171` 变为 `115.209.175.7`（`ipify` 报 212.87.194.248 是另一路径出口，非终端事实），
  `/home/ctt-deploy/.ssh/authorized_keys` 的 `restrict,from=` 拒绝；Main 批准后只改 `from=`（密钥不变，
  备份 `authorized_keys.bak-1797615632`），重跑成功；恢复步骤见 `docs/release.md` §3.8（`08062b4`）。
  **已知脆弱点**：`from=` 仍是单个动态 IP，出口 IP 再变会再次被拒；固定 IP/CIDR/堡垒机未做。
- **依赖升级 #156/#157 合入 develop · 门禁清单与 checklist 命令修正（2026-12-18 UTC）**：两条 Renovate
  PR 于 2026-12-18T16:25Z（本地 2026-12-19 00:25）合入 develop —— #156 `@lucide/vue` 1.93.0→1.94.0
  （merge `774fe10`），评审核验图标面不变（`src/` 共 **62** 个标识：61 个运行时组件 + 1 个纯类型导出，
  **0 缺失**）、lockfile 只动 `@lucide/vue`（包数仍 2280）、无新传递依赖、发布清单与 1.93.0 仅差
  `version`；#157 `lighthouse` 13.8.0→13.9.0（merge `b959785`），上游 13.9.0 **无破坏性变更**条目
  （未删配置键 / CLI flag / audit id，`engines.node >=22.19` 不变），依赖差异全为传递依赖
  （`trace_engine 0.0.72`、`devtools-protocol`、`puppeteer-core 26.2.0`、`speedline-core 1.5.0`、
  `tldts-icann 7.6.9`）。
- **第二批依赖已合入（2026-12-18T16:58/17:05Z）**：#158 `@tanstack/vue-query` 5.108.7→5.108.8
  （merge `7635c3e`，`query-core` 同版；上游 `build/` 产物与 5.108.7 逐字节相同、仅 package.json
  版本不同、无新传递依赖）；#159 `vue-tsc` 3.4.2→3.4.3（merge `d910b86`，`@volar/*` 2.4.34）——
  细节 → `techContext.md`。
- **TS7 前置仍未满足（2026-12-18 复核）**：`@volar/typescript@2.4.34` 与 `@volar/language-service@2.4.34`
  的 peer 仍是 `typescript: <7`（pnpm-lock.yaml 已核）⇒ TypeScript 保持精确 6.0.3，不得声称 TS7 可用。
- **LHCI 0.18 待发布年龄门 · 未合并（2026-12-19 复核）**：PR #162（`chore/lhci-0.18`，head `50412c2`）把
  `@lhci/cli` 升到 0.18.0（钉 `lighthouse: 13.9.0`）让门禁真跑 13.9.0；已评审 APPROVE，但 0.18.0 发布于
  2026-12-17T23:13Z，pnpm 24h 发布年龄门到 2026-12-18T23:13Z；2026-12-19 复核仍 OPEN、mergedAt null
  ⇒ **未合并**；不绕过门、不改 `pnpm-workspace.yaml`（实现者已撤回自动加的 `minimumReleaseAgeExclude`）。
  门禁仍跑 13.8.0。
- **门禁清单说谎已修 · 清单与配置都已对齐 CI（2026-12-18）**：AGENTS.md 原把 `vp check` 列为门禁，但它恒红
  —— `vp check` 不带路径参数会扫全仓（含 `skills/`、`memory-bank/` 等 AI 目录），而 CI 的 format 步只查
  `src/`。PR #160 合并前的 develop 树实测 `pnpm exec vp fmt --check .`：**145 个格式命中 = 134 个 AI 目录
  文件 + 11 个会进 master 的产品文件**。AGENTS.md `126b21f`（2026-12-18T16:26Z）把门禁条目改成 CI 实际
  执行的七项并写明 `vp check` **CI 不跑**；**PR #160（2026-12-18T16:40:50Z 合并，`49473f6`）**把 CI
  format 步扩到全产品树、`vite.config.ts` 从 `scripts/check-master-clean.mjs` 导入 `AGENT_ONLY_PATHS`
  （单一事实源，fmt/lint 共用）、重排那 11 个产品文件 ⇒ `vp fmt --check .` 611 文件全绿；
  `vp check` 首次 exit 0（lint 584→585 未削弱）。
- **合并前 checklist 核对命令的假阴性已修（2026-12-18）**：`grep -c '^- \[ \]'` 只锚定行首，漏掉带行首
  空白的项（Renovate 生成的 ` - [ ] <!-- rebase-check -->`）⇒ 返回 0 而实际未清零。AGENTS.md `6117d7c`
  （2026-12-18T16:21Z）改为 `grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'`，与
  `scripts/check-pr-hygiene.mjs` 的判定式 `/^\s*[-*+]\s+\[\s\]/` 对齐。
- **Renovate PR 的流程陷阱（2026-12-18）**：① 缺 fixed roles 评论必须由 owner lane 在评论里补；
  ② rebase 框不能勾（勾成 `[x] <!-- rebase-check -->` 会触发 Renovate 重写分支），要改写为陈述句；
  ③ Renovate 重写 body 时多次把 ` - [ ] <!-- rebase-check -->` 加回（#158 出现过，Main 改回陈述句后
  未再变）⇒ 合并前当场跑 `grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'` 重查未勾项。
- **提交钩子单一链路（PR #161，`5acf3fd`，2026-12-18T16:57:09Z 合并）**：删掉 `vite.config.ts` 的死
  `staged: { '*': 'vp check --fix' }`（唯一消费者 `vp staged` 从未被调用），生效链路只剩
  `simple-git-hooks` → `pnpm lint-staged`；实测 `src/**` 仍拦（no-explicit-any red），AI 目录提交放行。
  本 clone 已把 `core.hooksPath` 从 `.vite-hooks/_` 清为未设置、删 `.vite-hooks/`、设
  `vp.hooks.disabled=true`（`.git/config`）；细节 → `domains/ai-workflow/practices.md`。
- **CPU 纪律（AGENTS.md `70feecb`，2026-12-18）**：重型本地门禁（`test:lighthouse` 4 profile×3 次含
  puppeteer Chrome、unit、e2e、build、type-check）用 `nice -n 10` 起步，同一时刻只跑一个、不并行重型
  lane；评审 Lighthouse 门禁变更优先便宜证据（require.resolve 版本、tarball 对比、diff、peers check），
  证据有缺口才本地重跑。事件：用户投诉 CPU 长时间 100% —— 长期 84% 是用户自己 Chrome 某 tab 的
  renderer（非我们），但当时我们的 Lighthouse 重跑也在吃多核，随后让评审停掉本地重跑。
- **生产与发布现状（2026-12-19 复核）**：生产 `0.80.10-c433f0b9d4a1`；tag → Jenkins → 部署 → 验证 →
  自动建 GitHub Release 链路继续实证。遗留：Jenkins 容器 eth0 MTU 1400 仍是运行时临时设置（宿主级永久修复
  **未做**，恢复命令 `docs/release.md` §2 item 3）；SSH `from=` 仍是单个动态 IP（已知脆弱点）。
- **0.80.9 阶段交付 #155 · 生产 0.80.9-197cb0430310（2026-12-17）**：master `197cb04` 合并阶段交付
  PR #155（交付 PR #154），将 0.80.8 产品树（#146/#151 日期选择器本地化、#145/#148 发布
  GitHub Release 修复、#147/#149 首访语言回归测试）、#150 vue 生态补丁升级与 Jenkins
  `--network host` MTU 修复一起发布；版本 0.80.9；生产 `0.80.9-197cb0430310`，commit
  `197cb04303102502a0b259df5f9ff32efe307c29`，entry `/assets/index-DLvfceph.js`，
  indexSha256 `96ab4858…438407`，createdAt 2026-12-17T19:08:59.338Z；访问主机 15 版在盘，
  staging `--keep 5`，回滚目标 `0.80.7-1c20684eb8f5`；tag `v0.80.9` 首次全自动完成部署与
  GitHub Release（publish run 50134254185 success）；生产验证 PASS。
- **0.80.6/0.80.7/0.80.8 发布流水线与 MTU 事故（2026-12-16/17）**：`v0.80.6`（`3efa456`）tag 触发
  首版流水线暴露重试/URL 缺陷，0.80.7（`1c20684`）修重试安全并首次成功部署
  `0.80.7-1c20684eb8f5`（entry `/assets/index-CMEX0dZw.js`、indexSha256
  `cfb22be9…029013`），但 release job 无 git checkout 造成 `gh release create` 失败（#145），
  0.80.7 Release 手工补建；#148 给 publish.yml 加 `GH_REPO` 与 `gh release view` 幂等检查。
  `v0.80.8`（`c21e78b`）因 MTU 失配在 Jenkins helper image build 失败（#153），未部署；
  修复 #154 给 Jenkinsfile `docker build`/`docker run` 加 `--network host`。
  **MTU 根因**：宿主 NIC `enp3s0` MTU 1400 vs `docker0` 1500，Jenkins 容器 git fetch/apt
  timeout；临时把容器 eth0 降到 1400：
  `sudo nsenter -t $(docker inspect -f '{{.State.Pid}}' jenkins-blueocean) -n ip link set dev eth0 mtu 1400`
  （容器重启后失效，必须重跑），宿主机级别永久修复仍待做。
- **#146/#147/#150/#151/#152/#153/#154/#155 结果（2026-12-17）**：#146 自定义日期范围改用
  `LocalizedDatePicker` 本地化（月/星期/日期格式/键盘/焦点/固定宽度，#151）随 #152 交付
  master（0.80.8 未部署，实际随 0.80.9 上线）；#147 审计无产品缺陷，由 #149 补单测与
  Playwright 首访语言回归（zh-TW/zh-Hans/en/空 languages/存储优先/首帧无英文闪烁）；#150
  升级 vue-router 5.7.2、pinia 4.1.1、@pinia/testing 2.0.3；#153 由 #154 修复，#155 把
  0.80.9 交付 master；docs/release.md 记录 Jenkins 容器 eth0 MTU 重启后需重设。
- **CI 状态回源与合并后 watcher 规则（2026-12-17）**：主 agent 在 CI 已过后仍据旧工具输出反复报告
  「CI still pending / waiting」，用户截图指出后才更正。AGENTS §5 与 `docs/dev-handbook.md` §4.10 新增：
  CI/PR/release/队列状态必须说话前当场重查并引用 UTC 时间戳与 run/PR id；合并 master 阶段交付 PR 后
  立即取 master push run id 并起后台 watcher 再交发布 lane（不等已合并 PR 的 PR-run checks）；lane
  只接收 run id/事件，不接收「等 CI 绿」轮询；用户报告状态立即回源核实并更正记录。
  `domains/ai-workflow/practices.md`、`principles.md` P1、`meta.md` 同步；公共 `~/.omp/agent/AGENTS.md`
  §6 加通用规则。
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
- **SonarCloud 剩余分诊 · 文档漂移修复（2026-12-16）**：29 OPEN（28 a11y label/tabindex
  主要按 false positive 分诊 + 1 `jssecurity:S8705`）；新代码重复率 0.0%；docs drift fix `b8a26fe` +
  live release `bb77de6`；生产验证 PASS。
- 早期 2026-12-16 依赖/Sonar/vue-router 原文 → `archives/2026-12-16-activeContext-trim-5.md`。

- 早期 0.80.0/0.80.1 切流原文 → `archives/2026-12-19-activeContext-trim.md`。

- **生产切流 0.80.0-c2e1c7a7308b · 依赖刷新 #75 · 文档同步 #73 与审计（2026-12-15/16）**：
  原文 → `archives/2026-12-16-activeContext-trim-3.md`。
- **生产发布 0.80.0 · PWA 上线（2026-12-15）**：`current` = `0.80.0-f8c72b5f9eb8`，entry
  `/assets/index-C_khcvCd.js`、`indexSha256 c2ba9d13…`；回滚目标 `0.79.3-4e2de7d00564` 在盘。内容：PWA（P7.9 ☑）、
  Sentry localhost 守卫（#60）、日额度 429 文案（#61）、Lighthouse 门稳定化（#65）、依赖五笔、master 同步（#69）。
  **PWA 边界**：`prompt` 更新、预缓存只含构建产物、无 runtime cache、denylist `/ctt-server` `/api` `/release.json`；
  已安装浏览器不会随回退降级（旧 release 无 `sw.js`），只能前滚或发 `VITE_PWA_SELF_DESTROY=1`（必须前缀
  `release.sh`、来自 current 未服务的 commit，发布后核对 `sw.js` ~608 B）；vhost 两个精确 location 各重复六头，
  宿主 `mime.types` 无 `webmanifest` ⇒ location 内 `default_type application/manifest+json`。
  **两条事故**：14 个 PR 带未勾项合并（AGENTS 已加合并前 `grep -c '^- \[ \]'` = 0）；Renovate 塞了发布 32 分钟的
  `eslint-plugin-playwright` 2.12.3，撞 pnpm 12 **内置** `minimumReleaseAge` ⇒ frozen install 红，回退 2.12.2（#68）。
  细节 → `domains/release/`、`domains/ai-workflow/`。
- 早期发布与流程原文（0.79.x、P7.7 切流、条款/资料页、Sonar 等价规则等）→
  `archives/2026-12-16-activeContext-trim-3.md` 与 `archives/2026-12-16-activeContext-trim-5.md`。
- **认证与登录演进（2026-11-01–2026-11-05 · v0.73.0–v0.78.0）**：2FA 登录/开启、登录步骤切换、
  通行密钥接入与第二步、请求失败兜底原文 → `archives/2026-12-16-activeContext-trim-4.md`。
- 验证（最近一次全量 **2026-12-16** PR #91；`check:i18n` 清 340 文件/1128 键 ✓）：单测 **1932**（156 文件）·
  E2E **205** · type-check / build / `pnpm lint` 零输出 ✓。

## Archived History

- `memory-bank/archives/2026-09-24-activeContext-trim.md` — 2026-09-19 → 2026-09-21 的逐轮细节（P1 · 账号删除 · Leaderboard ·
  知识库治理 · hero 动效 · 用户级技能）；耐久判断已回迁领域 ✓。
- `memory-bank/archives/2026-09-15-dashboard-era-archive.md` — v0.28 – v0.37 Dashboard 面板迭代。
- `memory-bank/archives/2026-09-10-activeContext-archive.md` — v0.16.14 → v0.34.0 完整时间线。
- `memory-bank/archives/2026-08-16-activeContext-archive.md` — v0.16.13 及更早（v0.8.x 起）。
- `memory-bank/archives/2026-09-29-activeContext-trim.md` — 2026-09-24 的两节（光标抖动 · 亮色 hover 对比度 ✓ 已结案）。
- `memory-bank/archives/2026-10-07-activeContext-trim.md` — 2026-09-26 的三节（暗色续改 3/4 · 按端口杀进程事故；规则已分别入 R31/R18 与领域 ✓）。
- `memory-bank/archives/2026-10-08-scroll-rounds-trim.md` — 滚动编排轮（v0.55.1–0.55.10）progress/activeContext
  两巨条原文（裁剪后条目已回链 ✓）。
- `memory-bank/archives/2026-10-28-activeContext-trim.md` — v0.67.1 → v0.69.0 的已定论条目（i18n 收口 · 依赖更新 · README 轮 ·
  落地页出场次序五轮与两个决定 · E2E 生产构建 · 减少动效 · 偏好页重设计 · 界面语言）逐字原文 ✓。
- `memory-bank/archives/2026-12-13-p7-dispatch-trim.md` — 2026-11-01/02 的 2FA 收尾与校验文案四轮（二维码、状态标识、
  设置页宽度、定义表、双重 Base32、Zod 原文、格式顺序）+ 十月收口，原文 ✓。
- `memory-bank/archives/2026-12-14-activeContext-trim.md` — 第六阶段 S4 / S4a / S4b、会话列表重做、两轴审查、
  批量撤销与收口复核原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim.md` — 全项目安全审查（v0.75.2–v0.76.0）与隐私/Cookie 说明原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-2.md` — 0.79.3 Sentry 验收与 0.79.1 发布原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-3.md` — 0.80.0 切流/依赖刷新 #75 与文档同步 #73 审计原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-4.md` — 2026-11 认证与登录演进（v0.73.0–v0.78.0）原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-5.md` — 2026-12-16 早期依赖/Sonar/vue-router 与
  0.79.x 发布、P7.7 切流、条款/资料页、旧门禁等原文 ✓。
- `memory-bank/archives/2026-12-17-ai-workflow-practices-trim.md` — 2026-10-02 测试/截图坑与 2026-09-30
  提交三坑原文（为 2026-12-17 CI 状态规则腾出 practices 200 行上限）✓。
- `memory-bank/archives/2026-12-19-activeContext-trim.md` — 0.80.0/0.80.1 早期切流与 0.80.10 交付前状态原文 ✓。
- 归档惯例：维持 200 行上限，溢出即裁剪 ✓。
