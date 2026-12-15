# progress trim — 2026-12-16（三）

`progress.md` 为容纳 SonarQube Cloud 接入条目而移出的一节原文。

## 表单校验文案（2026-11-02 · v0.74.1）
- 登录第二步空提交露出 `Invalid input: expected string, received undefined`：`z.string()` 基类型先于 `.min()` 跑，
  未触碰的字段是 `undefined` ⇒ 基类型失败、消息是 Zod 英文原文（与界面语言无关）✓。
- 修法：基类型与最小长度各写一次惰性消息；覆盖密码、2FA 码、确认密码、显示名、作用域、同意条款、API Key 名称、删除账号 ✓。
- 类级测试 `src/lib/schemas/__tests__/form-messages.test.ts` 守住"表单 schema 不得回退到 Zod 原文"（已证明会红）✓；
  同时把 `SetPasswordDialog.form.test` 里"断言出现 Invalid input"的错误预期改成词条句子 ✓。
- 审查补齐：`LoginForm` 邮箱文案改为惰性（切语言后消息跟随，单测比对两次提交 + 登录页 E2E 覆盖）；删除账号确认邮箱补基类型消息；
  `docs/dev-handbook.md` 与 `domains/i18n/practices.md` 的示例纠正为"基类型 + 规则各写一次" ✓。
- 邮箱文案顺序：格式检查不再替空值回答（注册 / 找回密码 / 登录 / 改邮箱四个字段改 `.pipe` 写法），两条旧断言改真；
  删除账号对话框补空提交单测（密码 / 确认邮箱两支）✓。
- 全量：单测 **1735** · E2E **185**（含 2FA 中英空提交、登录页跨语言空提交）✓。
