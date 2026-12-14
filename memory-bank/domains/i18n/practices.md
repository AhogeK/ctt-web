# i18n — practices

## 迁移一个组件的标准动作

1. 枚举该文件的字面量（模板属性 + 脚本内字符串），按界面分组起键：`auth.login.*`、
   `settings.preferences.*` 这类"区域.页面.部件"的层级。
2. **同一次编辑**里写两份词条：`en.ts` 逐字复制原英文，`zh-CN.ts` 写中文译法。
3. 组件改用 `t('…')`；带参数的用命名插值（`{name}`），不要拼字符串。
4. 该批验证：`pnpm test:unit --run <目录>` → `pnpm check:i18n` → `pnpm type-check` →
   `pnpm build` → `pnpm lint`。
5. 再按同一批提交（一批一笔），不跨批攒提交。

## 陷阱：`@` 与 `|` 是 vue-i18n 的语法

词条里出现裸 `@` 会被当成"链接消息"，裸 `|` 会被当成复数分隔符。一个写错的值会让**整个
词条包解析失败**，组件一挂载就抛 `Invalid linked format` —— 表现是页面空白/报错，而不是
那一句显示不对。

- 正确写法：`you{'@'}example.com`（字面量插值）
- 邮箱占位符、含 `@` 的示例文本都要这样写
- 检查手段：单测会立刻炸（登录表单那次就是被 10 个用例抓到）

## 译文按目标语言重写，源文案先过事实关

词条不是字符串替换：先读英文想表达的事实，再用中文的说话方式写出来。

- **源文案与事实不符 ⇒ 先改英文**。实例：示例数据说明原文是 “Sample figures from a pretend
  week”，但示例覆盖了一整年热力图 + 两天的会话，「一周」是错的；英文改为 “Example data — not a
  real account.”，中文「以下为示例数据，并非真实账号。」。
- **避免逐词搬词序**：`五小时周` / `两周连续` 这类是英文词序直译，中文应写成「单周编码 5 小时」
  「连续编码 14 天」。
- **用词取本义**：figures 是「数据」不是「数字」；ladder 在中文里说「阶梯」但配合“递进”更自然。
- 判断标准：一个没看过英文的中文用户读这句话，会不会觉得别扭。

## 模块级代码的词条

`defineComponent` 之外的 Zod schema、字段表、常量数组在模块加载时求值，拿不到 `useI18n`。写法：

```ts
const t = (key: string) => i18n.global.t(key)   // declared above the schemas

z
  .string({ error: () => t('auth.validation.passwordRequired') })
  .min(1, { error: () => t('auth.validation.passwordRequired') })
```

四条要求：

1. `const t = …` **声明在 schema 之前**（`const` 不提升，反过来 TS2448 且运行期抛错）。
2. 校验文案用 **`error: () => t(…)` 惰性求值**，不要直接写成 `t(…)` 的返回值 —— 后者在模块加载时
   就固定成当时的语言，切换语言后校验消息仍是旧语言。Zod 4 在每次解析时调用该函数，所以惰性写法的
   消息（以及随后重新校验产生的消息）都跟随当前语言。
3. **基类型也要带消息**：用户没碰过字段时值是 `undefined`，`z.string()` / `z.boolean()` / `z.array()`
   这些基类型先于 `.min()` 执行 ⇒ 界面露出 Zod 自己的英文原文（`Invalid input: expected string,
   received undefined`），与界面语言无关。所以 `z.string({ error: () => t(…) })` 与 `.min(1, { error: … })`
   各写一次；**别只靠 `initialValues` 兜**。`src/lib/schemas/__tests__/form-messages.test.ts` 守着这条。
4. **格式检查不得替空值回答**：`z.email({ error: 格式 })` 在 `.min(1)` 之前执行 ⇒ 空邮箱会说"格式不对" ✗。
   写成 `.string({ error: 必填 }).min(1, { error: 必填 }).pipe(z.email({ error: 格式 }))`，空值得到必填、非空才谈格式 ✓。

## 条款正文随语言切换

`src/features/auth/content/index.ts` 按当前语言返回 `terms-en` 或 `terms-zh`（`computed`），
`TermsDialog` 用 `termsContent` 时模板自动解包。**不要**直接 import `terms-en` —— 那会让中文用户
读到整篇英文法务文本。两份正文的结构由 `TermsContent` 类型约束，缺字段即编译错。

## 删除前先确认没有第二个消费方

`ResetPasswordForm.vue` 曾在迁移后被保留在词条体系里，但没有任何模块导入它 —— 真实页面是
`ResetPasswordView.vue` 的内联表单。净效果是新词条不可达、真实页面仍英文。改动一个"看起来在用"的
组件前，先 `grep -rn "<ComponentName>" src e2e`：只有 schema 共享不算消费方。

## 共享错误码表也要本地化

页面文案中文化了、错误体却仍是英文，是这套迁移里最常见的**半个修复**：`lib/utils/api-error.ts` 的
`mapApiErrorCode` 被认证页、设置页与对话框共用，它的表一旦保留英文字符串，toast 与卡片正文就永远英文。
做法：表里的值改成词条键（`api.errors.*`），函数用 `i18n.global.t` 解析；未映射的码原样返回。

词条键路径的守卫：每段必须**以小写字母开头、只用字母数字**（`messages.test.ts`）——
`api.errors.auth_001` ✗，`api.errors.auth001` ✓。

## 第三方控件跟随语言：重载 API，不是改参数

hCaptcha 把语言烘焙在 api.js 的 `hl` 参数里，`@hcaptcha/vue3-hcaptcha` 每个文档只注入一次，并在模块级
缓存 load promise。因此切语言只改 prop 无效（`zh-CN` 也不是合法的 `hl` 值）。

- 映射收在一处：`src/lib/hcaptcha/index.ts` 的 `resolveHcaptchaLanguage`（任何 `zh*` → `zh`，其余 → `en`）。
- 切语言 = 移除脚本 → 清 `window.hcaptcha` 与旧 token → 用新 `hl` 重注入；映射后语言没变就不动，避免白重载。
- 跨路由 mount 先用 `getLoadedHcaptchaLanguage()` 对账：库命中 `window.hcaptcha` 就短路，不会重读语言。
- **load promise 只 settle 一次** ⇒ 失败后直接重挂 widget 会渲染在没有 API 的文档里；必须走自己的 loader 重试。
- 两次都失败：widget 内给本地化 `role=alert` + 重试按钮，别让表单提交时才说验证码缺失。
- 残余限制：首屏脚本被拒（rejected promise）后不会自动回来，只能整页刷新（已在 PR body 声明）。

## 时段与单位词按后端事实与中文说法

时段命名必须对着后端的小时切分：`NIGHT 00–06 / MORNING 06–12 / DAYTIME 12–18 / EVENING 18–24`
⇒ 中文写**凌晨 / 上午 / 下午 / 晚上**（写「夜间/傍晚」与实际时段相反）。图例里的单位词中文用
**分钟/小时**，不写 `MIN`、`H` 这类英文缩写大写。

## 标签与数字必须指同一条阶梯

奖杯卡的数字是「到下一阶」的进度，左侧标签就必须写**下一阶**（`下一阶：一周五天`）。写已获得的阶名会
让同一行里出现两个不同的目标（「一周三天 · 4 天 / 5 天」），读者只能猜。已获得的阶放在头部计数与
阶梯条 tooltip 里。裸数字（`1/3`）不算信息：写成「已获 1/3 阶」，读者才知道它数的是什么。进度条与旁边的分数必须同源：
写着 4 / 5 就画 80%，别另用「两阶之间」的算法让一半的条配 80% 的数字。

## 阶梯名与界面词按中文习惯取名

英文的成就名是直白短语，照字面搬会出「早起鸟」「三日之周」这类别扭说法。中文侧按**游戏化阶梯**的
命名习惯意译：`Early Riser → 早鸟新手`、`Early Bird → 标准早鸟`、`Three-Day Week → 一周三天`、
`Sprint → 冲刺日`。月份年份一律写「2026年10月」，不写「10月 2026」。

## 面向用户的错误信息

错误码是给你排障的，不是给用户读的：页面只展示按码映射后的人话，原始码最多留在地址栏。
认证页的 OAuth 错误页曾把 `Error code: AUTH_005` 印给用户，属于把内部标识当文案。断言要反过来写：
页面上**不应出现**码本身。

同一个 429 有两种原因，就必须两句话（2026-12-16）：短窗限流（`RATE_LIMIT_001`）能按 `Retry-After` 数秒，
日额度（`RATE_LIMIT_002`）答不出剩余时间 ⇒ 单独文案、**不给倒计时**（数到 0 也不会解锁）。映射在
`lib/utils/api-error.ts`，两码共用一条文案就是把「等一下」说成「明天再试」。

## 测试约定

- `src/test/setup.ts` 给每个挂载装好了应用 i18n 实例 —— **组件测试不要再自己创建实例**
  或用 `global.plugins` 重复挂载。
- 词条包本身的测试在 `src/i18n/__tests__/`：键集合一致、无空值、解析规则。
- E2E 语言用例：`e2e/settings/language.spec.ts`（切换、持久化、跨页面文案）。

## 日期与时间

`formatWeekdayShort(date)` / `formatMonthShort(date)` / `formatDateTime(value)` 接
`Date`；图表（ECharts）的 tooltip/axisLabel 里同样走它们。**不要**在图表里写
`toLocaleString('en-US', …)`：`check:i18n` 会拦，且它正是本次迁移中真实存在的残留。

- `formatRelativeTime` 同样走词条（`time.*`）：设备最后活跃、API Keys 的时间列在中文下
  显示「2 小时前 / 1 个月前」；英文输出保持不变。

## 文案里的数字与单位

时长仍走 `formatDuration`（`1h 30m` 这类紧凑写法与语言无关）；只有**自然语言**部分
（"coded"、星期、月份）进词条。不要为了翻译把时长格式也改成随语言变化 —— 图例宽度已按
现格式布局。

## 安全类术语：各平台实际怎么写（2026-11-02 查证）

**先查再定名，不自己按英文硬译。** 各家官方简体中文用词并不统一，分成两类：

| 平台 | 简体中文用词 | 出处 |
| --- | --- | --- |
| Google 账号 | **两步验证** | `support.google.com/accounts/answer/185839?hl=zh-Hans`「开启两步验证」 |
| Microsoft 账户 | **双重验证** | `support.microsoft.com/zh-cn/…how-to-use-two-step-verification…`（另一旧页写「两步身份验证」） |
| Apple 账户 | **双重认证** | `support.apple.com/zh-hans/guide/mac-help/mchl8bd4e9c2/mac`「为你的 Apple 账户打开双重认证」 |
| GitHub | **双因素身份验证（2FA）** | `docs.github.com/zh/authentication/…/about-two-factor-authentication`（同站也混用「双重身份验证」） |
| Bitwarden（自建向） | 两步登录（英文 two-step login） | `bitwarden.com/help/setup-two-step-login/` 及社区中译 |

**结论**：消费级平台（Google / Microsoft / Apple）都不说「因素」，说「两步 / 双重」；**开发者平台（GitHub）说「双因素身份验证」**。
本项目受众是自托管的开发者，英文界面已经用 `Two-factor authentication`（正是 GitHub 的措辞）⇒ 中文取 **双因素认证**，
与英文一一对应；**不采用「二因验证」**（不是任何平台的用法）✗。

**要改的话**：想贴近大众说法就换 **两步验证**（Google 用词），改动只在 `zh-CN.ts`，一次提交可完成。
