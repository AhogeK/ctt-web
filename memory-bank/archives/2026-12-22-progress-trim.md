# Progress trim — CI 状态回源与依赖合并 #156/#157

> 2026-12-22 从 `memory-bank/progress.md` 移出（为 0.80.15 切流记录腾出 200 行上限）。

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
