# progress trim — 2026-12-19

原文移出 `memory-bank/progress.md`（为 0.80.10 上线与出口 IP 事故记录腾出 200 行上限）。

## 生产切流 0.80.0-51fa4cfeece9（2026-12-16）
- **0.80.0-51fa4cfeece9**：entry `/assets/index-B0lu7E9I.js`、`indexSha256 77c10ac1…1a7ba8`、createdAt
  2026-12-16T10:47:05.273Z；仅依赖升级（#72 `@lucide/vue` 1.92.0、#85 `tw-animate-css` 1.5.0），版本仍 0.80.0。
  八版在盘，回滚前驱 `0.80.0-c2e1c7a7308b`。

## 生产切流 0.80.1-881ab6ce9afa（2026-12-16）
- **0.80.1-881ab6ce9afa**：entry `/assets/index-6lFLg-xR.js`、`indexSha256 de7d297b…accfdf`、createdAt
  2026-12-16T11:20:38.339Z；九版在盘，回滚前驱 `0.80.0-51fa4cfeece9`。内容：版本 0.80.1、a11y 表单标签（#109）、
  脚本守卫与 Sonar 修复（#107）、仓库卫生（#108）、发布文档（#106）、master 同步（#110）。
- **SonarCloud UI 分诊**：19 个 OPEN 全部处置（Accept 12 / False positive 7；登记表已随 2026-12-16 SonarCloud 移除而删除）。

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
