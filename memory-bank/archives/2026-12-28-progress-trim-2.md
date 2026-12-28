# 2026-12-28 progress trim (2)

裁剪自 `memory-bank/progress.md`，为 2026-12-28 的 0.80.19 / 0.80.20 两条发布记录腾出空间
（AGENTS §1.1、R24：`progress.md` 上限 200 行）。下面是逐字原文。

这些发布记录的真值仍在 `memory-bank/domains/release/references.md`（§Publish log、§What production
serves now）与 `memory-bank/domains/release/meta.md`（发布进度段落），本归档只是保底副本。

## 生产切流 0.80.14-bbf14d403a7c（2026-12-20 UTC）
- **0.80.14-bbf14d403a7c**：master `bbf14d4` 合并阶段交付 PR #179（`release/terms-110-stage`，
  2026-12-20T08:24:44Z 合并），交付 develop PR #178 的条款 1.1.0 法律镜像（merge `34983b8`，提交
  `ec4e4c8`）；版本 0.80.14；entry `/assets/index-Dy4gik2n.js`、indexSha256 `a411e49d…b054943d`、
  createdAt 2026-12-20T09:11:22.214Z；访问主机二十版在盘、staging `--keep 5`；回滚目标
  `0.80.13-a83e863def9e`；annotated tag `v0.80.14` → `bbf14d4`；GitHub Release `v0.80.14`
  （09:11:55Z，非草稿/非预发布）；master push CI `50601614111` SUCCESS、tag publish run
  `50605857534` SUCCESS；自动流水线全程无手工干预。
- **生产独立复核（09:13Z）**：`release.json` 与 commit `bbf14d4…` 一致；线上 `/` 的 sha256 =
  `a411e49d…b054943d`（等于 `indexSha256`）；entry `/assets/index-Dy4gik2n.js` 200
  `application/javascript`；`/` 200 且带六个安全头；`config/public` `termsVersion=1.1.0`。
- **条款 1.1.0 上线**：后端 ctt-server `0014abe0`（`ctt.terms.current-version: "1.1.0"`）先翻转生产，
  前端随后由 PR #178（develop `34983b8`）→ PR #179（master `bbf14d4`）→ 0.80.14 发布 1.1.0 文案；
  共享 "Editor Plugin" 覆盖 JetBrains 插件与 VS Code 扩展，第三方条款按提供方区分；旧会话走 403
  `AUTH_019` → `/auth/terms/accept`（API key 豁免）；**无数据迁移**；issue #177 可关闭。
- **发布顺序**：watcher 每 2 分钟轮询生产 `termsVersion`，确认后端翻转后才发布前端条款文案；反序会造成
  「前端 1.1.0 / 后端 1.0.0」错配（注册 `USER_008`、旧会话 `AUTH_019`）。
- **文档**：记录 live release `0.80.14-bbf14d403a7c`（README、operations、release、security），
  operations 的 public-config 样例改为 `termsVersion` 1.1.0（生产真值）。

## 生产切流 0.80.17-29344fbe1bf1（2026-12-25 UTC）
- **0.80.17-29344fbe1bf1**：master `29344fb` 合并阶段交付 PR #190（`release/stage-0817`），交付
  #188 `@lucide/vue` 1.95.0→1.96.0、#189 vite-plus 1.11.1→1.12.0 / vite-plus-core 8.4.4001→8.4.5000
  与 oxfmt 0.84.0 格式化，及文档更新；版本 0.80.17；entry `/assets/index-DheaAUsn.js`、
  indexSha256 `c84883e3…3a3e412`、createdAt 2026-12-25T05:09:35.162Z；访问主机二十三版在盘、
  staging `--keep 5`；回滚目标 `0.80.16-ad7bd801ec86`；annotated tag `v0.80.17` → `29344fb`；
  GitHub Release `v0.80.17`（Latest，非草稿/非预发布，05:10:15Z）；master push CI `51727797591`
  SUCCESS、tag publish run `51729404520` SUCCESS；自动流水线全程成功。
- **文档**：记录 live release `0.80.17-29344fbe1bf1`（README、operations、release、security）。

## 生产切流 0.80.16-ad7bd801ec86（2026-12-23 UTC）
- **0.80.16-ad7bd801ec86**：master `ad7bd80` 合并阶段交付 PR #187（`release/stage-0816`），交付
  #184 `vue-i18n` 11.5.2→11.5.3、#185 `@sentry/vue`/`@sentry/vite-plugin` 11.28.0→11.29.0、
  #186 `@lucide/vue` 1.94.0→1.95.0 及文档更新；版本 0.80.16；entry `/assets/index-BX3fnAnA.js`、
  indexSha256 `f08fdc90…8d06297`、createdAt 2026-12-23T11:32:54.585Z；访问主机二十二版在盘、
  staging `--keep 5`；回滚目标 `0.80.15-daade341c471`；annotated tag `v0.80.16` → `ad7bd80`；
  GitHub Release `v0.80.16`（Latest，非草稿/非预发布）；master push CI `51319164373` SUCCESS、
  tag publish run `51321638418` SUCCESS；自动流水线全程成功。
- **文档**：记录 live release `0.80.16-ad7bd801ec86`（README、operations、release、security）。
