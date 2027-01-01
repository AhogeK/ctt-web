# 2027-01-01 progress trim (0.80.18 / 0.80.19 / 0.80.20 original)

## 生产切流 0.80.18-d18f9809307b（2026-12-27 UTC）
- **0.80.18-d18f9809307b**：master `d18f980` 合并阶段交付 PR #197（`release/stage-delivery-0818`），
  带入 #191 `vue-i18n` 11.6.0 + `vue-router` 5.7.7、#192 `pnpm` 12.31.0、#193 `reka-ui` 2.13.0、
  #194 `@tanstack/vue-query` 5.108.10、#195 `vue-tsc` 3.4.5、#196 `reka-ui` 2.13.1 及文档；#193
  评审条件由 CI `52123292111`（全量 e2e + Lighthouse 绿）满足。版本 0.80.18；entry
  `/assets/index-B6rQjm9D.js`、indexSha256 `1f681b91…76cc7`、createdAt 2026-12-27T15:13:34.758Z；
  访问主机二十四版在盘、staging `--keep 5`；回滚目标 `0.80.17-29344fbe1bf1`（访问主机与构建主机均完好）；
  annotated tag `v0.80.18`（tag object `d2eb8dc5`）→ `d18f980`；GitHub Release `v0.80.18` 非草稿/非预发布
  （publishedAt 2026-12-27T15:14:20Z）；master push CI `52125499753` SUCCESS（首次验证 Sentry sourcemap
  上传成功）、publish run `52127260119` SUCCESS（Jenkins #21）；生产验证 PASS。
- **文档**：记录 live release `0.80.18-d18f9809307b`（README、operations、release、security）。

## 生产切流 0.80.19-539da5728111 与 0.80.20-a1aad4b3c524（2026-12-28 UTC）
- **0.80.19-539da5728111**：master `539da57` 合并阶段交付 PR #200
  （`539da572811136ade30a157bbb35fbfbc6d8ac86`），带入 #198 `vue-i18n` 11.7.0 与文档跟进；版本 0.80.19；
  entry `/assets/index-DMbh7yGg.js`、indexSha256 `79b99739…4cff`、createdAt 2026-12-28T11:53:02Z；
  annotated tag `v0.80.19`（tag object `4e5677a7`）→ `539da57`；master push CI `52286806546` SUCCESS
  （13m19s）；tag publish run `52288967572` SUCCESS（2m54s，Jenkins build #22）；GitHub Release
  `v0.80.19`（Latest，非草稿/非预发布，2026-12-28T11:53:40Z）。**#193 评审的绿跑前置条件由 CI
  `52286806546` 满足**（master 阶段交付 PR 在含 reka-ui 2.13.1 的树上跑绿全量 e2e + Lighthouse）。
- **0.80.20-a1aad4b3c524**：master `a1aad4b` 合并阶段交付 PR #201
  （`a1aad4b3c524a40e05b7f773fc2e85a992f27605`），带入 #199 `@tanstack/vue-query` 5.108.11 与 0.80.19 的
  发布记录（`4faecd2`）；版本 0.80.20；entry `/assets/index-CL1AzTo_.js`、indexSha256
  `b9cc0585…e58f9`、createdAt 2026-12-28T12:31:45.676Z；annotated tag `v0.80.20`（tag object
  `934ea71c`）→ `a1aad4b`；master push CI `52292753211` SUCCESS（12m46s）；tag publish run `52294941063`
  SUCCESS（12:28:02Z→12:32:19Z，Jenkins build #23）；GitHub Release `v0.80.20`（非草稿/非预发布，
  2026-12-28T12:32:17Z，notes 含 deployed commit / release id / indexSha256 / 六头结论）；访问主机现存
  **26** 个 release 目录；回滚目标 `0.80.19-539da5728111` 完好；线上 `release.json` 复核 = version
  0.80.20 / commit `a1aad4b3c524` / entry `/assets/index-CL1AzTo_.js`。
- **阶段交付 PR #201 在 develop 侧的内容**：版本 bump `bb3f803`（仅 `package.json` 的 version 行）+
  `4faecd2`（0.80.19 发布记录，仅 `docs/release.md`）+ `pnpm-lock.yaml`（vue-query 5.108.11）；评审
  APPROVE（head `ec3d5a25`，638 文件与 develop 过滤后 blob 全等）。
- **发布记录表由下一次阶段交付补**：0.80.20 这次交付补的是 0.80.19 那行 —— §3.6 发布表 + §4 回滚链 +
  §5「盘上 release 数」（24→25）；**发布 lane 不得改 `docs/release.md`** —— 规则见
  `domains/release/practices.md` §发布记录表的补齐节奏。
- **流程复发史（发布 lane 的轮询交接）**：0.80.19 的发布 lane 在 master push CI 仍 `in_progress` 时起了
  后台轮询就结束回合，没人继续推进 tag 与部署；由此定出规则 → `domains/ai-workflow/practices.md`
  §CI 状态、合并后 watcher 与发布 lane 的轮询交接。
