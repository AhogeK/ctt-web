# 2026-12-18 progress trim — 2026-12-16 dependency/vue-router rounds

Moved verbatim from `memory-bank/progress.md` to keep that file under 200 lines.
The current state and later dependency merges remain in `progress.md` and `techContext.md`.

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

## SonarQube Cloud 接入（2026-12-16 · P7.9 收口）
- **owner 侧完成**：org `ahogek`（Free 计划、无支付方式）；GitHub App 仅授权 `ctt-web` 仓库；项目
  `AhogeK_ctt-web`（公开）AutoScan 零配置 ⇒ 无 `SONAR_TOKEN`、无 CI/工作流改动、无 `sonar-project.properties`。
- **首轮分析**：63k LOC · 117 open issues（Overall code）· 重复率 8.9% · 覆盖率暂无数据 · 安全评级 C ·
  1 条分析 warning · 质量门禁未计算；推送自动分析，PR 新推送同跑。详见开发计划 P7.9。
- **剩余分诊（2026-12-16 复核）**：29 OPEN = 28 a11y（25 `Web:InputWithoutLabelCheck`、2 `Web:S6853`、
  1 `Web:S6845`，主要按 false positive 分诊）+ 1 `jssecurity:S8705`；新代码重复率 0.0%。
