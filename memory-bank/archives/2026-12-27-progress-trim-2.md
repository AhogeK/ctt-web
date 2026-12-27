# 2026-12-27 progress trim 2

Trimmed from `memory-bank/progress.md` to make room for the 0.80.18 live release record.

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
