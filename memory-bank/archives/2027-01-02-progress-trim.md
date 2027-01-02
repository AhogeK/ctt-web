# progress — trim (2027-01-02)

> 0.80.24 记录时从 `memory-bank/progress.md` 裁剪的原文（维持 200 行上限）；真值见
> `domains/release/references.md` §Publish log 与 `activeContext.md`。

## 生产切流 0.80.23-af6ac3377aeb（2027-01-01 UTC）
- **0.80.23-af6ac3377aeb（回滚目标）**：master `af6ac337` 合并阶段交付 PR #213
  （`release/stage-delivery-0823`），带入 #209 `reka-ui` 2.13.0→2.13.2、#210 `@lucide/vue`
  1.97.0→1.98.0、#212 / issue #211 dashboard preset 推断修复与 0.80.22 发布记录；develop 版本提交
  `387eaa3f`、docs(security) 表对齐 `6ffee564`。版本 0.80.23；entry `/assets/index-BfmYEMox.js`、
  indexSha256 `817dcc59a2d5f8bce515602b9dc7745a8ca5d45581ae4319692e5dc5b03b8957`、createdAt
  2027-01-01T14:10:18.367Z；访问主机现存 **29** 个 release 目录；回滚目标 `0.80.22-9ec52ce37e4e`
  完好（staging `--keep 5` 保留最新五个）；annotated tag `v0.80.23`（tag object `673a2d0f`）→
  `af6ac337`；PR #213 CI `53146064052` SUCCESS，PR hygiene `53146063940`/`53147789980` SUCCESS；
  master push CI `53147967547` SUCCESS（13:54:17Z→14:06:01Z，11m44s）；tag publish run `53149328190`
  SUCCESS（14:06:26Z→14:10:49Z，Jenkins build #26）；GitHub Release `v0.80.23` 非草稿非预发布
  （2027-01-01T14:10:46Z）；生产 `/` sha == indexSha256、entry 200、六个安全头齐全。
- **#212 / issue #211 preset 推断修复（merge `27957c1e`）**：`inferPreset` 窄优先会让 1 月全月
  `month==year`、3 月底 `90d==year` 碰撞；改 widest-first（`all > year > 90d > month`，`b56ef8d1`）。
- **测试夹具时区教训**：单元测试夹具时间用本地午夜在 DST 时区会漂移 → 用正午或固定 TZ；Mar 31 夹具
  从午夜改正午（`72bfdbd6`）。
- **Renovate 评审教训**：升级 PR 可能 force-push/重置 body，且可能带 rebase-check 未勾项 →
  评审看最终 head，合并前当场重查未勾项。
- **依赖更新**：`@lucide/vue` 1.98.0（#210，merge `f608ee68`）与 `reka-ui` 2.13.2（#209，merge
  `a689f2e4`）已随 0.80.23 上线。
- **文档**：README、docs/release.md §3.6/§4/§5、operations、security 与记忆由本轮 docs-memory lane
  两笔独立提交补齐（不属发布 lane）。
