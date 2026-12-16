# ctt-web 开发计划

> **来源**：2026-09-18 自 Notion「🌐 ctt-web 开发计划」迁入，此后以本文件为准，Notion 不再维护。
> **语言**：本目录用中文 —— 它由 AI 维护，但**是给人看的**，需要人机共读。
>
> ## 与其他文档的分工
>
> | 目录 | 定位 | 读者 |
> |------|------|------|
> | **`.plans/`**（本目录） | 规划、阶段计划、交付记录、归档材料 | **人机共读**，中文 |
> | `docs/` | 面向用户的项目文档（`architecture.md` / `dev-handbook.md`） | 人，英文 |
> | `memory-bank/` | AI 的工程记忆与领域知识（受 AGENTS.md §0/§1 治理） | AI 为主 |
> | `.agents/` | AI 技能工作区（AGENTS.md §1.2 保护，勿动） | AI |
>
> ## 使用约定
>
> - 新的规划类、归档类文档直接放本目录，命名用 `kebab-case.md`
> - 阶段完成后**在本文件对应章节就地更新**（标题打 已完成、交付清单改状态、补「完成记录」），不要另起一份
> - 与代码冲突时**以代码为准**：本文件记录的是计划与当时的判断，不是权威契约来源；接口契约以 `../ctt-server` 源码与 `memory-bank/domains/backend-contract/` 为准
> - **外部前提会过时**：「等对方通知 / 等部署 / 等评审」这类前提写下之后没人盯 ⇒ **动手前回源核对它是否还成立** ✓
  （后端端点用**线上 `/v3/api-docs`** 逐条对路径 ✗ 不用 `curl` 的状态码 —— 401 只说明被鉴权拦住了，证明不了端点存在 ✓）
- 本目录**只进 develop，不进 master**


---

## 🗺️ 阶段总览

对比计划与实际状态，先看图再看细节。**绿=已完成，黄=部分完成，灰=未开始**。

```mermaid
flowchart TB
 accTitle: ctt-web 开发阶段与完成状态
 accDescr: 八个阶段的完成情况。已完成阶段用 done 类标注，部分完成用 partial，未开始用 pending。

 base["🧱 第一阶段 工程骨架与基础规范"]
 auth["🔐 第二阶段 认证模块"]
 dash["📊 第三阶段 Dashboard 统计看板"]
 device["📱 第四阶段 设备管理"]
 board["🏆 第五阶段 排行榜"]
 settings["⚙️ 第六阶段 个人设置"]
 quality["🚀 第七阶段 工程质量与生产化"]
 landing["🏠 第八阶段 产品首页（落地页）"]

 base --> auth --> dash --> device --> board --> settings --> quality --> landing

 classDef done fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d
 classDef partial fill:#fef9c3,stroke:#ca8a04,stroke-width:2px,color:#713f12
 classDef pending fill:#f1f5f9,stroke:#64748b,stroke-width:1px,color:#334155

 class base,auth,dash,device,board,settings,landing done
 class quality partial
```

| 阶段 | 状态 | 缺口 |
|------|------|------|
| 第一阶段 工程骨架 | ✅ 已完成 | — |
| 第二阶段 认证模块 | ✅ 已完成 | — |
| 第三阶段 Dashboard 统计看板 | ✅ 已完成 | 成就独立成页而非面板（已定案） |
| 第四阶段 设备管理 | ✅ 已完成 | — |
| 第五阶段 排行榜 | ✅ 已完成 | 显式分页与「Find me」均已交付（旧记录的缺口行已于 2026-10-02 核实并纠正 ✓） |
| 第六阶段 个人设置 | ✅ 已完成（**S1 ✅ · S2 ✅ · S3 ✅ · S4a ✅ v0.70.1 · S4b ✅ v0.71.0 · S5 ✅ · S6 ✅**）| 已交付面：邮箱变更/密码/OAuth/删号/条款/API Key/设备/**登录会话（折叠 + 批量撤销）与数据导出（`/settings/security`）**；**i18n 全量迁移已完成**（1128 键对齐，页面无固定英文）· **设置 IA 已落地（五节）** · **偏好页三件套完成**（主题/语言/减少动效）· **设备与 API Keys 两页互链 + 关系说明**（S6）· 后端 R1–R3 已接线（部署 0.88.0，2026-10-30 复核 ✓）；**R4 已否决**（2026-10-30：周报会挤占身份类邮件的免费额度）· **R5 已交付**（登录第二步 v0.73.0 · 安全页开启侧 v0.74.0，2026-11-01：TOTP + 恢复码 + Passkey）|
| 第七阶段 工程质量与生产化 | ✅ 已完成（P7.1–P7.8；P7.6 于 2026-12-15 收口；P7.9 的 PWA 于 2026-12-15 随 0.80.0 交付，SonarQube Cloud 于 2026-12-16 接入） | 生产 0.80.1 · Sentry/PWA 已验收；Renovate 已核（#55 关闭 / #56 合入）；SonarCloud 已接入；安全头归后端，详见 §7.10 |
| 第八阶段 产品首页（落地页） | ✅ 已完成 | P1–P6 全交付（v0.47.0 → v0.55.19，2026-10-17 记账收口）；唯一外挂待办：托管实例开通后更新落地页卡片（等后端/运维侧，见 P5） |

### 功能地图

阶段看顺序，这张看结构：每个模块里到底有什么，以及**逐项**的完成度。

颜色即状态：绿=已上线，黄=部分完成，灰=未做。

```plantuml
@startmindmap
*[#1565C0] ctt-web
** 统计看板
[#C8E6C9] 6 项概览卡片
[#C8E6C9] 热力图（年份选择 + streak）
[#C8E6C9] 趋势 / 语言 / 项目分布
[#C8E6C9] 星期×小时 / 时段 / 每小时均值
[#C8E6C9] 近期会话
left side
**[#C8E6C9] 排行榜
[#C8E6C9] 6 UI 维度（7 API）× 合法周期 = 34 个 UI 维度×周期组合（服务端 41）
[#C8E6C9] 语言分区榜（842 种词表）
[#C8E6C9] 行高亮与「跳转到我的排名」
[#C8E6C9] 显式分页（原虚拟滚动方案已改）
**[#C8E6C9] 成就奖杯
[#C8E6C9] 67 徽章 / 14 条阶梯
[#C8E6C9] 周期历史 + 外圈几何
**[#C8E6C9] 设备管理
[#C8E6C9] 列表 / 吊销 / 错误码映射
**[#C8E6C9] 认证与账号
[#C8E6C9] 注册 / 登录 / 刷新 / 重置
[#C8E6C9] GitHub OAuth 绑定
[#C8E6C9] 账号删除（Danger zone）
**[#C8E6C9] 界面语言（en / zh-CN）
[#C8E6C9] 1128 键对齐 · 页面无固定英文
[#C8E6C9] 切语言即时生效（含标签标题与图表轴）
** 个人设置
[#C8E6C9] 资料 / 邮箱 / 密码 / OAuth / 删号 / 条款
[#C8E6C9] 登录会话（折叠 + 批量撤销）与数据导出
[#C8E6C9] 设备与 API Keys（两页互链）
[#C8E6C9] 外观：主题 / 语言 / 减少动效
**[#C8E6C9] 后端真实联调
[#C8E6C9] 生产验收（OAuth / Passkey / TOTP）
@endmindmap
```
### 依赖分层

功能地图看「有什么」，这张看「怎么搭」—— 依赖只能自上而下，组件不直接发请求。

```dot
digraph ctt_web {
 rankdir=TB;
 nodesep=0.3;
 ranksep=0.45;
 node [shape=box, style="rounded,filled", fontname="sans-serif", fontsize=10, fillcolor="#EEF2FF", color="#5E6AD2"];
 edge [color="#94a3b8", arrowsize=0.6];

 subgraph cluster_view {
 label="视图层 features/*/views";
 style="rounded,dashed"; color="#94a3b8"; fontsize=9;
 v_board [label="LeaderboardView"];
 v_ach [label="AchievementsView"];
 v_dash [label="DashboardHome"];
 v_set [label="ProfileView"];
 v_sec [label="SecurityView"];
 }

 subgraph cluster_feature {
 label="特性层 components / composables";
 style="rounded,dashed"; color="#94a3b8"; fontsize=9;
 c_board [label="useLeaderboard"];
 c_ach [label="trophy-model"];
 c_del [label="DangerZone + DeleteAccountDialog"];
 c_sess [label="useLoginSessions"];
 }
 subgraph cluster_lib {
 label="基础层 lib/";
 style="rounded,dashed"; color="#94a3b8"; fontsize=9;
 api [label="lib/api/* apiFetch"];
 schema [label="lib/schemas/* Zod"];
 query [label="lib/query TanStack"];
 }
 subgraph cluster_store {
 label="状态层 stores/";
 style="rounded,dashed"; color="#94a3b8"; fontsize=9;
 auth [label="useAuthStore"];
 theme [label="useThemeStore"];
 }

 v_board -> c_board;
 v_ach -> c_ach;
 v_dash -> c_board;
 v_set -> c_del;
 v_set -> c_sess;
 v_sec -> c_sess;
 c_board -> query;
 c_sess -> query;
 c_ach -> query;
 c_del -> query;
 query -> api;
 api -> schema;
 c_del -> auth;
 api -> auth [style=dashed, label="JWT / 401"];
 auth -> theme [style=dotted, label="并列"];
}
```


## 项目定位
ctt-web 是 code-time-tracker 的 Web 前端，基于 Vue 3 + Vite 构建，为开发者提供编码时间统计看板、设备管理、全球排行榜等可视化能力。本文档分为「基础建设」与「功能开发计划」两部分。

## 🧱 第一阶段：工程骨架与基础规范
### 目标与边界
这一阶段的交付物不是「用户能看到页面」，而是一套后续所有功能开发都能复用的工程底座。
**本阶段明确不交付：**
- 任何业务功能页面
- API 调用逻辑
- 认证流程

### 1：构建工具链与项目结构 ✅ 已完成
**目标：** 建立可长期维护的工程骨架
- [x] 初始化 Vite 8 + Vue 3 + TypeScript Strict 项目
- [x] 配置 `tsconfig.json`（strict mode，path alias `@/`）
- [x] 建立 `src/` 目录结构：`features/`、`components/ui/`、`composables/`、`lib/api/`、`lib/schemas/`、`stores/`、`router/`、`i18n/`
- [x] 配置 Tailwind CSS v4（`@tailwindcss/vite` 插件）
- [x] 安装并配置 shadcn-vue + Radix Vue 基础组件
- [x] 配置 `@iconify/vue` 图标方案
**交付物：** 可运行的空项目骨架 / `src/` 目录规范 / Tailwind + shadcn-vue 可用
**验收：** `pnpm dev` 正常启动；Tailwind 类名生效；shadcn-vue Button 组件可渲染

### 2：代码质量工具链 ✅ 已完成
**目标：** 建立自动化质量保障底线，让坏代码无法进入仓库
- [x] 配置 Oxlint（`oxlint.json`）作为主 linter
- [x] 配置 Oxfmt（`.oxfmtrc`）作为格式化工具
- [x] 配置 ESLint（仅 `@vitest/eslint-plugin` + `eslint-plugin-playwright` 补充规则）
- [x] 配置 `simple-git-hooks` + `lint-staged`：pre-commit 自动 lint & format
- [x] 配置 `vue-tsc` 类型检查脚本
- [x] 配置 `.editorconfig`：2 空格缩进、LF、UTF-8
- [x] 建立 `package.json` scripts：`dev` / `build` / `preview` / `type-check` / `lint` / `format` / `test:unit` / `test:e2e`
**交付物：** `oxlint.json` / `.oxfmtrc` / `eslint.config.ts` / `.editorconfig` / `simple-git-hooks` 配置
**验收：** 提交含 `any` 类型的代码时 pre-commit 拦截；`pnpm lint` 全绿；`pnpm type-check` 无报错

### 3：路由体系与布局框架 ✅ 已完成
**目标：** 建立路由结构与页面布局，所有页面都有归属
- [x] 配置 Vue Router 4，路由表按 feature 分组
- [x] 实现 `AuthLayout`（登录/注册用，无侧边栏）和 `AppLayout`（主应用，含顶部导航 + 侧边栏）
- [x] 实现路由守卫：未登录访问受保护路由 → 跳转 `/login` 并保存 `redirect` 参数
- [x] 所有 feature 路由使用 `() => import(...)` 懒加载
- [x] 定义路由名称常量（避免硬编码字符串）
- [x] 建立 `NotFoundPage` 和 `ErrorBoundary` 组件
**交付物：** 路由表 / 双 Layout 组件 / 路由守卫 / 懒加载配置
**验收：** 访问 `/dashboard`（未登录）自动跳转 `/login?redirect=/dashboard`；页面切换有路由懒加载 chunk 分割

### 4：HTTP 层与状态管理基线 ✅ 已完成
**目标：** 建立统一的 API 调用边界，杜绝组件直接发请求
- [x] 封装 `lib/api/instance.ts`：`ofetch` 实例，统一携带 JWT Bearer header
- [x] 实现 401 响应拦截：自动清除 auth store → 重定向 `/login`
- [x] 定义公共 Zod Schema：`createApiResponseSchema<T>` / `createPagedResponseSchema<T>` / `ApiErrorSchema`
- [x] 配置 TanStack Query（`@tanstack/vue-query`）：`QueryClient` 全局注入，默认 `staleTime: 30s`
- [x] 初始化 Pinia：`useAuthStore`（JWT token + user info）/ `useThemeStore`（dark/light，持久化）
- [x] 实现 `useAuthStore` 的 token 刷新逻辑（含 Thundering Herd 并发保护）
**交付物：** `lib/api/instance.ts` / `lib/schemas/api.schema.ts` / `stores/auth.ts` / `stores/theme.ts` / `lib/query.ts`
**验收：** 发出请求时 Authorization header 自动携带；返回 401 时自动跳转登录页；Pinia DevTools 可观测 store 状态

### 5：测试基线与 Git 工程规范 ✅ 已完成
**目标：** 建立测试脚手架与提交规范，后续功能开发不需重新搭环境
- [x] 配置 Vitest + `@testing-library/vue`：`vitest.config.ts`，jsdom 环境
- [x] 配置 Playwright：`playwright.config.ts`，**仅 chromium 单引擎**（firefox / webkit 项目已移除：从未有针对它们的断言，且会让 `pnpm test:e2e` 在启动阶段失败——一个从不运行的项目是失败步骤而非覆盖率），含 trace / video / screenshot / retry 配置
- [x] 建立测试 fixture 工具：`buildLoginRequest` / `buildLoginResponse` / API response builder（基于 `@faker-js/faker`）
- [x] 配置 `.gitmessage` commit 模板（Conventional Commits 格式，含 11 种 type + 示例）
- [x] 输出《开发手册》`docs/dev-handbook.md`：如何新增路由、如何新增 API 调用、如何写组件测试
**交付物：** `vitest.config.ts` / `playwright.config.ts` / `src/test/factories/` / `.gitmessage` / `docs/dev-handbook.md`
**验收：** `pnpm test:unit` 运行示例测试全绿；`pnpm test:e2e` 能启动浏览器执行 hello world 用例

### 基础建设总交付清单
| 交付项 | 结果 |
|---|---|
| 构建工具链 | Vite 8 + TypeScript Strict 可运行 |
| 代码质量 | Oxlint + Oxfmt + pre-commit 自动拦截 |
| 路由与布局 | 双 Layout + 路由守卫 + 懒加载 |
| HTTP 层 | ofetch 实例 + Zod Schema + 401 拦截 |
| 状态管理 | TanStack Query + Pinia auth/theme |
| 测试基线 | Vitest + Playwright 脚手架就绪 |
| 工程规范 | Commit 模板 + 开发手册 |
---
## 🔐 第二阶段：认证模块
### 目标与边界
打通与 ctt-server 的 JWT 认证闭环，为所有后续页面提供安全上下文。复用第一阶段所有基础：`useAuthStore`、`apiFetch` 拦截器、`lib/schemas/`、`vee-validate + Zod` 表单校验。
> 待确认 **后端接口基准**：所有接口均位于 `POST /api/v1/auth/*`，认证方式为 JWT Bearer，并发限速通过服务端 `@RateLimit` 注解实现，前端需处理 `429` 响应。ctt-server 与本模块**并行开发**。**实际未采用 MSW**：接口契约直接对照 ctt-server 源码核实（项目 R13 规范），端到端验证用 Playwright 的 `page.route()` 拦截请求 —— 项目从未引入 MSW（详见后文 API Key 模块 K 节的同名说明）。n**本阶段明确不交付：**
- 社交账号绑定（第三方账号关联已有 ctt 账号的合并逻辑）

### A：注册页与邮箱验证 ✅ 已完成
**目标：** 实现邮箱密码注册 → 邮箱验证 → 激活账号的完整闭环
> 📌 **接口**：`POST /api/v1/auth/register`（限速 60次/小时/IP）→ `GET /api/v1/auth/verify-email?token=xxx` → `POST /api/v1/auth/resend-verification`（限速 3次/分钟/邮箱）
**1. Schema 层**
- [x] `RegisterRequestSchema`：`email`（`z.string().email()`）、`displayName`（匹配后端 `REGEX_DISPLAY_NAME` 正则）、`password`（`StrongPasswordSchema`：8+位、大写、小写、数字、特殊字符各一）、`confirmPassword`（纯前端二次确认，不发送后端）
- [x] `VerifyEmailParamSchema`：`token`（`z.string().min(1)`）
- [x] `ResendVerificationRequestSchema`：`email`（`z.string().email()`）
**2. API 层（`lib/api/auth.ts`）**
- [x] `register(data: RegisterRequest): Promise<EmptyResponse>`
- [x] `verifyEmail(token: string): Promise<EmptyResponse>`
- [x] `resendVerification(email: string): Promise<EmptyResponse>`
**3. 页面与组件**
- [x] `features/auth/RegisterView.vue`：邮箱 + 显示名 + 密码 + 确认密码，`vee-validate` + `RegisterRequestSchema`
- [x] 密码实时强度计 UI（进度条），实时匹配 `@StrongPassword` 四条规则，逐条打勾显示
- [x] 注册成功后**不自动登录**，跳转到「请查收验证邮件」提示页（`RegisterSuccessView.vue`），含「重新发送」入口
- [x] `features/auth/VerifyEmailView.vue`（路由 `/verify-email`）：挂载后自动读取 `?token` 调用 `verifyEmail()`，成功展示 已完成 引导登录，失败展示 待确认 失效提示并附「重新发送」按钮
- [x] `useResendVerification` composable：封装 `resendVerification` 调用 + 前端 60s 冷却倒计时，暴露 `{ resend, countdown, isPending }`
- [x] 错误映射：`409 USER_001` → 行内「该邮箱已被注册」；`429` → toast 含冷却倒计时
- [x] 错误映射（待补）：`409 USER_002` → 行内「该邮箱已完成验证」（当前实现走通用 toast，未做字段级行内报错）
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Schema | `lib/schemas/auth.schema.ts`（新增注册/验证 Schema） | ✅ 已完成 |
| API | `lib/api/auth.ts`（`register` / `verifyEmail` / `resendVerification`） | ✅ 已完成 |
| Page | `features/auth/views/RegisterView.vue`（规划名 RegisterPage，等价） | ✅ 已完成 |
| Page | `features/auth/views/RegisterSuccessView.vue`（规划名 RegisterSuccessPage，等价） | ✅ 已完成 |
| Page | `features/auth/views/VerifyEmailView.vue`（规划名 VerifyEmailPage，等价） | ✅ 已完成 |
| Composable | `features/auth/composables/useResendVerification.ts` | ✅ 已完成 |
| Component | `features/auth/components/RegisterForm.vue`（超额拆分） | 额外交付 |
| Component | `features/auth/components/PasswordStrengthMeter.vue`（超额拆分） | 额外交付 |
**验收标准：**
1. 注册成功后跳转提示页，不自动登录，`useAuthStore().isAuthenticated` 为 `false`
2. 密码强度计四条规则实时联动，全满才允许提交
3. `?token` 有效时 `VerifyEmailView` 自动验证并展示成功态，`?token` 无效时展示失效提示含重发入口
4. `resend` 触发后按钮进入 60s 倒计时禁用态，倒计时结束恢复
5. `409 USER_001` 时邮箱字段行内报错，不清空密码字段

### B：登录页与 JWT 获取 ✅ 已完成
**目标：** 实现邮箱密码登录，安全存储 JWT，建立 auth 上下文
> 📌 **接口**：`POST /api/v1/auth/login`（限速 30次/小时/IP）
> **待确认 注意**：`deviceId` 字段为**必填**（`@NotBlank`），前端需在 `localStorage` 生成并持久化，每次登录透明附加
**1. Schema 层**
- [x] 更新 `LoginRequestSchema`：`email`（`z.string().email()`）、`password`（`StrongPasswordSchema`，与 `@StrongPassword` 注解规则对齐）、`deviceId`（`z.string().min(1)`，**必填**，非 optional）
- [x] 确认 `LoginResponseSchema`：`userId`（UUID string）、`accessToken`、`refreshToken`、`expiresIn`（number，秒）、`tokenType`（固定 `\"Bearer\"`）
**2. `deviceId` 工具（`lib/utils/device.ts`）**
- [x] `getOrCreateDeviceId(): string`：首次用 `crypto.randomUUID()` 生成，写入 `localStorage(\"ctt-device-id\")`，后续复用
- [x] `authStore` 初始化时调用，挂到 store state，登录调用透明传入
**3. API 层（`lib/api/auth.ts`）**
- [x] `login(data: LoginRequest): Promise<LoginResponse>`
- [x] `refreshToken(refreshToken: string): Promise<LoginResponse>`（对应 `POST /api/v1/auth/refresh`，请求体 `{ refreshToken }`）
- [x] `logoutAll(): Promise<void>`（对应 `POST /api/v1/auth/logout-all`，需携带 Bearer token，服务端限速 5次/分钟/USER）
**4. 页面层**
- [x] 实现 `features/auth/views/LoginView.vue`：邮箱 + 密码表单，`vee-validate` + `LoginRequestSchema` 校验（实际拆分为 `LoginForm.vue` 组件 + `LoginView.vue` 容器）
- [x] 登录成功后：`useAuthStore().setAuth(response)` → 跳转 `redirect` 参数或默认 `/dashboard`
- [x] 错误映射：`401 AUTH_001` → 行内「邮箱或密码错误」；`403 AUTH_006` → Dialog「邮箱未验证」+「重新发送验证邮件」按钮；`403 AUTH_005` → toast「账号已被禁用」；`429` → toast「请求过于频繁」
- [x] 新增「还没有账号？注册」入口链接到 `/register`（实际文案 "Create account"）
- [x] 提交期间 Button 展示 loading 状态，防止重复提交
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Schema | `lib/schemas/auth.schema.ts`（更新 `LoginRequestSchema`，新增 `LoginResponseSchema`） | ✅ 已完成 |
| Util | `lib/utils/device.ts` | ✅ 已完成 |
| API | `lib/api/auth.ts`（`login` / `refreshToken` / `logoutAll`） | ✅ 已完成 |
| Page | `features/auth/views/LoginView.vue` | ✅ 已完成 |
| Store | `stores/auth.ts`（`setAuth` 已有，补充 `deviceId` 初始化） | ✅ 已完成 |
**验收标准：**
1. 已完成 正确凭证登录后跳转 Dashboard，`useAuthStore().isAuthenticated` 为 `true`
2. 已完成 错误凭证展示内联错误提示，不白屏，不跳转
3. 已完成 登录状态刷新页面后不丢失（`useStorage` 持久化）
4. 已完成 表单字段为空或格式非法时，提交按钮被禁用或展示校验错误
5. 已完成 Network tab 中每次登录请求均携带 `deviceId` 字段

### C：Token 自动刷新与全局登出 ✅ 已完成
**目标：** Access token 过期时无感刷新；登出时吊销所有设备 session；多并发 401 只触发一次 refresh
> 📌 **接口**：`POST /api/v1/auth/refresh`（请求体 `{ refreshToken }`，限速 120次/小时/IP）/ `POST /api/v1/auth/logout-all`（需 Bearer token，限速 5次/分钟/USER）
**1. ofetch 拦截器增强 已完成 v0.5.18 已完成（`lib/api/instance.ts`）**
- [x] 在 `onResponseError` 的 `401 AUTH_002` 分支中，先尝试 `useAuthStore().refreshAccessToken()`
- [x] 刷新成功 → 用新 token 重新发起原请求
- [x] 刷新失败处理：`401 AUTH_003/AUTH_007`（refresh token 无效/过期）→ `clearAuth()` → 跳转 `/login`；`403 AUTH_006`（邮箱未验证）→ `clearAuth()` → 跳转验证提示页；`403 AUTH_004/AUTH_005`（账号锁定/禁用）→ `clearAuth()` → 跳转 `/login` 展示对应提示；`403 AUTH_009`（Token reuse detected，安全事件）→ `clearAuth()` → 跳转 `/login` + 安全警告提示
- [x] 竞态保护已在 `useAuthStore.refreshAccessToken()` 通过 Promise 去重锁实现 已完成
> 📝 **v0.5.18 实现说明**：后端 `JwtAuthenticationEntryPoint` 对所有 JWT 失败统一返回 `AUTH_003`（非规划中的 AUTH_002），因此拦截器以 AUTH_003 作为刷新触发码。`getErrorCode()` 同时支持扁平 `ErrorResponse` 和包装 `RestApiResponse` 两种响应格式。重试使用 `apiFetch()` 而非原生 `ofetch()` 确保 `onRequest` hook 携带新 token。18 个单元测试覆盖刷新/终端错误/mutex/重试守卫。
**2. `useAuthStore` 补充 已完成 v0.5.19 已完成**
- [x] 实现 `logout()` action：调用 `lib/api/auth.logoutAll()` → `clearAuth()` → `router.push('/login')`
- [x] **fail-safe 原则**：即使 `logoutAll()` 接口失败（网络断开、429 限速），也必须执行本地 `clearAuth()`，不能因为接口报错阻断登出
- [x] 主动刷新调度：store `setAuth()` 时，用 `expiresIn` 计算 `expiresAt = Date.now() + expiresIn * 1000`；在 `expiresAt - 5分钟` 时用 `setTimeout` 触发后台静默刷新
**3. 导航栏接入**
- [x] 顶部导航「退出登录」按钮调用 `useAuthStore().logout()`
- [x] 登出期间展示 loading 状态，防止重复点击（`isPending` 禁用按钮）
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| 拦截器增强（401 刷新 + 终端错误处理 + 竞态保护） 已完成 v0.5.18 | `lib/api/instance.ts`（增强 401 处理，区分 AUTH_002/AUTH_003） | ✅ 已完成 |
| Store | `stores/auth.ts`（新增 `logout()` • 主动刷新调度 已完成 v0.5.19） | ✅ 已完成 |
| API | `lib/api/auth.ts`（`logoutAll` 已在子任务 B 定义） | 复用 |
| Component | 顶部导航组件（接入退出登录按钮） | ✅ 已完成 |
**验收标准：**
1. Access token 手动设为过期值后发请求，自动刷新成功且用户无感知
2. 同时发出 3 个请求触发 `401`，`POST /api/v1/auth/refresh` 接口只被调用一次
3. Refresh token 过期时，所有请求失败后统一跳转 `/login`，不出现多次跳转
4. 点击退出登录后跳转 `/login`，`localStorage` 中 token 已清除；即使服务端 `logout-all` 返回 `429` 也能正常登出

### D：忘记密码与重置密码 ✅ 已完成
**目标：** 实现忘记密码邮件发送 → token 验证 → 新密码确认的完整重置链路
> 📌 **接口**：`POST /api/v1/auth/forgot-password`（邮箱限速 3次/10分钟 + IP限速 30次/小时）→ `POST /api/v1/auth/password-reset/confirm`（IP限速 15次/10分钟）
> **待确认 Anti-enumeration**：服务端无论邮箱是否存在始终返回 200，前端不得从响应推断邮箱是否已注册
**1. Schema 层**
- [x] `ForgotPasswordRequestSchema`：`email`（`z.string().email()`）
- [x] `ResetPasswordRequestSchema`：`token`（`z.string().min(1)`）、`newPassword`（`StrongPasswordSchema`）、`confirmPassword`（纯前端二次确认，不发送）
**2. API 层（`lib/api/auth.ts`）**
- [x] `forgotPassword(data: ForgotPasswordRequest): Promise<void>` (Arch refinement: Void contract)
- [x] `confirmPasswordReset(data: ResetPasswordRequest): Promise<void>`
**3. 页面层**
- [x] `features/auth/views/ForgotPasswordView.vue`（路由 `/forgot-password`）：仅 `email` 字段，成功后**始终**展示通用成功提示「如邮箱已注册，重置链接已发送」，不区分邮箱是否存在
- [x] `features/auth/views/ResetPasswordView.vue`（路由 `/reset-password`）：从 URL `?token=xxx` 读取 token，展示新密码 + 确认密码表单
- [x] 重置成功 → 跳转 `/login`，toast 提示「密码已重置，所有设备已强制下线」
- [x] 错误映射：`401 AUTH_003` → 「重置链接已失效或已使用，请重新申请」；`409 PASSWORD_SAME_AS_OLD` → 新密码字段行内「新密码不能与当前密码相同」；`429` → toast 含冷却提示
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Schema | `lib/schemas/auth.schema.ts`（新增忘记/重置密码 Schema） | ✅ 已完成 |
| API | `lib/api/auth.ts`（`forgotPassword` / `confirmPasswordReset`） | ✅ 已完成 |
| Page | `features/auth/views/ForgotPasswordView.vue` | ✅ 已完成 |
| Page | `features/auth/views/ResetPasswordView.vue` | ✅ 已完成 |
**验收标准：**
1. 忘记密码提交后无论邮箱是否存在，UI 始终展示通用成功态，不泄露账号信息
2. 重置密码页 `?token` 缺失时展示「链接无效」提示，不渲染表单
3. `401 AUTH_003` 时表单禁用，展示失效提示含「重新申请」入口链接到 `/forgot-password`
4. `409 PASSWORD_SAME_AS_OLD` 时新密码字段行内报错，不重置整个表单

### E：GitHub OAuth 登录 ✅ 已完成
**目标：** 以最小改动量将 GitHub 登录无缝接入现有认证体系，不破坏已有 JWT 流程
> 📌 **接口**：`GET /api/v1/auth/oauth/github/authorize?action=login`（公共端点，无需 JWT）→ 后端回调 `/oauth/callback?accessToken=xxx&refreshToken=xxx&termsExpired=false`
> **待确认 state 校验**：由后端处理，前端无需维护 state 存储。state 无效时后端重定向到 `/oauth/error`
**1. 授权入口**
- [x] 登录页新增「使用 GitHub 登录」按钮，点击后调用 `getGitHubAuthorizeUrl('login')` 获取授权 URL
- [x] 跳转前在 `sessionStorage` 存入当前 `redirect` 目标，回调后恢复跳转（`LoginView.vue` 存储，`OAuthCallbackView.vue` 读取并清理）
- [x] 按钮展示 GitHub 品牌图标（SVG），视觉上与「邮箱登录」区分但同属一个登录卡片（由 "or" 分割线分隔）
**2. 回调页**
- [x] 新增 OAuth 回调落地页 `OAuthCallbackView.vue`，挂载后自动提取 URL 中的 `accessToken`、`refreshToken`、`termsExpired`
- [x] 后端校验 `state` 参数，无效时重定向到 `/oauth/error` 页面展示错误提示
- [x] 校验通过后调用 `authStore.loginWithOAuth()` 存储 token，走与邮箱登录完全相同的认证流程
- [x] 服务端返回错误时，`OAuthErrorView.vue` 展示对应错误提示（13 种错误码映射）并提供「Try again」按钮返回登录页
- [x] 页面整个过程对用户不可感，仅展示一个过渡 loading 态（"Completing sign in..."），不暴露授权码等敏感参数
- [x] URL 清理：`history.replaceState(null, '', route.path)` 防止 token 泄露到浏览器历史
**3. 与现有认证体系的衔接**
- [x] OAuth 登录换取的 JWT 结构与邮箱登录完全一致，`useAuthStore` 无需区分登录来源
- [x] Token 刷新（`scheduleSilentRefresh`）、主动刷新调度、fail-safe 登出逻辑（`clearAuth`）全部复用，无需为 OAuth 单独处理
**4. MSW handler（已取消）**
- **原计划**：覆盖三种场景——模拟授权成功、`state` 校验失败、账号异常
- **取消原因**：后端 OAuth 接口已部署（ctt-server v0.34.0），无需 mock；项目目前未使用 MSW，引入会增加不一致性；单元测试已通过 `vi.mock` 覆盖各种场景（25 个测试用例）；验收标准已通过真实后端验证，无需额外 mock 层
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| API | `lib/api/auth.ts`（`getGitHubAuthorizeUrl('login')`） | ✅ 已完成 |
| Schema | `lib/schemas/auth.schema.ts`（`GitHubAuthorizeResponseSchema`） | ✅ 已完成 |
| Store | `stores/auth.ts`（`loginWithOAuth()` 方法，JWT 解码 + token 存储 + 刷新调度） | ✅ 已完成 |
| Page | `features/auth/views/LoginView.vue`（GitHub 按钮 + sessionStorage 存储 redirect） | ✅ 已完成 |
| Page | `features/auth/views/OAuthCallbackView.vue`（回调处理 + URL 清理 + redirect 恢复） | ✅ 已完成 |
| Page | `features/auth/views/OAuthErrorView.vue`（13 种错误码映射 + 返回登录页） | ✅ 已完成 |
| Component | `features/auth/components/LoginForm.vue`（GitHub 按钮 UI + Captcha 集成） | ✅ 已完成 |
| Router | `router/modules/oauth.ts`（`/oauth/callback` • `/oauth/error` 路由） | ✅ 已完成 |
**验收标准：**
1. 已完成 点击 GitHub 登录按钮，跳转 URL 含合法 `state` 参数（由 `getGitHubAuthorizeUrl('login')` 返回的 `authUrl` 包含）
2. 已完成 回调页在 `state` 不匹配时，后端重定向到 `/oauth/error`，前端展示错误提示（`OAuthErrorView.vue`）
3. 已完成 授权成功后 `useAuthStore().isAuthenticated` 为 `true`，行为与邮箱登录一致（`loginWithOAuth` 复用 token 存储逻辑）
4. 已完成 整个回调过程用户不会看到授权码出现在可见 UI 中（URL 清理 `history.replaceState`，UI 仅显示 loading）
5. 已完成 服务端返回账号异常错误时，展示明确提示，不白屏（`OAuthErrorView.vue` 映射 13 种错误码）
6. 已完成 sessionStorage redirect 存储/恢复正常工作（`LoginView.vue` 存储，`OAuthCallbackView.vue` 读取并清理）
**测试覆盖：**
- `OAuthCallbackView.test.ts`：15 个测试用例（happy path、缺失 token、termsExpired、安全/不安全 redirect、URL 清理）
- `OAuthErrorView.test.ts`：10 个测试用例（错误码映射、按钮跳转、默认回退）
- `auth.test.ts`：`loginWithOAuth` 方法测试
- `oauth-account.test.ts`：`getGitHubAuthorizeUrl` API 测试

### F：认证模块集成测试 （单元+组件+E2E） ✅ 已完成
**目标：** 核心认证链路有自动化测试保障，不靠手动回归
**单元测试（Vitest）：**
- [x] auth store 核心 actions：`setAuth` / `clearAuth` / `refreshAccessToken` 竞态保护 / `logout` fail-safe
- 测试文件：`src/stores/__tests__/auth.test.ts`（567 行，覆盖初始化、setAuth、clearAuth、clearRefreshTimer、initializeAuth、fetchUserProfile、login）
- [x] auth API 层：Mock 网络层，验证登录 / 刷新 / 登出请求的参数构造与响应处理
- 测试文件：`src/lib/api/__tests__/auth.test.ts`（781 行，覆盖 login、refresh、logoutAll、register、verifyEmail、resendVerification、forgotPassword、confirmPasswordReset、acceptTerms、getGitHubAuthorizeUrl）
**组件测试（Testing Library）：**
- [x] 登录页：表单校验错误展示 / 提交 loading 状态 / 成功跳转 / 401 错误提示
- 测试文件：`src/features/auth/views/__tests__/LoginView.test.ts`（310 行，覆盖 captcha 集成、SECURITY 错误消息）
- 测试文件：`src/features/auth/components/__tests__/LoginForm.test.ts`
- [x] OAuth 回调页：`state` 合法时跳转 Dashboard / `state` 非法时展示错误 / 服务端报错时展示降级 UI
- 测试文件：`src/features/auth/views/__tests__/OAuthCallbackView.test.ts`（15 个测试用例：happy path、缺失 token、termsExpired、安全/不安全 redirect、URL 清理）
- 测试文件：`src/features/auth/views/__tests__/OAuthErrorView.test.ts`（10 个测试用例：错误码映射、按钮跳转、默认回退）
**E2E 测试（Playwright）：**
- [x] 完整登录链路：输入正确凭证 → 跳转 Dashboard → auth store 已认证（`e2e/auth/login.spec.ts`）
- [x] 错误凭证：401 AUTH_001 → 错误提示，停留在登录页（`e2e/auth/login.spec.ts`）
- [x] 空字段校验：Vee-Validate + Zod 字段级错误，表单不提交（`e2e/auth/login.spec.ts`）
- [x] 429 限流：toast 错误提示，停留在登录页（`e2e/auth/login.spec.ts`）
- [x] 网络断开：通用错误 toast（`e2e/auth/login.spec.ts`）
- [x] termsExpired：TermsDialog 弹出（`e2e/auth/login.spec.ts`）
- [x] 登出链路：点击退出 → 跳转登录页（`e2e/auth/logout.spec.ts`）
- [x] 登出清除 token：localStorage 所有 `ctt_` 前缀 key 被清除（`e2e/auth/logout.spec.ts`）
- [x] 登出清除 store：`isAuthenticated=false`, `accessToken=null`（`e2e/auth/logout.spec.ts`）
- [x] 未认证访问受保护路由：`/dashboard`, `/settings`, `/devices`, `/leaderboard` → redirect 到 `/auth/login`（`e2e/auth/protected-routes.spec.ts`）
- [x] 已认证访问受保护路由：登录后访问 → 停留在目标页（`e2e/auth/protected-routes.spec.ts`）
- [x] Guest Guard：已认证访问 `/auth/login`, `/auth/register` → redirect 到 `/dashboard`（`e2e/auth/guest-guard.spec.ts`）
> **E2E 测试架构说明（v0.10.13）**：使用 Playwright 原生 `page.route()` 进行 API mock（Playwright 官方推荐的一等公民 API）。共享 fixtures 在 `e2e/fixtures/auth.ts`，mock helpers 在 `e2e/utils/auth-helpers.ts`，API 契约参考在 `e2e/mocks/handlers/auth.ts`。18 个 E2E 认证测试全部通过（chromium, 15.8s）。
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| 单元测试 | `src/stores/__tests__/auth.test.ts`（auth store 核心 actions） | ✅ 已完成 |
| 单元测试 | `src/lib/api/__tests__/auth.test.ts`（auth API 层） | ✅ 已完成 |
| 组件测试 | `src/features/auth/views/__tests__/LoginView.test.ts`（登录页） | ✅ 已完成 |
| 组件测试 | `src/features/auth/components/__tests__/LoginForm.test.ts`（登录表单） | ✅ 已完成 |
| 组件测试 | `src/features/auth/views/__tests__/OAuthCallbackView.test.ts`（OAuth 回调） | ✅ 已完成 |
| 组件测试 | `src/features/auth/views/__tests__/OAuthErrorView.test.ts`（OAuth 错误） | ✅ 已完成 |
| E2E 测试 | `e2e/auth/login.spec.ts`（登录链路，6 tests） | ✅ 已完成 |
| E2E 测试 | `e2e/auth/logout.spec.ts`（登出链路，3 tests） | ✅ 已完成 |
| E2E 测试 | `e2e/auth/protected-routes.spec.ts`（受保护路由，7 tests） | ✅ 已完成 |
| E2E 测试 | `e2e/auth/guest-guard.spec.ts`（Guest Guard，2 tests） | ✅ 已完成 |
| E2E 测试 | `e2e/vue.spec.ts`（基础 smoke test） | ✅ 已完成 |
**验收标准：**
1. 已完成 单元测试全绿（928/928 pass）
2. 已完成 登录 / 登出 E2E 链路全绿（18 tests pass, chromium, 15.8s）
3. 已完成 `refreshAccessToken` 并发保护测试：模拟 3 个并发 401，刷新接口只被调用一次（在 `auth.test.ts` 中覆盖）
**测试覆盖统计：**
- 单元测试文件：50 个
- 总测试用例：928 个
- 认证相关单元/组件测试文件：6 个（auth store、auth API、LoginView、LoginForm、OAuthCallbackView、OAuthErrorView）
- E2E 测试文件：5 个（login、logout、protected-routes、guest-guard、vue.spec）
- E2E 测试用例：19 个（18 认证 + 1 smoke）

### 认证模块交付清单
| 子任务 | 核心产出 | 状态 |
|---|---|---|
| A：注册与邮箱验证 | 注册页 / 邮箱验证落地页 / 重发验证邮件 composable / 注册·验证·重发 API | ✅ 已完成 |
| B：登录页与 JWT 获取 | 登录页 / 设备 ID 工具 / 登录·刷新·全局登出 API | ✅ 已完成 |
| C：Token 刷新与全局登出 | 拦截器增强（v0.5.18）/ logout fail-safe（v0.5.19）/ 主动刷新调度（v0.5.19）/ 导航栏接入 | ✅ 已完成 |
| D：忘记/重置密码 | 忘记密码页 / 重置密码页 / anti-enumeration UI | ✅ 已完成 |
| E：GitHub OAuth 登录 | 登录页 OAuth 入口 / 授权回调落地页 / state CSRF 校验 / 13 种错误码映射 | ✅ 已完成 |
| F：集成测试 | Unit 928/928 + Component 6 files + E2E 18/18（login 6 + logout 3 + protected-routes 7 + guest-guard 2） | ✅ 已完成 |
**测试覆盖总览：**
- 单元测试：50 文件 / 928 用例 / 全绿
- 组件测试：6 文件（LoginView / LoginForm / OAuthCallbackView / OAuthErrorView / auth store / auth API）
- E2E 测试：5 文件 / 19 用例（18 认证 + 1 smoke）/ chromium 全绿
- E2E Mock 机制：Playwright `page.route()`（官方推荐 API，非 MSW）

---
## 🗺 后续阶段大纲
> 认证模块完成后要继续开展的功能方向，后续按阶段细化。

### 第三阶段：Dashboard 统计看板 ✅ 已完成（规划 v1，2026-08-31；契约基准已随 ctt-server 推进）
> **状态：已完成 全部子任务已交付（v0.19.0 → v0.37.0，2026-08-31 → 2026-09-12；Long-term trend 后续补入，面板数为 9）。** 实际交付 **6 张 summary 概览卡 + 9 个图表面板**（其中热力图自带 streak 页脚；Long-term trend 独占整行——`src/features/dashboard/views/DashboardHome.vue:186-201`），远超原计划的 4 张。下方各子任务均标注了**与原计划的偏差及原因**。测试基线 **1286/1286 单测（84 files）+ 16 个 E2E spec**，type-check / lint / build 全绿。
> **后端契约基准（ctt-server S1–S5 已全部交付）：** 7 个统计端点（JWT 认证 / 60 req/min / 统一 `timezoneOffset` 分钟参数 ±720，前端取 `-new Date().getTimezoneOffset()` 跟随浏览器）：`summary`（today / dailyAverage / thisWeek / thisMonth / thisYear / total，秒）、`heatmap`（start / end 稠密含 0 值日）、`streaks`（current / max）、`distribution?type=`（languages / projects / timeOfDay / weekday，时长降序）、`hourly`（含 activeDays）、`recent`（limit 1–100）、`achievements`（**67 徽章 / 14 条 `(family, window)` 阶梯** + 进度，字段 = code / type / tier / displayName / description / unlocked / unlockedAt / progress / target / unit / window / windowStart / windowEnd / totalUnlocks / periodStreak——`src/lib/schemas/stats.schema.ts:168-212`；服务端 Redis 缓存 60s + push 失效）。UTC 读路径服务端已按日物化（daily_stats，S5）。
>
> **本阶段后续消费的后端增量（前端按需求文本提出、后端交付）：** v0.62.0 `week-hour`（7×24 星期 × 小时矩阵）、v0.64.0 `hourly` 支持 `start`/`end`、v0.65.0 `timeOfDay` 4 桶（本地时区）、v0.66.0 `distribution` 支持窗口参数、v0.67.0 `heatmap-months`（有数据的 `yyyy-MM` 降序）+ `heatmap-years` 补 `timezoneOffset`。年与月由后端**同一来源**导出，故两者自洽——列出的窗口必有内容可画。
> **基于后端实情的计划修正（2026-08-31 更新：后端设备维度已交付 ctt-server v0.58.0，设备筛选恢复）：**
>
> - 设备筛选恢复可行 — 后端 v0.58.0 起 coding_sessions 落地 origin_device_id（push 创建时盖章，跨设备更新不漂移），7 个统计端点（除 achievements）均支持可选 `deviceId` 过滤（非法/他人设备 404 COMMON_002），`distribution?type=DEVICES` 返回按设备时长分布（降序）；带 deviceId 的请求回退实时聚合（物化表按 user 粒度），后端 idx_sessions_user_origin 部分索引支撑
> - **IDE 过滤（后端 v0.60.0 已交付）：** 全部 6 个过滤端点支持 `ideName` 参数（精确匹配设备注册表 ide_name；与 deviceId 互斥——同传 400 COMMON_003；未匹配任何设备 404 COMMON_002；Unknown IDE 桶永不匹配——它不是注册值）。新增 `GET /api/v1/stats/ide-filters`（distinct 非空 IDE 名排序，喂筛选下拉框，revoked 设备保留可回溯）。筛选请求回退实时聚合（与 deviceId 同模式）
> - **热力图年份列表（后端 v0.61.0 已交付）：** `GET /api/v1/stats/heatmap-years` 返回有有效编码数据（start_time \< end_time）的年份，倒序——喂热力图年下拉框。数据源 = coding_sessions（非物化表，物化惰性自举冷启动可能为空），idx_sessions_user_time 支撑
> - 趋势折线图独立端点 — 后端无 trend 端点；趋势图复用 `heatmap` 逐日数据（**未做前端粒度聚合**，改为面板级自然月窗口，见 D5）
> - UTC 读路径服务端已走 daily_stats 物化表（S5），前端契约不变、性能由后端保障（summary / heatmap staleTime 60s 即可）

#### D1：API 契约层（Schema + API + Composables） ✅ 已完成
**目标：** 已完成（v0.19.0，2026-08-31）— 统计模块的类型安全数据层，对齐项目既有模式（Zod Schema → z.infer 类型 → apiFetch → TanStack Query composable）。契约经 R13 从 ctt-server StatsController / DTO 源码逐一核对（后端 S1–S5，v0.57.0+）。
**Schema 层（`src/lib/schemas/stats.schema.ts`）：**
- [x] 7 个端点响应 Schema：`StatsSummaryResponseSchema`（today / dailyAverage / thisWeek / thisMonth / thisYear / total，秒）/ `HeatmapResponseSchema`（points 稠密含 0 值日，`DailyStatPoint` = date + seconds）/ `StreakStatsResponseSchema`（current / max）/ `DistributionResponseSchema`（type + entries 时长降序，`DistributionEntry` = name + seconds）/ `HourlyDistributionResponseSchema`（points + activeDays，`HourlyStatPoint` = hour 0-23 + averageSeconds）/ `RecentSessionSchema`（sessionId / sessionUuid / projectName / language / startTime / endTime / durationSeconds）/ `AchievementSchema`（code / type / tier / displayName / description / unlocked / unlockedAt nullable / progress / target / unit / window / windowStart nullable / windowEnd nullable / totalUnlocks / periodStreak——`src/lib/schemas/stats.schema.ts:168-212`）
- [x] `DistributionTypeSchema` 枚举：LANGUAGES / PROJECTS / TIME_OF_DAY / WEEKDAY / DEVICES / IDES（覆盖 v0.58.0 设备维度 + v0.59.0 IDE 维度）；TS 类型全部 `z.infer` 推导，禁止手写 interface；`unlockedAt` 用 `nullable().default(null)`（后端 Jackson non_null 省略 null）
- [x] 后续增量（随面板交付追加）：`HeatmapYearsResponseSchema` / `HeatmapMonthsResponseSchema`（v0.67.0 年月窗口选择器数据源）
**API 层（`src/lib/api/stats.ts`）：**
- [x] **7 个函数**（按后端 7 端点全建，计划原文列 5 个漏 hourly / recent——已补全）：`getStatsSummary` / `getStatsHeatmap({start,end})` / `getStatsStreaks` / `getStatsDistribution(type)` / `getStatsHourly` / `getStatsRecent({limit})` / `getStatsAchievements`
- [x] 后续增量：`getStatsWeekHour`（v0.62.0 面板）、`getStatsHeatmapYears` / `getStatsHeatmapMonths`（窗口选择器）
- [x] `timezoneOffset` 每次请求自动取浏览器值（私有 `timezoneOffset()` = `-new Date().getTimezoneOffset()`，UTC+8 → 480）；`recent` 端点后端无该参数故正确省略
- [x] 可选 `deviceId` 过滤（除 achievements，后端 404 COMMON_002 对非法/他人设备）；未提供时 query 不含该参数；`DEFAULT_RECENT_LIMIT = 20` 常量（JSDoc 标注 1-100 边界）
- [x] 窗口参数（`start` / `end` / `ideName`）随面板接入逐步补齐（v0.20.0 起）
**Composables（`src/composables/useStats.ts`）：**
- [x] 7 个 query composable：`useStatsSummary` / `useStatsHeatmap` / `useStatsStreaks` / `useStatsDistribution(type)` / `useStatsHourly` / `useStatsRecent` / `useStatsAchievements`（**实际交付 10 个**，另含 `useStatsWeekHour` / `useStatsHeatmapYears` / `useStatsHeatmapMonths`）
- [x] `STATS_QUERY_KEYS` 工厂按「端点 + 参数 + 筛选」隔离，缓存互不干扰；**每个窗口有独立键**——`heatmapYears` 与 `heatmapMonths` 不得共用（实施中自查出一处误用同键的缺陷，已改为 `['stats','heatmap-months']` 独立键）
- [x] staleTime：summary / heatmap / achievements 60s（achievements 对齐服务端 60s 缓存避免穿透），其余 30s（项目默认）
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Schema | `src/lib/schemas/stats.schema.ts`（7 响应 Schema + 3 子 Schema + DistributionType 枚举 + 热力图年月 Schema） | ✅ 已完成 |
| API | `src/lib/api/stats.ts`（10 函数 + `DEFAULT_RECENT_LIMIT`） | ✅ 已完成 |
| Composable | `src/composables/useStats.ts`（10 composable + `STATS_QUERY_KEYS` 工厂） | ✅ 已完成 |
| Tests | `src/lib/api/__tests__/stats.test.ts`（14 用例） | ✅ 已完成 |
**验收标准：**
1. 已完成 API 请求参数正确（method / URL / query 含 timezoneOffset，deviceId / type / limit 按需携带）；响应经 Schema 校验解包 — 单测 14 用例 + **真实后端联调**（7 端点真实响应经前端 Schema 逐一 parse 通过：heatmap 244 稠密点、hourly 24 点、achievements 67 徽章 / 14 条阶梯、unlockedAt 默认 null）
2. 已完成 queryKey 按「端点 + 参数」隔离，缓存互不干扰（`STATS_QUERY_KEYS` 工厂断言于 composable 定义）
3. 已完成 429 读秒 toast 属 UI 阶段（D1 为契约层无 toast 挂载点）——错误传播已正确（429 RATE_LIMIT_001 / 404 COMMON_002 透传不吞，单测覆盖）；401 走全局拦截器（既有 refresh / terminal / UNAUTHORIZED_EVENT）
4. 已完成 **实施中发现的缺陷已闭环（v0.35.0 修）**：`distribution` 的查询键曾**漏掉 `start`/`end`**（queryFn 已在读，键未含）——切 Period 时 `week-hour` / `hourly` 会重取而分布面板不重取，屏幕滞留首次窗口的数据。红绿验证：回退旧键，新用例报键不等；修复后切「Last 90 days」正确重取
5. 已闭环 **UI 接入**：`recent` 随 D8 成为第 8 张面板；`achievements` **未做成 Dashboard 面板**，而是 **`/achievements` 独立页**（67 徽章 / 14 条 `(family, window)` 阶梯，`src/features/achievements/composables/trophy-model.ts:1-11`）
**完成记录（v0.19.0，2026-08-31）：**
- 契约逐字段核对 ctt-server StatsController + dto/\*.java（summary 6 字段 / distribution 6 维枚举 / recent limit 1-100 / heatmap 稠密），无猜测
- 计划原文 API 层列 5 函数，实际按后端 7 端点补全 hourly / recent（避免下游 UI 阶段再补契约层）
- 双轴审查（Standards + Spec）：修复 useStatsSummary JSDoc 失实（reactive refs 声明与实际不符）、`limit` 魔法数字抽 `DEFAULT_RECENT_LIMIT`、测试注释夸大（±720 未断言）修正、schema banner 对齐 sibling 文件 JSDoc 风格；`STATS_QUERY_KEYS` 保留本地（对齐 useDevices / useApiKeys 现行模式）；集中式 `lib/query-keys.ts` 的 dashboardKeys 为死代码（无使用方），单独记录后续清理
- 验证：单测 1142/1142（68 files，+14）；type-check / lint / build 全绿；真实后端联调（Node type-stripping 直跑前端 Schema × 7 端点真实响应）全通过
- 版本 0.18.3 → 0.19.0（新功能 MINOR），develop + master cherry-pick，非 AI 内容

#### D2：DashboardView 框架 + useDashboardFilters ✅ 已完成
**目标：** 已完成（v0.20.0，2026-09-01；v0.36.0 重构状态层）— `/dashboard` 路由页面容器 + 筛选状态管理 + 图表 grid 布局（含用户验收修正：All time 默认、面板对齐插件端、IDE 维度筛选）。
- [x] 筛选栏：日期范围预设（**All time 为默认视图**（用户验收修正：对齐插件端，原计划为近一年）——无 URL 参数即 All time，查询侧显式解析 `2000-01-01 → 今天`，不依赖后端本年默认）+ 本月 / 近 90 天 / 近一年 / 自定义（选 Custom 显示日期输入、URL 不变直至输入范围）+ **设备筛选**（`GET /api/v1/devices`）+ **IDE 筛选**（后端 v0.60.0 已交付：`ideName` 精确匹配 + `GET /api/v1/stats/ide-filters` 下拉数据源；与 deviceId **互斥**——同传 400 COMMON_003，前端 setter 层互清规避）；`timezoneOffset` 自动取浏览器值（不暴露给用户）已完成
- [x] 筛选状态同步 URL SearchParams（`start` / `end` / `deviceId` / `ideName` 可分享、刷新保持；`router.replace` 无历史污染；preset 由范围派生而非存储，避免 stale label）已完成
- [x] 图表 grid 布局（实际交付超出原计划，最终为 **9 个图表面板** + 概览卡片行）：概览卡片（6 字段）→ 语言分布 / 项目分布（双列）→ 热力图 / 趋势（双列）→ **Long-term trend（独占整行）** → 星期×小时 / 每小时均值（双列）→ 时间段 / 近期会话（双列）。顺序即 `src/features/dashboard/views/DashboardHome.vue:186-201`，E2E 钉住成对行与整行卡片（`e2e/dashboard/heatmap-layout.spec.ts:19-32,74-90`）已完成
- [x] **面板级窗口不进 URL（v0.36.0 重构）**：热力图年份、趋势月份这类「单个面板自己的窗口」改为 composable 内的本地 ref。规则：**每个面板都跟随的页面级状态（日期范围、来源筛选）才进 URL；单卡片自己的窗口不进**。若写入 `router.replace`，vue-router 的 `currentRoute` 是整体替换的 shallowRef，任何 query 变化都会让 `RouterView` 重渲染，整条布局链（AppLayout / ErrorBoundary / SidebarInset / SidebarProvider / SidebarMenuItem ×4 / TooltipProvider / DashboardHome）跟着重渲染 已完成
| 类型 | 文件 | 状态 |
|---|---|---|
| Composable | `src/features/dashboard/composables/useDashboardFilters.ts`（URL 单一数据源 + All time + 互斥 setter + 面板级本地窗口） | ✅ 已完成 |
| Component | `src/features/dashboard/components/DashboardFilters.vue`（预设 + 设备 + IDE 三 Select + 自定义日期） | ✅ 已完成 |
| Component | `src/features/dashboard/components/ChartSection.vue`（三态骨架，全部面板复用） | ✅ 已完成 |
| View | `src/features/dashboard/views/DashboardHome.vue`（9 面板容器 + 概览卡片） | ✅ 已完成 |
**验收标准：**
1. 已完成 筛选变化驱动图表刷新（queryKey 含范围参数 + 设备/IDE 筛选；`useStats` 全面升级 MaybeRefOrGetter 响应式参数——computed 变化即 re-key 驱动 refetch；真实后端实测 heatmap 请求携带 `start/end/ideName`）
2. 已完成 URL 直接访问恢复筛选状态（`?start=&end=` 恢复 custom + 日期回填，`?ideName=` 恢复 IDE 选择，浏览器实测）；未登录跳转 `/auth/login?redirect=/dashboard`（既有 guard，E2E protected-routes.spec 覆盖）
3. 已完成 各面板 loading（Skeleton）/ error（Retry）/ empty 三态互不阻塞（ChartSection 统一骨架；每面板独立 query 独立渲染，单端点失败不阻塞其余面板）
4. 已完成 设备/IDE 互斥双向生效：选设备清 ideName、选 IDE 清 deviceId（URL 层规避后端 400）
5. 已完成 **面板级窗口隔离（v0.36.0 实测）**：选月份 `history` 写入 **0 次**，外壳组件重渲染**全部归零**（`shellStillRerendering: {}`），仅 `DashboardHome` + 其子树重渲染，趋势 canvas 仍正常重绘（91470 → 92218 字节）。回归守卫已入测试：`setHeatmapYear` / `setTrendMonth` 断言 `mockReplace` 未被调用
6. 已完成 **卡片高度稳定（v0.36.0 修）**：占位态曾把卡片压塌（rAF 逐帧量到 379 → 188 → 379），根因是 loading 用固定高骨架替换图表 + `#actions` 被 `v-if` 隐藏；改为 ResizeObserver 测高 + 占位态带 `minHeight` + `#actions` 全程挂载后，**272 帧只有一个高度值 379**
**完成记录（v0.20.0，2026-09-01）：**
- 用户验收修正 3 项：① 默认视图从「近一年」改为 **All time**（对齐插件端）；② 面板从原计划 4 个扩展为**多面板 parity**（插件端全维度：Time of day / Project / Weekday / Hourly 等）；③ 新增 **IDE 维度筛选**（原计划无，后端 v0.60.0 按前端需求文本交付）
- 设计迭代 2 轮：微图方案（Lieflat 发丝面积图）经用户判断「太乱」回退，保留纯排版设计（大写标签 + 图标 + 26px tabular 数值 + hover 边框提亮）；Today/Total 强调下划线经用户质疑删除（无语义装饰）
- 测试 +39：useDashboardFilters 15、DashboardFilters 4（含 IDE select 映射 + custom 模式）、SummaryCards 3、ChartSection 4、useStats +8（响应式 re-key）、formatDuration +4 → 全量 1181/1181（72 files）
- E2E：vue.spec.ts 冒烟测试修复（原断言未认证访问 `/` 显示 Home，从未成立——改为认证后访问，对齐项目 auth E2E 模式）
- 双轴审查（Standards + Spec）×2 轮：README 补 Stats Dashboard 行（R4）、`progress.md` v0.20.0 条目重写、StreaksPanel 空态接线、共享 filter 投影抽取（消 4 处重复）、死 Loader2 mock 清理、JSDoc 补 params.ideName；API 层 ideName 独立测试用例评估后不做（1 行 query 展开，浏览器端到端已验证）
- 验证：单测 1181/1181；type-check / lint / build 全绿；真实后端联调（IDE 筛选闭环 / URL 恢复 / 互斥双向 / All time 显式范围）
- 版本 0.19.0 → 0.20.0（MINOR），develop 6 提交 + master cherry-pick 5 非 AI 提交，两分支 clean
**重构记录（v0.36.0，2026-09-11）——面板状态与路由隔离：**
- 用户报告「选月份导致全页重新渲染」，**属实**。首轮用截图像素对比得出「只有趋势卡片变化」是**无效测量**（无交互时基线同样在变）；换两种可靠判据后取证到位：各图表 canvas 的 `toDataURL()` 指纹 + 包装每个组件实例的 `render` 函数计数
- 两层根因：① 面板状态存在 `router.replace` 里 → `RouterView` 重渲染带动整条布局链；② `AppSidebar` 在模板里直接读 `route.path`，被无关的 query 变化拖着重渲染。对照实验显示热力图选年是**同一个病**（预先存在，非本轮引入）
- 修法：面板窗口改本地 ref（不读不写 URL）+ `AppSidebar` 改走 `computed(() => route.path)`（computed 按值比较，path 未变即不再传播）
- 代价（有意接受）：面板级窗口不再可分享、刷新不保持——由「它只属于一个卡片」这一性质决定

#### D3：统计概览卡片 ✅ 已完成
**目标：** 已完成（v0.20.0，2026-09-01，随 D2 框架同批交付）— `summary` 端点 → 概览卡片行（实际交付 **6 张卡片**，超出原计划 4 张，对齐插件端字段全集）。
- [x] 卡片字段：**Today / Daily avg / This week / This month / This year / Total**（原计划 4 张为 today / thisWeek / thisMonth / total——dailyAverage 与 thisYear 在 D1 Schema 中本已定义，按插件端字段全集补齐；用户验收确认）
- [x] 秒 → 可读格式：`formatDuration`（`src/lib/utils/time.ts`，barrel 导出）——规则明确且经用户验收修正：\<60s 显示秒、小时整点省略零段（`2h` 而非 `2h 0m`）、天级 `Nd`/`Nd Nh`、分钟 `45m`；与插件端紧凑风格一致
- [x] TanStack Query 三态：loading（Skeleton）/ error（「Failed to load — retry」按钮，点击 refetch）/ 数据就绪显示数值（后端 summary 六字段恒有值，无独立空数据态——0 就是有效值）
- [x] 响应式网格：宽屏一行六卡 → 中屏三列 → 窄屏两列（用户要求不写死 2×3）。v0.29.0 起改为容器查询阈值：`@container/sc` + `@[1430px]/sc:grid-cols-6`（**容器声明必须在祖先层，不能自查询**）
- [x] 视觉设计（`DESIGN.md` Linear 语言）：大写加字距标签 + 每指标 Lucide 图标 + 26px tabular-nums 大数值 + 卡面渐变 + hover 边框提亮；设计经用户两次否决后收敛为纯排版（Lieflat 微图与强调下划线均被否决删除——小卡片信息容量有限，视觉密度交给图表面板）
| 类型 | 文件 | 状态 |
|---|---|---|
| Component | `src/features/dashboard/components/SummaryCards.vue`（6 卡 + 三态 + 响应式网格） | ✅ 已完成 |
| Util | `src/lib/utils/time.ts` 新增 `formatDuration` • barrel 导出 | ✅ 已完成 |
| Tests | `src/features/dashboard/components/__tests__/SummaryCards.test.ts`（3 用例：Skeleton / 数值格式 / Retry） | ✅ 已完成 |
**验收标准：**
1. 已完成 数值与后端一致：六字段直读 `useStatsSummary` 响应（Zod 校验后），`formatDuration` 纯函数映射无换算损耗（组件测试断言 `5400s → 1h 30m`、`86400s → 1d` 等六卡全量映射）
2. 已完成 卡片 loading 互不阻塞：六卡共享**同源 query 一次请求**（`useStatsSummary` 单调用），共享 loading / error 状态；错误时每卡渲染独立 Retry 按钮而非整行冻结
3. 已完成 设备/IDE 筛选穿透：`useStatsSummary` 接收 `StatsFilterParams`（后端 v0.60.0），筛选变化随全局 re-key 刷新，六卡数值即新口径数据（浏览器实测：IDE 过滤后 1h → 过滤口径数值）
**完成记录（v0.20.0，2026-09-01）：**
- 随 D2 框架同批交付，无独立提交；计划原稿 4 卡 → 实际 6 卡（插件端字段全集，用户验收确认）
- 设计迭代 3 轮：Lieflat 微图（发丝面积图 / 24h 点阵）实现后经用户判断「太乱不如原先」整体回退——数据接线（heatmap/hourly 切片）一并撤出卡片，heatmap/hourly 查询保留在 DashboardHome 供图表面板使用；强调下划线经用户质疑「无语义装饰」删除；最终形态为纯排版设计，浅色/深色双模式截图验收
- 审查修复（双轴 ×2）：Retry 按钮不可达修复（isError 曾混入 Skeleton 分支导致错误态无重试路径）、误导性 JSDoc（「Reactive」措辞）修正、accent 标志位删除
- 验证：SummaryCards 3 用例 + 全量 1181/1181；type-check / lint / build 全绿；真实后端浏览器实测（数值渲染 / 双主题截图 / 筛选穿透）
- 版本：随 D2 计入 0.19.0 → 0.20.0（MINOR）

#### D4：编码热力图 HeatmapChart（核心组件） ✅ 已完成
**目标：** 已完成（v0.21.0，2026-09-01；v0.22.1 桶位重标定；v0.36.0 加年份选择器）— GitHub 风格年度日历热力图，ECharts 实现，支持暗色主题。
- [x] ECharts **模块化导入**：`src/components/charts/echarts-setup.ts` 集中注册（`echarts/core` + CanvasRenderer / HeatmapChart / CustomChart / GridComponent / CalendarComponent / TooltipComponent / VisualMapComponent / LineChart / GraphicComponent / BarChart）。**全量导入（\~300KB+ gzip）被明确禁止**——注册表只含各面板实际使用的部件，超集即违规
- [x] GitHub 风格年度日历热力图：`heatmap` 端点（稠密含 0 值日）
- [x] **离散时长桶而非连续色阶**（关键设计）：`<15min / 15–60min / 1–2h / 2–5h / 5–8h / >8h`——精度集中在 1–8h 核心区间。连续色阶会把 20 分钟的一天染得与 8 小时几乎同色；插件端用 `<5m/5–15m/15m–1h/1–3h/3–6h/>6h` 的原始梯度，此处**有意重标定**
- [x] **渲染实现为 custom series**（非内置 heatmap series）：`roundRect` 方格在显式值轴上绘制（ECharts heatmap 引擎忽略 `borderRadius`），方格自适应容器宽高
- [x] 暗色主题：watch `useThemeStore` 切换两套 6 色品牌梯度（亮 / 暗）
- [x] tooltip 显示日期 + 时长；0 值日渲染为空格
- [x] **年份选择器 + 面板级窗口（v0.36.0）**：热力图时间轴由年份选择器独占（`heatmap-years` / `heatmap-months` 端点），与筛选栏 Period 正交；年份状态为本地 ref，不进 URL
- [x] **streak 页脚**：`useStatsStreaks` 的 Current / Max 连击数显示在本卡片页脚（曾为独立 StreaksPanel，v0.30.0 并入热力图；共享 streaks 缓存键）
**验收标准：**
1. 已完成 数据与后端一致（0 值日渲染为空格）——单测 + 真实后端联调（244 稠密点）
2. 已完成 暗色 / 亮色切换无重绘闪烁（theme watch 内重建 option）
3. 已完成 空数据展示占位（ChartSection empty 态）
4. 已完成 **卡片高度稳定**：切年份不再塌陷（v0.36.0 修，见 D2 验收 6）
5. 已完成 年 / 月窗口一致性：`heatmap-months` 列出的每个窗口必有非零数据日（后端同源导出保证），实测 `["2026-09","2026-08","2025-03"]` 各自含 1 / 10 / 3 个非零日
**完成记录：**
- v0.21.0（2026-09-01）初版交付；v0.22.0 加年份选择器（`heatmap-years`）；v0.22.1 桶位重标定（`<15m…>8h`）；v0.30.0 并入 streak 页脚
- 关键取舍：**引入 custom series 而非内置 heatmap**——内置 heatmap 在 calendar 坐标下无法控制方格圆角与尺寸，且 0 值日需要「空格」语义；代价是多注册 `CustomChart` + `GridComponent`
- ECharts 体积由模块化注册表 + Dashboard 路由懒加载共同守住（第七阶段首屏 ≤200KB gzip 预算）

#### D5：时长趋势折线图 TrendChart 已完成（形式与原计划不同） ✅ 已完成
**目标：** 已完成（v0.23.0，2026-09-02；v0.36.0 改为面板级窗口）— 编码时长时间趋势。
> 待确认 **与原计划的偏差（有意，非缺项）**：原计划为「按日 / 周 / 月粒度切换（前端聚合）」。实际交付**不做粒度切换**，改为**面板级自然月窗口选择**（默认 Last 30 days，可切到任一有数据的自然月）——与热力图选年同一层级。理由：粒度切换是「同一段数据换一种聚合」，而用户真正需要的是「回看某个具体月份的形态」；后者用窗口表达更直接，且与热力图的选择器交互一致。前端聚合方案（ISO 周求和 / 自然月求和）**未实现，已从计划中移除**。
- [x] 数据源 = `heatmap` 端点逐日数据（后端无独立 trend 端点）
- [x] 平滑折线 + 渐变面积：`type: 'line'` + `graphic.LinearGradient`（顶部深靛蓝 → 底部渐亮）；网格线用 ECharts `graphic` 元素手绘（需注册 `GraphicComponent`——**未注册曾导致二轮静默失效**）
- [x] 暗色主题随 `useThemeStore` 切换
- [x] **面板级窗口选择器 `TrendMonthSelect`（v0.36.0）**：popover 内含 `Last 30 days`（默认 / 重置）+ 年份行（‹ ›，仅在有数据的年份间移动）+ **12 格月份网格**；用网格而非下拉——年份是单一步进，某年最多 12 项，铺开可见且选项数不随历史增长；**无数据的月置灰不隐藏**（隐藏会让网格在不同年份间跳动）
- [x] 状态为本地 ref（不进 URL），见 D2 验收 5；新 UI 原语 `src/components/ui/popover/`（reka-ui 原语 + 项目样式，**无新增依赖**）
**验收标准：**
1. 已完成 数值与后端一致（直读 heatmap 逐日 points，无前端聚合损耗）
2. 已完成 同源查询：窗口内 60s staleTime 命中缓存，不重复请求
3. 已完成 空数据占位（ChartSection empty 态）
4. 已完成 真机验证（v0.36.0，2621 两列）：默认 → 请求 `start=2026-08-13&end=2026-09-11`；选 Aug 2026 → `start=2026-08-01&end=2026-08-31` 且 **URL 不变**；切 Period 到 Last 90 days 后窗口保留且趋势不重新请求；禁用月与后端列表一致（2026 仅 8/9 月可选）
**完成记录：**
- v0.23.0（2026-09-02）初版：三轮反馈收敛为「线本身是垂直渐变」；`GraphicComponent` 未注册是二轮静默失效的根因
- v0.36.0（2026-09-11）窗口化：卡面标题从 `Coding trend (last 30 days)` 改为 `Coding trend`（窗口由选择器表达，不再写死在标题里）；e2e `TITLES` 同步更新。标题写死「last 30 days」而实际可选月份会直接误导读者，故必须移除

#### D6：语言分布 LanguageDistributionPanel 已完成（形式与原计划不同） ✅ 已完成
**目标：** 已完成（v0.31.0 → v0.35.0，2026-09-10；v0.35.1 重排）— 语言编码时长占比。
> 待确认 **与原计划的偏差（有意，非缺项）**：原计划为「Donut 饼图」（规划名 `LanguageDistChart`）。实际交付为**排名横条**，组件名 `LanguageDistributionPanel`。否决 donut 的理由：角度排序弱、长语言名在图例里被截断、且 `PieChart` 未注册会增包；否决 treemap（大值成色块、小格不可读）。最终形态为「全部语言逐行 + 条长按最长语言归一」。
- [x] `distribution?type=LANGUAGES`（时长降序）
- [x] **全部语言逐行呈现，不截断**；卡片只约束高度（`max-h-[228px]` 内部滚动 + 双端 `mask-image` 渐隐 + 页脚计数）
- [x] 唯一折叠：\<0.1% 进 **Others**（插件口径），hover 用项目 `Tooltip` 列明细（cap 8 + `+N more`）
- [x] 条长按**最长语言**归一（rank 1 铺满轨道，与整体分布陡峭或平坦无关）
- [x] **一条全局渐变**：轨道 `container-type: inline-size` + 条 `background-size: 100cqw`——每行只截取同一条渐变的自己那一段。色标复用 TrendChart
- [x] **Others 与普通语言行完全一致**（同渐变同透明度）——颜色不承载数据，任何 tint/alpha 差异都会重新暗示「颜色有含义」
- [x] 百分比读数 `formatPercent`（`src/lib/utils/percent.ts`）：2 位小数 + 尾零剥离；**极小值精度跟随数值**（有效值绝不印成 `0`，`min(6, ceil(-log10 v)+1)` 位小数，上限对应「1 秒 / 约 6 年」）
- [x] 列宽按「该列可能出现的最大值」定，不按常见值：百分比 `4.5rem`（容 `<0.000001%` ≈ 69.5px）、时长 `6rem`（容 `10000h 59m 59s`）
- [x] 长名截断后 hover 出全名（用 `scrollWidth > clientWidth` **实测**判定，不猜字符数）
**验收标准：**
1. 已完成 数值与后端一致（时长直读）；空数据占位（ChartSection empty 态）
2. 已完成 真机实测（v0.35.0，langtail，2621 两列）：Language 33 行可滚动、Project 9 行且 39 字符名被正确判定截断；条形 rank 1 满轨 784px、所有条共用 1 条渐变、`backgroundSize: 783.5px 100%`（证明 cqw 解析到轨道宽）
3. 已完成 极小份额读数（v0.34.3）：拦截响应注入 1 秒级语言，行读数 `0.000012%` 未溢出轨道（列宽 4.5rem 留余量），浮窗三条均为 `0.000004%`。**原缺陷**：两位小数一律印成 `0%`——红绿验证回退后新测试报 `Others0% 12s`（正是用户所述）
4. 已完成 卡片高度（v0.34.2）：视口 `228px` → 卡片 **321px**（高度预算：固定 chrome 92px = 32 padding + 18 标题 + 16 标题间距 + 8 间距 + 18 页脚）；两列与单列均验
**完成记录：**
- v0.31.0（2026-09-10）上线：排名横条 + 0.1% 折叠 Others + `% · duration` 尾标
- v0.33.0：Top-8 窗口方案（后被 v0.34.0 的全量列表取代）
- v0.34.0：**全部语言逐行**（无行数上限），卡片用内部滚动 + 双端 mask 渐隐 + 页脚计数限高；移除行内原生 `title`
- v0.35.0：抽出共享实现（见下）；v0.35.1 按行重排（Language / Project 同行）
**共享实现（v0.35.0）——第二个分类维度出现时才做，非投机抽象：**
| 层 | 文件 | 职责 |
|---|---|---|
| 行模型 | `src/features/dashboard/composables/useRankedDistribution.ts` | 归一 / 0.1% 折叠 / 行模型 |
| 渲染 | `src/features/dashboard/components/RankedDistributionList.vue` | 轨道 / 渐变 / 滚动 / 浮窗 / a11y |
| 读数 | `src/lib/utils/percent.ts`（`@/lib/utils` 导出） | `formatPercent`（精度规则见 D6 上条） |
| 面板 | `LanguageDistributionPanel.vue` / `ProjectDistributionPanel.vue` | 只保留各自 query 与文案 |
理由：排名、折叠、渐变、精度**不可能只改一处**——两份实现必然漂移。

#### D7：测试覆盖 ✅ 已完成
**目标：** 已完成 — 对齐项目测试模式（Vitest + @vue/test-utils + Playwright `page.route()`，**非 MSW**）。
**当前基线（v0.37.0，2026-09-12 实测）：** 单元测试 **1286 / 1286 passed**（84 files）；dashboard 相关测试文件 15；E2E spec 16 个；type-check / lint / build 全绿。
**单元测试（Vitest）：**
- [x] `src/lib/api/__tests__/stats.test.ts`：请求参数（method / URL / query 含 timezoneOffset，deviceId / type / limit 按需）与响应解包（14 用例）
- [x] `src/lib/schemas/__tests__/`：stats 响应 Schema 运行时校验（含 `unlockedAt` nullable 边界）
- [x] `src/composables/__tests__/useStats.test.ts`：queryKey 隔离 / staleTime / MaybeRefOrGetter 响应式 re-key（+8 用例）
- [x] `src/features/dashboard/composables/__tests__/useDashboardFilters.test.ts`（15 用例）：预设派生 / URL 同步 / **面板级窗口断言 `mockReplace` 未被调用**（回归守卫）
- [x] `src/features/dashboard/composables/__tests__/useRankedDistribution.test.ts`：归一 / 0.1% 折叠 / Others 聚合
- [x] 组件测试（11 文件）：`SummaryCards` / `ChartSection` / `DashboardFilters` / `HeatmapChart` / `TrendChart` / `TrendMonthSelect` / `LanguageDistributionPanel` / `ProjectDistributionPanel` / `HourlyPanel` / `TimeOfDayPanel` / `WeekHourPanel`；另有纯逻辑模块测试 2 文件（`heatmap-window` / `week-hour-matrix`），另有 `RecentSessionsPanel` / `session-groups` 两文件随 D8 加入，合计 dashboard 相关 **15 文件**（`axis-scale` 为纯函数模块，由图表组件测试间接覆盖）
**E2E 测试（Playwright）：**
- [x] `e2e/dashboard/heatmap-layout.spec.ts`（4 用例）：**钉住容器查询的布局契约**——`TITLES` 必须是渲染顺序（y 单调性断言依赖它），2 列测试断言成对行共行，并断言 **Long-term trend 独占整行**（`width > heatmap.width * 1.8`）；当前 9 面板：Language / Project、Heatmap / Trend、Long-term（整行）、Week-hour / Hourly、Time of day / Recent sessions。**改面板顺序必须同步更新它**（`e2e/dashboard/heatmap-layout.spec.ts:19-32,68-90`）
- [x] `e2e/vue.spec.ts`：认证后访问冒烟
- [x] 其余 14 spec：auth（4）/ api-keys（7）/ devices（3）
**验收标准：**
1. 已完成 单元测试全绿 — **1286/1286（84 files）**
2. 已完成 组件测试覆盖三态（loading / error / empty）与交互
3. 已完成 E2E 覆盖 dashboard 布局契约（`heatmap-layout.spec.ts`）+ 全局冒烟
4. 待办 **Lighthouse 可访问性 ≥ 90**：API Key 页实测 91/100（v0.15.2）；**Dashboard 页未单独审计**——可作后续小项
5. 待办 **暗色切换 E2E**：暗色验证依赖 CDP `page.emulateMediaFeatures`，已在真机手工验证，**未固化为 E2E 用例**
**测试方法学（踩过的坑，务必沿用）：**
- **暗色验证必须用 CDP**：`page.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}])`——`App.vue` 挂载时 `setTheme('auto')` 会覆盖 localStorage 注入
- **截图像素对比不可靠**：无交互时基线同样在变（滚动偏移 / 合成噪声），曾据此得出「只有趋势卡片变化」的**错误结论**。可靠判据：① 各图表 canvas 的 `toDataURL()` 指纹（先测噪声基线）② 包装每个组件实例的 `render` 函数计数
- **布局类修复必须在两种宽度都验**：两列布局下 grid stretch 让同排邻居撑住行高，会**掩盖**高度塌陷；单列才显形
- **占位态不得改变卡片高度**：用 ResizeObserver 测数据分支（不能用生命周期钩子——插槽图表尺寸是异步的），把高度带进 loading / error / empty，且 loading 期间不隐藏 `#actions`

#### D8：近期会话 RecentSessionsPanel 已完成（计划外增补） ✅ 已完成
**目标：** 已完成（v0.37.0，2026-09-12）— 把 D1 建好但**长期没有 UI 引用**的 `/stats/recent` 契约层接上，成为第 8 张面板（与 Time of day 同行配对）。
**非插件端 parity。** 插件端的 `RecentActivityDataProvider` 渲染的是「最近 30 天活动图」，不是会话列表——因此本面板没有可参照的先例，设计完全由**真实数据**推导。三条结论都来自实测而非偏好：
- **按本地日分组。** `startTime` 是 UTC；`2026-09-08T20:00Z` 在 UTC+8 是**次日** 04:00。分组必须取解析后的本地日期，一旦退化成切 ISO 字符串就会归错天，且与其余按 `timezoneOffset` 本地化的面板自相矛盾。
- **只显示条数，不显示日时长合计。** 并行会话合法，其时长在墙钟上**必然重叠**，合计会报出比实际投入更多的时间（与分类分布不展示 Total 同一道理）。
- **不用横条。** 条长只在共享刻度下有意义，而会话时长彼此独立——横条会暗示一个并不存在的比例。
- 端点**不接受 `start`/`end`**（仅 `limit`/`deviceId`/`ideName`），故本面板跟随来源筛选（设备 / IDE），**有意不跟随**筛选栏的 Period：「最近 N 条」本身就是滚动窗口，日期范围对它没有意义。
**实现与共享：**
- `session-groups.ts`（纯函数）：本地日分组、**全序**排序（时间 → 项目 → 语言 → `sessionId`）、日标题文案、a11y 摘要。
- **`ScrollFadeList.vue`（新共享外壳）**：滚动区从 `RankedDistributionList` 中抽出，二者共用。抽取时机是**第二个列表需要它时**，非投机——这正是两处必然漂移的代码（a11y 契约、`mask-image` 渐隐、悬浮滚动条）。分布面板回归 18/18 通过，证明抽取未改行为。
- 复用共享格式化：`DEFAULT_RECENT_LIMIT`（不再自造第二个 `20`）与 `formatDateTime`（不再内联日期格式化）。
**验收标准：**
1. 已完成 时区正确性：UTC `20:00Z` 归入**本地次日**分组（真机读数 `9/9/2026, 4:00:00 AM`）；测试固定 `TZ=Asia/Shanghai` 并断言字面量——**已用「改回 UTC 切片」验证会红**（原稿的断言由被测函数自身推导，属同义反复，在 UTC 的 CI 上永不失败）
2. 已完成 并列时间稳定：同秒、同项目、同语言的会话由 `sessionId` 定序（补测试）
3. 已完成 脏数据防御：`startTime` 不可解析时**丢弃该行**而非产出 `Invalid Date NaN` 分组（Schema 是裸 `z.string()`，该值可达；补测试）
4. 已完成 长项目名截断并保留全名：真机实测 `scrollWidth 241 > clientWidth 130`，`title` 保留完整名称
5. 已完成 不出现任何时长合计：页脚只给「Latest 20 sessions across 3 days」+ `scroll for more`
6. 已完成 卡片高度与配对：2621px 两列下 **321px**；v0.37.0 时与 Time of day 同行（当时共 8 面板）。后加入的 **Long-term trend 独占整行**，因此当前 9 面板并非「每行皆成对」（`src/features/dashboard/views/DashboardHome.vue:193-199`、`e2e/dashboard/heatmap-layout.spec.ts:74-80`）
**完成记录（v0.37.0，2026-09-12）：**
- 真机核对（langtail，2621 两列）：20 行 / 3 组（`Sep 9`、`Aug 22`、`Aug 20`）；窄宽下 40 字符项目名实测截断且 `title` 保留全名
- 实施中**自查出并修的自身缺陷**：日标题原设计为 `sticky top-0`，实测其文本落在滚动区 **2–20px**，正处外壳顶部 18px 渐隐带内——**刚钉住就被淡化**，恰好毁掉它存在的意义；改为随列表正常滚动（教训入 `dashboard-visualization/practices.md`）
- 双轴代码审查（Standards + Spec）合计 14 项发现，11 项已修、3 项经评估保留（无 ChartSection 集成测试先例、jsdom 无布局故截断仅能真机验证、外壳抽取属计划外但判定应做）
- 测试 +20 → **1286/1286**（84 files）；type-check / lint / build / e2e 全绿
- 版本 0.36.1 → **0.37.0**（MINOR），develop 6 提交 + master 逐个 cherry-pick 5 个非 AI 提交，两分支 clean

#### Dashboard 交付清单
| 子任务 | 核心产出 | 状态 |
|---|---|---|
| D1：API 契约层 | `lib/schemas/stats.schema.ts` • `lib/api/stats.ts` • composables（timezoneOffset 自动跟随浏览器） | ✅ 已完成（v0.19.0；实际 10 个 composable + 7 端点全建） |
| D2：DashboardView 框架 | 筛选栏（All time 默认 + 日期范围 + 设备/IDE 筛选）+ URL SearchParams 同步 + 双列 grid 布局（三态）+ 面板级窗口隔离 | ✅ 已完成（v0.20.0；v0.36.0 重构状态层） |
| D3：统计概览卡片 | summary 端点 → 6 张卡片（今日 / 日均 / 本周 / 本月 / 本年 / 总时长，秒 → 可读格式 + Retry） | ✅ 已完成（v0.20.0） |
| D4：热力图 （重点） | `HeatmapChart.vue`（ECharts 模块化导入 + GitHub 风格 + 离散时长桶 + 暗色主题 + 年份选择器 + streak 页脚） | ✅ 已完成（v0.21.0 → v0.22.1） |
| D5：趋势折线图 | `TrendChart.vue`（heatmap 逐日数据 + 平滑线 + 渐变面积；面板级自然月窗口**取代**原计划的日/周/月粒度切换） | ✅ 已完成（v0.23.0；v0.36.0 窗口化） |
| D6：语言分布 | `LanguageDistributionPanel.vue`（distribution?type=LANGUAGES + 排名横条**取代**原计划的 Donut；共享 `RankedDistributionList`，Project 面板同源） | ✅ 已完成（v0.31.0 → v0.35.1） |
| D7：测试覆盖 | Unit（1286）+ Component（15 文件）+ E2E（`heatmap-layout.spec.ts` 等 16 spec） | ✅ 已完成 |
**计划外增补（原计划未列，实际交付）：**
- **时间轴分布 `TimeOfDayPanel.vue`**（v0.28.0 上线，v0.30.0 重设计）：4 桶胶囊（后端 v0.65.0，本地时区，**桶和 == **`**summary.total**`）+ 固定信息条锚定段中心；虚拟标尺已删（时钟刻度与占比天然错位）
- **星期 × 小时矩阵 `WeekHourPanel.vue`**（v0.24.0）：7×24 手绘方格（ECharts custom series，格子正方形、连续色阶按窗口峰值动态缩放，与插件语义一致）
- **每小时均值 `HourlyPanel.vue`**（v0.25.0，v0.26.0 接入窗口）：24 柱图 + 共享 Y 轴 helper；架构修正——面板为纯图表组件，由父级持有 query 与 ChartSection（**自包装会导致图表初始化失败**）
- **项目分布 `ProjectDistributionPanel.vue`**（v0.35.0）：与 Language 同形式（排名横条），复用共享实现
- **容器查询响应式布局**（v0.29.0）：面板卡 ≥830px 才两列（`@container/page` + `@[1684px]/page:grid-cols-2`），Summary 行 ≥1430px 才六列；实测 1600/1920/2048/2621 → 面板 1/1/2/2 列。**容器查询的声明必须在祖先层**（cannot self-query）
- **面板顺序重排**（v0.35.1 → 现为 9 面板）：第 1 行 Language / Project、第 2 行 Heatmap / Trend、**第 2b 行 Long-term trend 独占整行（`@[1684px]/page:col-span-2`）**、第 3 行 Week-hour / Hourly、第 4 行 Time-of-day / Recent sessions。顺序在 `src/features/dashboard/views/DashboardHome.vue:186-201` 模板中即为布局（单 grid，仅 Long-term 有 span 特例）
#### 风险与开放问题
| 项 | 风险 | 缓解措施 |
|---|---|---|
| ECharts 体积 | 全量导入 \~300KB+ gzip，冲击首屏 ≤200KB 预算（第七阶段） | ✅ 已落实：`src/components/charts/echarts-setup.ts` 单一注册表，只注册实际使用的部件；Dashboard 路由懒加载已隔离 chunk |
| 设备筛选不可行 | （已解决）原风险：统计端点按 user 聚合无 deviceId；ctt-server v0.58.0 已落地 origin_device_id + 全端点 deviceId 过滤 + DEVICES 分布 | ✅ 已落实：D2 筛选栏设备筛选；设备列表复用既有 devices API；带筛选请求为实时聚合，staleTime 保持 30s 未配长 |
| 趋势数据源 | 后端无独立 trend 端点 | ✅ 已落实：复用 heatmap 逐日数据；**未做前端粒度聚合**（见 D5 偏差说明），改为面板级自然月窗口 |
| 分类分布超线性 | 多语言 / 多项目并行导致桶和 ≥ 真实活动时长 | ✅ 已落实：分类分布（LANGUAGES / PROJECTS）**不展示 Total**——该数字无业务含义；时间轴分布（TIME_OF_DAY）守恒，可展示 |
| 极小份额读数 | 两位小数把真实存在的极小值印成 `0%` | ✅ 已落实（v0.34.3）：`formatPercent` 精度跟随数值，上限 6 位；百分比列宽按最大输出 `0.000000%` 定 |
| 卡片高度塌陷 | 占位态替换图表 + 隐藏 actions 导致切窗口时卡片跳动 | ✅ 已落实（v0.36.0）：ResizeObserver 测高 + `minHeight` • `#actions` 全程挂载 |
| recent / achievements 无面板 | 两个端点已建契约层但当初 UI 未接入，用户不可见 | ✅ 已解决：近期会话随 **v0.37.0（D8）** 上线；成就**未作为 Dashboard 面板**，而是做成**独立页面 `/achievements`**（67 徽章 / 14 阶梯 / 周期历史），侧边栏已加入口 |
| 国际化 | 面板内文案英文硬编码 | ✅ 已解决（2026-10-27 · v0.67.1）：统计面板文案、九个面板标题、图表提示/坐标轴/图例/无障碍摘要、年月选择器与周几轴均已走词条；切语言即时重绘 |

### 第四阶段：设备管理 ✅ 已完成
### 目标与边界
Web 端设备管理只做**展示与吊销**，不做设备注册入口——设备由 JetBrains 插件注册（插件绑定 API Key 后自动调用注册端点）。API Key 的「查看（脱敏） / 生成（一次性明文） / 吊销」三项已在「API Key 管理」章节完整交付（v0.11.0 – v0.15.2），本阶段不重复实现，仅展示由插件注册的设备。
> **后端能力（已就绪 v0.48.0，2026-08-28 发布 develop + master）：** `GET /api/v1/devices`（列表，按 lastSeenAt 倒序；空列表返回空数组）/ `DELETE /api/v1/devices/{deviceId}`（吊销设备，撤销其名下全部 refresh token，记录保留用于审计）/ `POST /api/v1/devices`（注册，Web 端一般用不到，限速 10 次/小时/用户）。
> **核心复用：** `lib/api/instance.ts`（JWT Bearer 自动注入 + 401 拦截）/ `RestApiResponseSchema`（解包）/ TanStack Query（`staleTime: 30s`）/ `shadcn-vue`（Badge / Dialog / Skeleton）/ Sonner toast。

#### L：设备列表页骨架 ✅ 已完成
**目标：** `/devices` 路由 + 设备卡片列表 + 加载 / 错误 / 空三态。
> 📌 **接口**：`GET /api/v1/devices`（列表，JWT 认证，按 lastSeenAt 倒序；空列表返回空数组非 null）
**1. Schema 层**
- [x] `DeviceSchema`：`id`（UUID）/ `deviceName` / `platform` / `ideName` / `ideVersion` / `appVersion`（后五项 `nullable().default(null)`——后端 Jackson `non_null` 省略空字段，单独 `nullable()` 会抛错）/ `createdAt` / `lastSeenAt`（ISO 8601 UTC）
- [x] `DeviceListSchema`（数组）/ `DeviceListResponseSchema`（RestApiResponse 包裹）/ `DeviceRevokeResponseSchema`；TS 类型从 Schema 推导（`z.infer`），禁止手写 interface
**2. API 层（`src/lib/api/devices.ts`）**
- [x] `listDevices(): Promise<DeviceList>` — `GET /api/v1/devices`，`RestApiResponseSchema` 解包后经 `DeviceListSchema` 校验；TanStack Query key：`['devices']`，`staleTime: 30s`
**3. 页面与组件**
- [x] `src/features/devices/views/DeviceListView.vue`：四态视图——Skeleton 加载（3 个占位卡片）/ Error 态（AlertTriangle + Retry）/ 空态（「No devices registered」+「Devices will appear here when you log in from a new device.」）/ 设备卡片列表
- [x] 卡片内容：平台图标（Windows / macOS / Linux / Android / iOS / Web 映射）+ 显示名（`deviceName` → `ideName + ideVersion` → 「Unknown Device」降级）+ `Active` / `Inactive` Badge（lastSeenAt 距今 7 天阈值判定）+ 平台 / IDE 版本 / 相对时间（内联 `formatLastSeen`：Just now / Nm ago / Nh ago / Nd ago / 日期）
- [x] 路由 `/devices`（`src/router/modules/devices.ts`，requiresAuth + AppLayout）；侧边栏 Devices 入口（`AppSidebar.vue`，Monitor 图标）
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Schema | `src/lib/schemas/device.schema.ts` | ✅ 已完成 |
| API | `src/lib/api/devices.ts`（`listDevices`） | ✅ 已完成 |
| Composable | `src/composables/useDevices.ts`（`useDevices`，queryKey `['devices']`，30s staleTime） | ✅ 已完成 |
| Page | `src/features/devices/views/DeviceListView.vue` | ✅ 已完成 |
| Router | `src/router/modules/devices.ts` • `AppSidebar.vue` 入口 | ✅ 已完成 |
**验收标准：**
1. 已完成 `/devices` 未登录跳转 `/auth/login?redirect=/devices`（auth guard）
2. 已完成 空列表展示空态引导；有数据按 lastSeenAt 倒序渲染卡片
3. 已完成 平台图标 / Active-Inactive 状态 / 相对时间正确
**完成记录（2026-04-30，a3250f9，与 leaderboard 同批引入）：**
- 早期骨架实现，早于认证 v0.5.x / API Key v0.11.x 模块；Schema 经 816d55c / 00200ee 修复（Jackson `non_null` 省略字段需 `nullable().default(null)`）
- 空态文案为「Devices will appear here when you log in from a new device.」——未做「安装插件」引导（与后端契约一致：Web 端无创建入口）；是否补充安装引导链接见 N 节评估

#### M：设备吊销流程 ✅ 已完成
**目标：** 列表行末「Revoke」→ 二次确认 Dialog → 调用 DELETE → 刷新列表 + toast。
> 📌 **接口**：`DELETE /api/v1/devices/{deviceId}`（200，RestApiResponse 包裹，无 data；撤销设备名下全部 refresh token，记录保留用于审计）
**1. API 层（`src/lib/api/devices.ts`）**
- [x] `revokeDevice(deviceId): Promise<void>` — `DELETE /api/v1/devices/${deviceId}`；`useRevokeDevice`（`src/composables/useDevices.ts`）成功后 `invalidateQueries({ queryKey: ['devices'] })` + `toast.success('Device revoked successfully')`
**2. 页面与组件**
- [x] 行末 Revoke 按钮（destructive 样式，`isPending` 禁用防双击）
- [x] 二次确认 Dialog：标题「Revoke Device Access」+ 设备名 + 说明「This action cannot be undone. The device will need to log in again to regain access.」；Cancel / destructive 确认按钮（loading + spinner）
- [x] 成功：关闭 Dialog + query invalidation 刷新 + toast；失败：`getErrorMessage` 兜底 toast
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| API | `src/lib/api/devices.ts`（`revokeDevice`，DELETE） | ✅ 已完成 |
| Component | `DeviceListView.vue` 内联 Revoke Dialog（区别于 API Key 模块独立的 `RevokeApiKeyDialog`——设备模块为内联实现） | ✅ 已完成 |
**验收标准：**
1. 已完成 吊销设备后列表刷新（设备记录保留，无独立「已吊销」状态字段——后端语义：吊销 = 终止会话，非删除；前端可依据后续刷新判断）
2. 已完成 pending 期间按钮禁用防双击
**完成记录（2026-04-30，a3250f9）：**
- 与 L 同批实现；吊销后为 invalidate 刷新（非计划原稿的「乐观更新」，按实际实现记录）

#### N：错误码映射与边界打磨 ✅ 已完成
**目标：** 已完成（v0.18.0，2026-08-29）— 补齐设备场景错误码映射与加载 / 交互边界，对齐 API Key 模块（J 节）既有标准。
**错误码映射（对齐后端契约 v0.48.0）：**
- [x] `409 DEVICE_001` → 新增映射「Device already registered to another user.」——已加入 `mapApiErrorCode`（`src/lib/utils/api-error.ts`）；Web 端无注册入口，属防御性处理
- [x] `404 COMMON_002` → **核实后端运行时行为后全局修正**：原「Too many requests」为历史遗留映射——实测后端 429 真实返回 `RATE_LIMIT_001`（非 COMMON_002，v0.16.19 已核实），COMMON_002 按 `ErrorCode.java` 官方定义为 404 Resource not found。已修正为通用 not-found 文案「The requested resource was not found or you do not have access to it.」（BOLA 风格，不泄露资源是否存在，对齐 AUTH_010）。设备 404 场景直接命中，无需前端场景区分；后端 AuthController / EmailVerificationController 限流处误用 COMMON_002 仅为 swagger 示例问题，运行时不受影响
- [x] `429 RATE_LIMIT_001` → 复用 `getRetryAfterSeconds` 读秒 toast（既有，J 节实现，本次回归验证）
- [x] `401 AUTH_002 / AUTH_010 / AUTH_011 / AUTH_021` → 走全局拦截器 / 统一提示（既有，未改动）
**边界与打磨：**
- [x] Skeleton ≥300ms 防闪烁：DeviceListView 复刻 ApiKeysView 模式（`showSkeleton` + 定时器 + watch 门控，缓存后台刷新不重现，卸载清理），成功 / 错误 / 缓存三路径均有 fake-timer 测试
- [x] Revoke Dialog 焦点管理确认：reka-ui 默认聚焦 footer 首个 tabbable（Cancel）防误触，无需 `open-auto-focus`（区别于 AlertDialog）；行级 `aria-label="Revoke {deviceName}"`；相对时间 `title` 悬浮绝对时间（`formatDateTime`）
- [x] 相对时间：已抽公共 util `src/lib/utils/time.ts`（`formatRelativeTime` / `formatDateTime`，barrel 导出），DeviceListView + ApiKeysView 统一复用（不引入 dayjs，R12）；粒度统一为 30d / 12mo / locale-date 回退（替代 DeviceListView 原 7 天截断）
- [x] 空态文案评估：**已补充「安装插件」引导**——空态新增「Install the JetBrains plugin」链接（`as-child` Button + `target="_blank"` 指向插件仓库 README）；后端契约确认 Web 端无注册入口，保留「Devices will appear here when you log in from a new device.」
- [x] 响应式：卡片式布局天然适配移动端（确认无需改动）
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Error | `src/lib/utils/api-error.ts`（COMMON_002 修正为 not-found + 新增 DEVICE_001） | ✅ 已完成 |
| Util | `src/lib/utils/time.ts`（新建 `formatRelativeTime` / `formatDateTime`）+ `src/lib/utils/index.ts` barrel 导出 | ✅ 已完成 |
| Page | `src/features/devices/views/DeviceListView.vue`（Skeleton 防闪烁 + aria-label + 悬浮时间 + 空态引导 + 公共 util 复用） | ✅ 已完成 |
| Page | `src/features/settings/views/ApiKeysView.vue`（删除内联 format，复用公共 util；success-description 箭头参数显式标注 `(name: string)`） | ✅ 已完成 |
| Tests | `src/lib/utils/__tests__/time.test.ts`（新建）• `DeviceListView.test.ts`（新建）• `api-error.test.ts`（+DEVICE_001 / COMMON_002 / RATE_LIMIT_001 映射） | ✅ 已完成（+26 → 1102/1102） |
**验收标准：**
1. 已完成 设备 404 / 409 / 429 均有对应文案（DEVICE_001 / COMMON_002 not-found / RATE_LIMIT_001 映射单测覆盖），无未处理 promise
2. 已完成 加载态 ≥300ms 防闪烁（fake-timer 测试：快速成功 / 错误 / 缓存后台刷新三路径）；Dialog 焦点正确（reka-ui 默认聚焦 Cancel）
**完成记录（v0.18.0，2026-08-29）：**
- 实测后端 v0.48.0（真实注册 + mailpit 登录态）：确认 429 返回 `RATE_LIMIT_001`，COMMON_002 限流映射为无依据历史遗留 → 全局修正为 not-found 通用文案（BOLA 风格）；后端 swagger 文档误用 COMMON_002 为示例问题，运行时不受影响，无需前端场景区分
- 时间格式化抽公共 util（time.ts）：DeviceListView（原内联 `formatLastSeen` 7 天截断）与 ApiKeysView（原内联 `formatRelativeTime`）统一为 30d / 12mo 粒度
- **vue-tsc gotcha**：format 辅助移出 SFC 后，template 内联箭头函数（`:success-description="(name) => ..."`）丢失函数型 prop 的上下文类型推断 → TS7006，显式标注 `(name: string)` 修复
- 测试 +26 → 1102/1102（64 files）；type-check / build / lint 全绿
- 浏览器实测：空态 + 安装插件链接、设备卡片（名称 / 平台 / 相对时间 / Active badge）、Revoke aria-label、吊销 Dialog 内容、相对时间 hover 绝对时间；`截图 ~/Pictures/screenshots/v0.18.0-device-list.png`
- 版本 0.17.3 → 0.18.0（develop + master cherry-pick，非 AI 内容）

#### O：测试覆盖（Unit + Component + E2E） ✅ 已完成
**目标：** 已完成（v0.18.1 + v0.18.2，2026-08-30）— 设备管理核心链路有自动化保障，对齐 API Key 模块（K 节）模式：Vitest + @vue/test-utils + Playwright `page.route()`（非 MSW）。
**单元测试（Vitest）：**
- [x] `src/lib/api/__tests__/devices.test.ts`（7 用例）：Mock `apiFetch`，验证 `listDevices`（GET / 响应解包 / 空数组 / non_null 字段省略默认 null / 错误传播）与 `revokeDevice`（DELETE / URL 构造 / 不解析 envelope 返回 void / 错误传播）
- [x] `src/lib/schemas/__tests__/device.schema.test.ts`（10 用例）：Zod 校验（合法通过、`deviceName=null` 通过、字段缺失（Jackson non_null 省略）默认 null、非 UUID / 缺 createdAt / 缺 lastSeenAt / 空 id 拒绝、列表空数组 / 非数组 / 含非法元素拒绝，`safeParse` 断言）
- [x] `src/composables/__tests__/useDevices.test.ts`（6 用例）：`useDevices` query（queryKey `['devices']` / 30s staleTime / listDevices 委托）+ `useRevokeDevice` mutation（payload `{deviceId}` / 成功 invalidate + success toast / 失败不 invalidate + error toast）
**组件测试（@vue/test-utils）：**
- [x] `src/features/devices/views/__tests__/DeviceListView.test.ts`（11 用例，v0.18.0 建立，v0.18.1 适配）：列表渲染、Skeleton ≥300ms 门控（快速成功 / 缓存后台刷新 / 错误三路径）、空态 + 安装引导链接、Error 态 + Retry、Active / Inactive 标签、显示名降级、Revoke 按钮 aria-label、Dialog 二次确认 / 取消 / 关闭、pending 禁用
**E2E 测试（Playwright `page.route()`）：**
- [x] `e2e/devices/list.spec.ts`：进入 `/devices` → 空态 + 「Install the JetBrains plugin」链接；mock 返回 3 条 → 卡片渲染（名称 / 平台 / 相对时间 / Active-Inactive / IDE 名回退）；Revoke aria-label
- [x] `e2e/devices/revoke.spec.ts`：吊销设备 → 二次确认 Dialog（设备名）→ 确认 → toast + 列表刷新（被吊销设备消失）；取消不吊销
- [x] `e2e/devices/errors.spec.ts`：列表 404 COMMON_002 / 网络断开 → ErrorState + Retry；吊销 404 COMMON_002 → not-found toast（Dialog 保持打开）、吊销 409 DEVICE_001 → 设备占用 toast
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| 单元测试 | `src/lib/api/__tests__/devices.test.ts` • `src/lib/schemas/__tests__/device.schema.test.ts` • `src/composables/__tests__/useDevices.test.ts` | ✅ 已完成（+23） |
| 组件测试 | `src/features/devices/views/__tests__/DeviceListView.test.ts`（v0.18.0 建立，v0.18.1 适配返回结构） | ✅ 已完成 |
| E2E 测试 | `e2e/devices/fixtures.ts` • `helpers.ts` • `list.spec.ts` • `revoke.spec.ts` • `errors.spec.ts`（9 用例） | ✅ 已完成 |
| 支撑 | `src/features/devices/views/DeviceListView.vue`（新增 `data-testid=device-list` / `device-card`，对齐 ApiKeysView 定位模式） | ✅ 已完成 |
**验收标准：**
1. 已完成 单元 + 组件测试全绿 — 1126/1126（67 files，+23）
2. 已完成 E2E 覆盖列表 / 吊销 / 错误路径（对齐 api-keys 套件结构）— 9/9（chromium）
**完成记录（v0.18.1 + v0.18.2，2026-08-30）：**
- 单元 + 组件测试 v0.18.1；E2E 套件 v0.18.2
- **一致性修复（测试暴露）**：`useRevokeDevice` 原直接返回 `useMutation(...)`，与 `useRevokeApiKey` 的 `{ mutation }` 约定不一致 → 统一为 `{ mutation }`，DeviceListView.vue 调用与测试 mock 同步适配；该约定记入 systemPatterns
- **E2E 环境 gotcha**：本机 `CI=true` 使 Playwright 走 preview（4173）且残留进程阻塞启动 → 用 `env -u CI` 复用 dev server（5173）；列表错误用例的 `page.reload()` 在 mock token 下会跳回登录页 → 改为首个导航前注册失败 route（项目模式）
- 验证：type-check / build / lint 全绿；单测 1126/1126 + 设备 E2E 9/9
- 版本 0.18.0 → 0.18.1（单测/组件）→ 0.18.2（E2E），develop + master cherry-pick，非 AI 内容

#### 设备管理交付清单
| 子任务 | 核心产出 | 状态 |
|---|---|---|
| L：设备列表页骨架 | 路由 `/devices` • Schema + `listDevices` • 四态视图 + 侧边栏入口 | ✅ 已完成（2026-04-30） |
| M：设备吊销流程 | `revokeDevice` API（DELETE）+ 二次确认 Dialog + invalidate 刷新 + toast | ✅ 已完成（2026-04-30） |
| N：错误码映射与边界打磨 | DEVICE_001 / COMMON_002 / RATE_LIMIT_001 映射 + Skeleton 防闪烁 + a11y + 空态引导 + 公共时间工具 | ✅ 已完成（v0.18.0，2026-08-29） |
| O：测试覆盖 | Unit + Component + Playwright E2E（`page.route()` mock） | ✅ 已完成（v0.18.1 + v0.18.2，2026-08-30） |
**全部子任务交付完毕（v0.18.2 止）**：N 节在 v0.18.0 交付错误码映射与边界打磨；O 节在 v0.18.1（单元 + 组件）与 v0.18.2（E2E）补齐测试覆盖。API Key 查看 / 生成 / 吊销已在「API Key 管理」章节交付（v0.11.0 – v0.15.2），本阶段不含。

#### 风险与开放问题
| 项 | 风险 | 缓解措施 |
|---|---|---|
| COMMON_002 歧义 | 后端 ErrorCode 官方定义 404 Resource not found，但 AuthController / EmailVerificationController 在限流场景误用 COMMON_002（应为 RATE_LIMIT_001） | ✅ 已解决（v0.18.0）：实测后端 429 返回 RATE_LIMIT_001，确认 COMMON_002 限流映射为无依据历史遗留 → 全局修正为 not-found 通用文案（BOLA 风格）；后端 swagger 误用仅为示例，运行时不受影响，无需前端场景区分 |
| 无「已吊销」状态字段 | 后端吊销不删记录、无独立状态字段，前端无法区分「活跃但离线」与「已吊销」 | 已完成 已按契约实现：Active / Inactive 以 lastSeenAt 7 天阈值判定；吊销后记录仍在列表，前端依据后续刷新判断 |
| 设备注册冲突 | `409 DEVICE_001` 设备已绑定其他账号（Web 端注册场景，插件侧一般不触发） | ✅ 已解决（v0.18.0）：DEVICE_001 已加入 `mapApiErrorCode` 映射，防御性处理；Web 端无注册入口 |
| 时间显示 | 后端 UTC，用户看本地时间 | ✅ 已解决（v0.18.0）：抽公共 `formatRelativeTime` / `formatDateTime`（`src/lib/utils/time.ts`，barrel 导出），DeviceListView + ApiKeysView 统一复用（不引入 dayjs，R12） |
| 测试缺失 | 设备模块曾无任何单测 / 组件 / E2E（与 API Key 模块差距明显） | ✅ 已解决（v0.18.1 + v0.18.2）：单测 +23（API 7 / Schema 10 / composable 6）、组件 11、E2E 9，对齐 K 节模式 |
#### 整体验收标准
- [x] 冒烟：列表 → 吊销 → 刷新，无控制台报错、无未处理 promise — E2E revoke.spec 完整覆盖（确认 → toast → 列表刷新）；真实后端（v0.48.0）已实测列表渲染与吊销 Dialog 打开
- [x] 设备 404 / 409 / 429 错误路径均有文案与测试覆盖（N + O）— 映射单测 + E2E errors.spec（列表 404 / 网络断开 → ErrorState + Retry；吊销 404 / 409 → toast）
- [x] 与后端 dev 环境完成完整真实联调（swagger-ui `localhost:8080/ctt-server/swagger-ui）——后端` v0.48.0 已发布）— 已部分实测（注册设备 / 列表渲染 / 吊销 Dialog 打开，2026-08-29），完整冒烟（吊销确认 → 列表刷新）待执行
- [x] README 补充 `/devices` 路由说明 — 已并入 README「已完成 Implemented Features」Device Management 行（含错误映射 / 骨架防闪烁 / 空态引导 / 公共相对时间）
- [x] 单元 + 组件 + E2E 测试全绿 — 1126/1126 单测（67 files）+ 9/9 设备 E2E（chromium）
**验收结论：已完成 基本达成（v0.18.2 止），1 项待办** — 4/5 达标；剩余「真实后端完整吊销联调」待执行
#### 相关文档
- `dev-docs/sync/frontend-integration.md`（ctt-server，设备注册章节）— 权威接口契约
- ctt-server v0.48.0 — 后端设备管理模块交付记录（GET / DELETE /api/v1/devices）
- `src/lib/utils/api-error.ts` — 错误码映射（DEVICE_001 / COMMON_002 not-found / RATE_LIMIT_001，v0.18.0）
- `src/lib/utils/time.ts` — 公共相对 / 绝对时间格式化（v0.18.0）

### 第五阶段：排行榜 ✅ 已完成（规划 v1，2026-08-31；契约基准已随 ctt-server 推进）

> ⚠️ **本节下方的 L1–L5 原稿已按 2026-12 代码校正**（原稿写于 2026-08-31，基于 `useInfiniteQuery` 的**累加**模型）。
> 校正后的实际模型：**显式 offset 分页（每页 20 行，切页替换而非累加）**、composable 名为 `useLeaderboard`、
> 服务端 **7 个**维度 / UI **6 个**（`GROWTH` 仅供 API）、L4 虚拟滚动**判定不适用**。**以本节末尾的交付清单与风险表为准**。
> **后端契约基准（ctt-server S2+S3 已交付）：** 单端点 `GET /api/v1/leaderboard?dimension=&period=&limit=&offset=`，JWT 认证（60 req/min）。响应 = `entries[]`（userId / displayName / score / rank）+ `currentUserRank`（未上榜为 null）。**竞赛排名**：并列分数共享同一 rank（下一名跳号）。**维度×周期合法组合后端强校验**（非法 → 400 COMMON_003）：TOTAL / STREAK / NIGHT_OWL / EARLY_BIRD / ACTIVE_DAYS / LANGUAGE 支持全部 6 个周期（ALL / WEEK / MONTH / QUARTER / HALF_YEAR / YEAR），GROWTH 支持除 ALL 外的 5 个（`src/lib/schemas/leaderboard.schema.ts:41-54` ↔ ctt-server `LeaderboardDimension.supports()`）。分页 limit ≤100（默认 50）、offset 从 0。score 单位按维度：TOTAL / NIGHT_OWL / EARLY_BIRD / LANGUAGE 为秒；STREAK / ACTIVE_DAYS 为天数（计数）；GROWTH 为可负的周期净增长秒（0/负值仍是测量值、保留在榜；只有其余维度过滤 ≤0——ctt-server `LeaderboardDimension.java:143-145`、`LeaderboardService.java:565-571`）。push 后即时重算，无长缓存需求。
> **基于后端实情的计划修正：**
> - “Tab 切换本周/本月/总榜” — 原稿以周期为一级维度；实际排行有 **6 个 UI 维度 × 周期合法矩阵**（服务端 7 个，GROWTH 不上面板），改为**维度 Tab（一级）+ 周期选择器（二级）**：周期控件只在维度有 >1 个合法周期时渲染——TOTAL / NIGHT_OWL / EARLY_BIRD / LANGUAGE 各 6 个，STREAK / ACTIVE_DAYS 去掉 WEEK 后各 5 个；非法组合由 `DIMENSION_PERIODS` 守卫（`src/features/leaderboard/composables/useLeaderboard.ts:178-217`、`src/features/leaderboard/views/LeaderboardView.vue:358`）
> - `staleTime: 30s`（`src/features/leaderboard/composables/useLeaderboard.ts:121`；后端 ZSet 读廉价、push 即时重算，30s 足够新鲜）
> - 分页数据源：后端单页上限 100 → **显式 offset 分页（`LEADERBOARD_PAGE_SIZE = 20`，切页替换而非累加）**；虚拟滚动不适用（`useLeaderboard.ts:178` 等）

#### L1：API 契约层（Schema + API + Composables） ✅ 已完成
**目标：** 排行榜类型安全数据层，对齐项目既有模式（Zod Schema → z.infer → apiFetch → TanStack Query）。
- Schema 层（`lib/schemas/leaderboard.schema.ts`）：`LeaderboardEntrySchema`（userId / displayName / score / rank）/ `LeaderboardResponseSchema`（entries + currentUserRank nullable）；**维度×周期合法组合矩阵** `DIMENSION_PERIODS`（六个全周期维度 × 6 周期；GROWTH × 5 个非 ALL 周期——`src/lib/schemas/leaderboard.schema.ts:41-54`）；UI 另经 `UI_PERIODS` 去掉 STREAK / ACTIVE_DAYS 的 WEEK（`src/features/leaderboard/composables/useLeaderboard.ts:195-202`）
- API 层（`lib/api/leaderboard.ts`）：`getLeaderboard({dimension, period, limit, offset})` —— period 已由 composable 收敛为该维度的合法值；LANGUAGE 必须携带 `language`
- Composables（`src/features/leaderboard/composables/useLeaderboard.ts`）：`useLeaderboard(dimension, period, language, offset)` —— **显式 offset 分页**（`LEADERBOARD_PAGE_SIZE = 20`）；非法周期在请求前收敛到默认值，LANGUAGE 未选词表时请求为 `null`（query disabled）；staleTime 30s；queryKey 按 (dimension, period, language?, offset) 隔离
**验收标准：**
1. API 请求参数正确（query 含 dimension / period / limit / offset）；响应经 Schema 解包
2. 非法维度×周期组合不会发出：composable 把周期收敛到该维度的默认值（`DIMENSION_PERIODS` 守卫；后端 400 COMMON_003 仅作兜底）
3. 429 RATE_LIMIT_001 走既有 `getRetryAfterSeconds` 读秒 toast；401 走全局拦截

#### L2：LeaderboardView 框架 + 维度/周期导航 ✅ 已完成
**目标：** `/leaderboard` 路由页面容器，维度 Tab + 周期选择器（**没有 URL 状态同步**，见下）。
- 维度 Tab（一级，6 个 UI 维度）：总时长 TOTAL / 连续天数 STREAK / 夜猫子 NIGHT_OWL / 早起鸟 EARLY_BIRD / 活跃天数 ACTIVE_DAYS / 按语言 LANGUAGE（词表非空时出现；`src/features/leaderboard/composables/useLeaderboard.ts:178-185`、`LeaderboardView.vue:91`）。GROWTH 仅服务端支持，页面不呈现（`useLeaderboard.ts:169-177`）
- 周期选择器（二级）：维度有 >1 个合法周期时渲染（`LeaderboardView.vue:358`）——TOTAL / NIGHT_OWL / EARLY_BIRD / LANGUAGE 为 ALL / WEEK / MONTH / QUARTER / HALF_YEAR / YEAR；STREAK / ACTIVE_DAYS 去掉 WEEK 后为 ALL / MONTH / QUARTER / HALF_YEAR / YEAR（`useLeaderboard.ts:195-202`）
- **URL SearchParams 同步：未实现** —— `LeaderboardView.vue` 不读写 `route.query`，`dimension` / `period` 只是组件内 ref；候选 issue：`feat(leaderboard): sync dimension and period to URL search params`
- Tab 切换即换 queryKey，缓存隔离互不干扰
**验收标准：**
1. 六个 UI 维度 Tab 均正常加载对应榜单；周期数量随维度为 5 或 6
2. 待办 URL 直接访问/分享恢复 Tab 状态（未实现，见上）；未登录跳转 `/auth/login?redirect=/leaderboard`（既有 guard）
3. loading（Skeleton 行）/ error（Retry）/ empty（空榜占位）三态

#### L3：我的行高亮 + 「跳转到我的排名」 ✅ 已完成
**目标：** 当前登录用户行标识与快速定位。
- 行高亮：entry.userId 与 auth store 当前用户 ID 匹配 → 高亮样式（不依赖 rank，兼容并列多行）
- 「跳转到我的排名」按钮：`currentUserRank` 非 null 时显示（未上榜隐藏）；点击行为——目标行已加载则平滑滚动定位 + 高亮闪烁；未加载（rank 超出已拉取页）则按需 `fetchNextPage` 直至覆盖 `ceil(rank/100)` 页后定位（**竞赛排名并列同 rank 多行，按 userId 精确匹配目标行而非 rank**）
- 定位后展示排名徽标（按钮内直接显示 `#currentUserRank`）
**验收标准：**
1. 自己的行高亮正确（含并列 rank 场景）
2. rank 在首页内直接滚动定位；rank 在第 N 页按需拉取后定位；未上榜不显示按钮

#### L4：虚拟滚动 — 不适用（方案已变更）
**原目标：** 长榜单流畅渲染（`@tanstack/vue-virtual`，已加载行数 >100 即 ≥2 页时开启虚拟化）。

**判定为不适用**，理由三条：
1. **触发条件不可达**：本项目在 L3 采用的是**显式 offset 分页**（每页 `LEADERBOARD_PAGE_SIZE = 20`，切页是替换而非累加），"已加载 >100 行"的前提**在构造上永远为假**。
2. **依赖会变成冗余**：为一段不可达分支引入 `@tanstack/vue-virtual`，直接撞 R12 红线「禁止冗余依赖」。（注意这不是"规则禁止加依赖"—— R12 是授权制；不加是因为**这个依赖在此架构下没有服务对象**。）
3. **诉求已由结构解决**：一页 20 行（20 个 `<li>`）的渲染量不构成瓶颈，长榜单的流畅性来自分页模型本身。

**复活条件：** 若将来改为**累积式无限滚动**（连续下滚、行数随滚动增长），本项应立即重新评估 —— 那时它才有真实服务对象。

#### L5：测试覆盖 ✅ 已完成
**目标：** 对齐项目测试模式（Vitest + @vue/test-utils + Playwright `page.route()`）。
- 单测：API 参数 / Schema / 合法组合矩阵 / useLeaderboardInfinite（queryKey、分页 offset 递增、非法组合 enabled:false）
- 组件：Tab 切换与周期联动、URL 同步与非法值回退、三态、我的行高亮、跳转按钮显隐与定位、虚拟滚动开启条件
- E2E：榜单冒烟（渲染 → Tab 切换 → 周期切换 → 我的排名跳转）

#### 排行榜交付清单
| 子任务 | 核心产出 | 状态 |
|---|---|---|
| L1：API 契约层 | `lib/schemas/leaderboard.schema.ts`（含维度×周期合法矩阵） • `lib/api/leaderboard.ts` • **`useLeaderboard`**（显式 offset 分页，**非** `useInfiniteQuery`；staleTime 30s） | ✅ 已完成（实现有偏差） |
| L2：LeaderboardView 框架 | 维度 Tab **6 个**（服务端 7 个，GROWTH 不上面板）+ 周期选择器仅在 >1 个合法周期时渲染 + 语言分区选择器；**无 URL SearchParams 同步**（记录为缺口） | ✅ 已完成（超出规划） |
| L3：我的排名 | 行高亮（**按 `userId`**，兼容并列同 rank）+ 「Find me」跳转（**一次切到目标页偏移**，非逐页累加） | ✅ 已完成 |
| L4：虚拟滚动 | `@tanstack/vue-virtual`（>100 行开启） | **不适用**（方案已变更，前提不存在） |
| L5：测试覆盖 | Unit + Component + E2E（`e2e/leaderboard/` 27 用例） | ✅ 已完成 |
#### 风险与开放问题
| 项 | 风险 | 缓解措施 |
|---|---|---|
| 维度×周期矩阵 | 后端强校验非法组合（400 `COMMON_003`）；原稿「本周/本月/总榜」单维 Tab 覆盖不了 6 个 UI 维度（7 个服务端维度） | ✅ **已落实**：前端矩阵常量守卫 + UI 只显示该维度的合法周期，后端校验仅作兜底 |
| 分页上限 100/页 | 后端单页最多 100 条，无全量接口；前端每页取 **20** 条（`LEADERBOARD_PAGE_SIZE`），且**切页替换而非累加** | ✅ **已落实（按实际模型）**：显式 offset 分页（上一页/下一页）；「跳转到我的排名」一次切到目标页偏移，不逐页补拉 —— 因行数不累加，虚拟滚动不适用（见 L4） |
| 竞赛排名并列 | 同 `rank` 多行，`rank` 无法唯一定位到行 | ✅ **已落实**：跳转与高亮**均按 `userId`** 精确匹配（L3 已交付，含并列场景的测试） |

### 第六阶段：个人设置 ✅ 已完成（**S1–S6 全部交付 · 收口于 v0.72.0 · 2026-10-30 复核**）

> **收口（2026-10-30 复核）**：S1 骨架 ✅ · S2 基建 ✅ · S3 词条迁移 ✅ · **S4a 契约层 ✅ v0.70.1 · S4b 安全页 ✅ v0.71.0** ·
> S5 偏好页 ✅ · S6 设备与 API Keys ✅ · S7 后端 ✅。累计 **991 键**对齐（2026-10-30 收口时；截至 2026-12-16 已 **1128 键**） · 单测 **1654** · E2E **175** 全绿；
> `/settings` 五节：`profile` · `security` · `devices` · `preferences` · `api-keys` ✓。
>
> **R4 通知偏好：🚫 不做（2026-10-30）** —— 周报会与身份类邮件（验证邮箱 / 重置密码 / 换邮箱）争抢 SMTP 免费额度，
> 而后端只有按用户的限流、**没有全局配额保护** ⇒ 一旦超额，**账号找回会直接失败**；加上产品价值弱、
> 维护成本（退订合规 / 退信 / 送达率）落在个人维护者身上，因此**主动关闭，而不是缓提** ✓（见 §R4 决定）。
> **R5 两步验证：✅ 已交付（登录第二步 v0.73.0 · 安全页开启侧 v0.74.0，2026-11-01）** —— 安全页 `TwoFactorCard`
> （TOTP 启用/确认/关闭 + 恢复码轮换，恢复码只在 `confirm` / `regenerate` 响应出现一次）、`PasskeyCard`、登录第二步页均已上线；
> 插件只用 API key，不改（`src/features/settings/views/SecurityView.vue:22-23,94-95` · `src/lib/api/two-factor.ts` · `src/lib/schemas/two-factor.schema.ts`）。
> 契约细节（`202` + `challengeToken`、`AUTH_026`–`AUTH_029`、2FA 端点显式要求 `WEB_SESSION`）仍以收发函为准：
> `.omp/requirements/2026-10-30/two-factor-auth-requirement.md` ✓。**R5 不依赖邮件**：恢复码在 `confirm` 的响应里一次返回 ✓。

> **本节的写法**：先盘点**已有的**（避免把已交付的工作当成新计划 ✗），再列**真正缺的**；每条事实都有来源，无法证实的标「待确认」。
> **决策出处**：2026-10-18 用户授权「全部计划决策点由 AI 决策（保持专业）」⇒ 本节台账**全部已决**（含动路由的 IA 定稿）；
> 若与预期不符，指出即改 —— 定稿只约束计划，实施时每一笔改动你仍会看到 ✓。

#### 定位与边界

一句话现状（2026-10-27 写的三处缺口，**已于 2026-10-30 全部关闭**）：① R1–R3 接线 → S4a/S4b 交付 ✓；
② 偏好页的「减少动效」 → S5 交付 ✓；③ 设备与 API Keys 两页互链 → S6 交付 ✓。当时那句「等部署通知」是**会过时的外部前提**，
回源后确认端点早已可用，因此直接接线、不再等 ✓。**当前状态以本节开头的收口块为准**；下面的「已核实的事实」表是当时的证据底稿，保留不动。

**为什么现在做**：① 发布后第一件"产品化"的事，是让用户能掌控自己的账号与语言；② **i18n 的成本随时间上升** ——
183 个 `.vue` 已成型，每多一个功能就多一批待提取的字符串；③ 本阶段**不动统计面板**（用户已裁定先放着，发布后逐步更新 ✓）。

**本阶段明确不交付**：
- 统计面板的功能与改进（用户已裁定：先放着 ✓）
- 后端实现本身 —— R1–R3 **已投递并获答复**（三项全接受，最终契约见 §后端答复）；**R4 已否决**（见 §R4 决定）· R5 已实现并接入（v0.73.0 / v0.74.0）；后端代码不在本仓 ✓
- 托管/运维/发布（归第七阶段）· 邮件模板本地化（后端侧产物，超本仓边界，记一笔 ✓）

#### 已核实的事实（2026-10-17 · 两路只读调研）

| 维度 | 实测值 | 来源 |
|---|---|---|
| 设置路由 | 仅 `/settings/profile` + `/settings/api-keys`；`/settings` 只做 redirect；`SETTINGS_DEVICES` 常量**声明但无路由** ✗ | `src/router/modules/settings.ts:6-31` · `route-names.ts:41` |
| 账号/安全面 | 邮箱变更全流程 / 密码 set+change（双模对话框）/ GitHub bind-unbind / 删号 Danger zone / 条款 / 验证横幅 —— **全部已交付** ✓ | Scout A §2（各 view + api 文件） |
| 主题 | auto/light/dark + 持久化（`theme-appearance`）+ 顶栏 Appearance 子菜单 + `public/theme.js` 首帧 ✓ | `src/stores/theme.ts` · `AppHeader.vue` |
| 减少动效偏好 | **无**（仅 CSS `prefers-reduced-motion`）✗ | `main.css` 等 |
| i18n（*2026-10-17 实测，已被覆盖*）| 当时 `vue-i18n` 已装未接线、`src/i18n/` 为空、`index.html lang="en"` 硬编码 | Scout A §4 → **2026-10-27 已全量收口**（914 键、`<html lang>` 跟随）✓ |
| 硬编码本地化点 | `toLocaleString('en-US', …)` ×4（`TrendChart` · `LongTermTrendPanel` ×2 · `HeatmapChart`）| grep ✓ |
| 提取规模 | **183** 个 `.vue` 文件 | `find src -name '*.vue'` |
| 后端已有 | `GET /users/me`（含 displayName/createdAt/lastLoginAt/termsVersion）· 密码 set+change · 邮箱变更全流程 · OAuth accounts · 条款 accept · api-keys · devices ✓ | Scout B 表（v0.79.0） |
| 后端**已证实缺失** | ✗ displayName 更新（全库无 `@PatchMapping`/`updateProfile`）· ✗ 会话/refresh-token 列表 · ✗ 偏好/通知/语言/时区持久化（时区逐请求传参 ✓）· ✗ 数据导出 | Scout B §1–3 明示 |
| displayName 规则 | `^[CJK+日文+韩文+a-zA-Z0-9_-]{2,50}$` | `ctt-server ValidationConstants.java:27` |
| 导航不一致 | 头像菜单 "Settings" 指向 **api-keys**（非 profile）；设备在顶级 `/devices` 而非 `/settings/*` ✗ | `AppHeader.vue` · `modules/devices.ts` |
| auth store 缺字段 | `termsVersion` / `emailChangePending` 被 store 丢弃（schema 有）| Scout A §5 |
| 凭证互斥规则 | 解绑最后一个凭证 → `409 AUTH_018`；**无"移除密码"端点** | Scout B 表 |

#### 决策台账

| 项 | 状态 | 依据 |
|---|---|---|
| 主题机制不动（顶栏菜单保留），设置页只**补一处入口** | ✅ 已决 | 现有实现完整（auto/light/dark + 首帧防闪）；改机制无收益 ✓ |
| i18n 技术选型 = `vue-i18n` | ✅ 已决 | 依赖已在（11.4.13）· `src/i18n/` 空目录即为其预留 ✓ |
| i18n 词条组织 = 按 feature 命名空间，单一汇总；**en 为源语言**、zh-CN 翻译 | ✅ 已决（工程口径）| 与 `features/` 结构同构；源语言 = 现存英文文案，避免"翻译中丢语义" ✓ |
| 减少动效偏好（客户端实现） | ✅ 已决 | 纯前端（localStorage + 根属性，与既有 media query 合并）；无后端依赖 ✓ |
| 显示时区偏好 | ✅ 明确不做 | 个人面板以浏览器时区为准（后端逐请求 `timezoneOffset` ✓）；钉死"显示时区"徒增心智 ✓ |
| base64 密码机制 | ✅ 已核实 | 前端 UTF-8 安全编码、后端**不解码**直接 bcrypt —— 已是文档化契约（`src/lib/utils/codec.ts:14`；后端全库无密码 decode 路径 ✓）|
| **i18n 迁移节奏** | ✅ 已决（2026-10-18）| **分批**：先机制 + 守卫，再按 外壳 → 认证 → 设置 → 面板 → 落地页 → 其余 六批迁移（每批独立可验证；双语并存期可接受）✓ |
| **默认语言** | ✅ 已决（2026-10-18）| **跟随浏览器**（zh\* → zh-CN，其余 en）；手动选择持久化并优先于浏览器 ✓ |
| **设置板块信息架构** | ✅ 已决（2026-10-18）| **归拢为 `/settings/*` 五段**：Profile（资料）· Security（登录会话 + 数据导出 + 两步验证/Passkey）· Devices（由顶级迁入 + `/devices` 重定向）· Preferences（主题 + 减少动效 + 语言）· API Keys（原地不动）；同轮修头像菜单指向与悬空常量 ✓（`src/router/modules/settings.ts:17-52`） |
| 改显示名 | ✅ 已决：**立即提需求 R1** | 设置页最基础能力；后端改动小（PATCH + 既有正则）；前端就绪设计随 S4 ✓ |
| 会话管理（登录设备/凭证列表）| ✅ 已决：**立即提需求 R2** | 账号安全面标配；前端零新基建 ✓ |
| 数据导出（我的数据）| ✅ 已决：**立即提需求 R3** | 隐私友好、后端成本低（JSON 导出）✓ |
| 通知/邮件偏好 | ✅ 已决：**不做（R4，2026-10-30）** | 周报会挤占身份类邮件的 SMTP 免费额度，且后端无全局配额保护 ⇒ 超额即「账号找不回」；产品价值弱、维护成本高。**重开前提 = 先有配额保护与营销/身份分级**（成本清单见 `.omp/requirements/2026-10-30/notification-digest-decision.md`）✓ |
| 2FA（TOTP）| ✅ **已交付**（登录侧 v0.73.0 · 开启侧 v0.74.0，2026-11-01）| 安全页 `TwoFactorCard`（TOTP 启用/确认/关闭 + 恢复码轮换）+ `PasskeyCard` + 登录第二步页；OAuth 也要过 2FA、插件只用 API key（`src/features/settings/views/SecurityView.vue:22-23,94-95`、`src/lib/api/two-factor.ts`）✓ |
| 头像上传 | ✅ 已决：**本阶段不做** | 哈希种子头像是有意设计（R30 已接受 ✓）；上传引入存储域 + 审核面；**触发条件 = 用户明确要求** ✓ |

#### 目标信息架构（**已定稿** · 2026-10-18）

```mermaid
flowchart TB
 accTitle: 设置板块信息架构（定稿）
 accDescr: 五段设置页归入 /settings 分组；设备从顶级迁入并保留旧路径重定向；头像菜单指向修正为资料页。

 profile["/settings/profile · 资料<br/>（邮箱/密码/OAuth/条款/删号）"]
 security["/settings/security · 安全<br/>（登录会话 + 数据导出 + 两步验证/Passkey）"]
 devices["/settings/devices · 设备<br/>（由 /devices 迁入）"]
 prefs["/settings/preferences · 偏好<br/>（主题 + 减少动效 + 语言）"]
 apikeys["/settings/api-keys · API Keys<br/>（原地不动）"]
 header["顶栏头像菜单 → Settings"]
 header -->|"修正：指向 profile"| profile
 old["/devices（旧路径）"]
 old -.->|"重定向"| devices
```

#### 子任务

**S1：设置骨架与导航修正 ✅ 已完成（2026-10-19）**
- 目标：把设置从"两页并列"整理为 `/settings/*` 五段分组（S1 当时为四段；S4b 于 2026-10-28 新增 security 成第五段）；清掉已证实的悬空项与错指向。
- 交付（实际）：`SettingsShell.vue`（四段导航 = Profile / Devices / Preferences / API Keys；桌面竖排、窄屏横滑；命名 `<nav>` + `aria-current`）——该壳层在 security 段加入前已删除，五段导航现由 **AppSidebar** 承担（`src/components/app/AppSidebar.vue:181-200`；路由 `src/router/modules/settings.ts:18,27,36,42,48`）·
  路由 `/settings/{profile,security,devices,preferences,api-keys}`（pathless 壳层统一渲染；`src/router/modules/settings.ts:17-52`）· `/settings` 与 `/devices` 双双重定向（旧路径保留 ✓）·
  `SETTINGS_DEVICES` 常量成为真路由、`DEVICES` / `DEVICES_LIST` 死常量删除 ✓ · 头像菜单 Settings → 设置组（父记录重定向到默认段）✓ ·
  **Preferences 页的主题段随本段落地**（复用 theme store；S5 余下：减少动效 + 语言）· AppSidebar 收敛为单个 Settings 入口
  （组内前缀高亮，`/settings-archive` 这类近似路径不误亮 ✓）· E2E 更新（`protected-routes` 的 `/devices` 断言、devices helper 路径）+
  新增 `e2e/settings/navigation.spec.ts`（默认段 / 导航段 / 旧路径重定向 / 头像菜单四例；当时四段，S4b 后补 security 断言）。
- 验收：✅ 单测 **1563/1563**（新增 SettingsShell 3 + PreferencesView 4）· 受影响 E2E **51/51** · type-check / build / lint exit 0；
  `/settings`、`/devices` 重定向实测生效；`route-names` 无悬空常量。
- **后续变更（2026-10-28 核实并更正）**：`SettingsShell.vue` **已不存在** —— 它先由 `feat(settings): add the section shell and move
  devices into it` 引入，后由 `feat(settings): list sections in the app sidebar` **删除**：五段导航最终落在 **AppSidebar**（设置组标签下；S1 时四段，security 由 S4b 增）✓，
  页面自身不再带第二套分段导航（`e2e/settings/navigation.spec.ts` 把这条钉成契约 ✓）。本段「AppSidebar 收敛为单个 Settings 入口」
  一句**与实际不符** —— 实际是侧栏里**列出五段** ✓ —— 此处更正 ✓。
- 审查轮修正（同轮）：组件命名改为 `SettingsShell`（仓库内 `*Layout` 只属于 `src/layouts/`）· 删除 PreferencesView 里多余的 computed ·
  README 的 "absolute child paths" 按代码实际更正为 **relative child paths** 并补上设置分组与 `/devices` 重定向说明 · 设备页补路径 ·
  OAuth 回调测试的示例路径换成真实路由 · **两处既有 E2E 缺陷**修复：热力图年度锚点的滚动竞态改为轮询断言（原为动画中途的一次性读取）、
  删号校验文案的定位器收敛到 `role="alert"`（同一文案同时是字段标签与校验消息，`getByText` 会命中两个）

**S2：i18n 基建（本阶段主体）✅ 已完成（2026-10-20）**
- 目标：装好机制、立好规矩，之后每批迁移都有守卫兜底。
- 交付（实际）：`src/i18n/locale.ts`（当前 locale 响应式状态 · 存储键 `ctt.locale` · 启动解析"存储 > 浏览器 > 英文" · `<html lang>` 同步 · 语言标签归一：`zh*` → `zh-CN`）·
  `src/i18n/index.ts`（`createI18n`（`legacy: false`）· **英文常驻 + 中文按需 chunk**，`initI18n` 在挂载前加载解析出的语言 ⇒ 首帧不闪 · 缺失键回退英文、仅开发环境告警 ·
  `setLocale` 为唯一写入方 · 跨标签经 `storage` 事件跟随）· `src/i18n/locales/{en,zh-CN}.ts`（中文包以 `Messages` 类型约束 ⇒ 英文加键而中文没跟上是编译错误）·
  语言切换器**两处**（偏好设置页 + 头像菜单语言子菜单）· **格式化入口**：`formatWeekdayShort` / `formatMonthShort` / `formatDateTime` 走 `Intl` + 当前 locale，
  吸收原先 4 处 `toLocaleString('en-US')` 硬编码 · **守卫脚本 `scripts/check-i18n.mjs`** + `pnpm check:i18n`（三条规则：源码禁中文字面量 / 两包键集合相等 / 禁直调 `en-US`）·
  `docs/dev-handbook.md` 增「国际化（i18n）」一节（新增文案流程、格式化纪律、守卫用法）。
  **守卫脚本放在仓库内**（`scripts/check-i18n.mjs`，而非用户级 tooling）：它读的是本仓词条与源码约定，随代码演进、对贡献者可见，属项目质量链的一部分 ✓。
  **首批迁移面**（本段顺带落地，属 B1/B3 的第一块）：应用外壳（侧栏导航、头像菜单、设置分区导航）+ 偏好设置页。
- 验收：✅ 单测 **1585/1585**（i18n 解析/持久化/跨标签/`html lang`、词条对齐与占位符、日期格式化、四个组件接入）· 设置相关 E2E **14/14**（含新语言两例）· **全量 E2E 150/150** ·
  `check:i18n` 全量零告警 · 切到中文后外壳与偏好页即时全中文、刷新与跨标签保持、`<html lang>` 正确 · 英文默认下既有文案与测试断言不变（迁移不改变默认观感）。

```mermaid
sequenceDiagram
 accTitle: 语言切换的数据流
 accDescr: 用户在设置页或顶栏选择语言后，偏好落盘、i18n 实例切换 locale（词条包懒加载），全部已迁移界面即时切换，同时同步 html lang 属性。

 participant U as 用户
 participant V as 设置页 / 顶栏菜单
 participant I as i18n 实例
 participant L as localStorage
 U->>V: 选择「中文」
 V->>L: 写入 locale 偏好
 V->>I: locale = zh-CN（按需加载词条包）
 I-->>U: 已迁移界面即时切换
 V->>V: document.documentElement.lang = "zh-CN"
```

**S3：词条迁移（分批 · 六批全部完成 ✅ 2026-10-27 · v0.67.1）**
- 目标：把 183 个 `.vue` 的硬编码字符串迁入词条包，**每批独立可验证**（双语并存期可接受）。
- 结果：**六批全部落地，页面已无固定英文**。累计 **914 键**（en / zh-CN 键集合完全相等）。
- 批次顺序与实际交付：

| 批 | 范围 | 结果 |
|---|---|---|
| B1 | 通用外壳 | ✅ `AppHeader` / 侧栏 / 页脚 / 通用对话框 / `ErrorBoundary` / 404 / 应用级加载与 toast |
| B2 | 认证 | ✅ 注册 / 登录 / 忘记密码 / 重置 / 邮箱验证 / OAuth 回调与错误页 / 共享错误码表 |
| B3 | 设置 | ✅ Profile / Security / Devices / Preferences / API Keys 五页，含校验文案与 toast；OAuth bind/unbind 提示 |
| B4 | 统计面板 | ✅ dashboard 全部文案 + 九个面板标题 + 图表提示/坐标轴/图例/无障碍摘要 + 周几轴与小时单位 |
| B5 | 落地页与营销 | ✅ 营销全页 + 示例数据说明 + 源码对话框 |
| B6 | 其余 | ✅ 成就 / 排行榜 / 设备页 + **兜底扫描**：`components/ui` 默认文案、浏览器标签标题、store 与 API 层 toast |

- **B6 兜底扫描是本轮的关键增量**：`check-i18n` 只能查源码里的中文字面量与 `toLocale*String('en-US')`，看不见模板文本节点、属性字面量、模块级常量表、图表轴标签与 `document.title`。人工全局扫描补上了这五类盲区。
- 两条随本轮确立的机制（已写入 `memory-bank/domains/i18n/references.md`）：
  ① 需要「切语言立刻变」的东西（标签标题、图表轴）必须挂 `onLocaleChange` 或 `watch(currentLocale)`，`setLocale` 不会重跑路由；
  ② 同一后端错误码在不同端点含义不同（`AUTH_003`：重置链接失效 vs 会话失效）⇒ 不共用一张文案表，按端点分表。
- 有意保留英文（不是遗漏）：品牌名 `Code Time Tracker` / `CTT`、认证展示卡的示例语言与终端行、支持渠道名、落地页示例数据、服务端返回的设备/项目/语言名、`lib/schemas` 的响应解析诊断。
- 验收：✅ `check:i18n` 全量零告警（298 文件 / 914 键）· 单测 **1589/1589** · **全量 E2E 161/161** · type-check / build / 两个 lint 引擎 exit 0。

**S4：账号与安全页整合（S4a 契约层 ✅ v0.70.1 · S4b 界面待做）**
- 状态（2026-10-28 核实）：**设计已定稿，代码未接线；阻塞已解除** —— R1–R3 端点不仅在 ctt-server 源码里实现，
  **线上也已部署**（我们从 `/v3/api-docs` 直接核对到四个端点，部署版本 **0.87.1** ✓）⇒
  原先「等端点已可用通知」的前提**已过时** ✓ ⇒ 改为**直接接线** ✓。
  核对报告（现状 · 出入 · 需确认事项）→ `.omp/requirements/2026-10-28/account-security-r1-r3-report.md` ✓。
- **核对出的三处出入（我们改记录，不改后端代码）**：会话列表返回**裸数组**（非 `{sessions:[...]}`）· 导出文件名带连字符（`<yyyy-MM-dd>`）·
  同名提交是 **no-op**（不写库不审计，仍 200 + 资料）✓。
- 目标：已交付的账号面（邮箱/密码/OAuth/条款/删号）在设置里**读起来是一个整体**；R1–R3 的接入设计随本页落地
  （端点已部署 ⇒ **直接接线**，不必等通知 ✓）。
- 交付：account 与 security 分组的页面组织（沿用现有组件，不重写逻辑 ✓）· 展示**已接受的条款版本**（`publicConfig.termsVersion` + 用户值；store 补 `termsVersion`/`emailChangePending` 字段 ✗→✓）· 凭证状态说明（与 `AUTH_018` 一致）·
  **改显示名**（R1：`PATCH` 成功后用响应体同步 auth store 与头像/初始字；同名提交也走成功路径，无需特判）·
  **登录会话卡**（R2：一次 `limit=100` 拉取不分页、**按服务端倒序直接渲染**（不重排）；行 = kind + deviceName/ideName + createdAt/lastUsedAt（**`null` = 从未刷新**）+ expiresAt + `current` 标记；**WEB 行显示 `userAgent` 派生的友好名**（新增纯函数 + 单测，覆盖主流浏览器/系统；识别不了时回退原文截断或"未知"；PLUGIN 行仍用 deviceName/ideName ✓）；删除当前会话 = 走登出流程；被踢会话刷新得 `401 AUTH_003` → 走终态路径（清令牌 + 跳登录；**通用文案表里的 AUTH_003 是重置链接语义，不借用** ✓））·
  **数据导出卡**（R3：**独立请求按 blob 下载**——带**必填 `timezoneOffset`**（`-new Date().getTimezoneOffset()`）、**原样落盘不解析**；
  文件名取 `Content-Disposition`（兜底 `ctt-export-<yyyyMMdd>.json`）；单 JSON 文档，`sessions[]` 不可丢 ✓；429 复用现有重试提示。
  **401 不再能刷新重试**：blob 拿不到错误码 ⇒ 走登出兜底，裁决见下方 S4a）·
  三项的**接线**直接进行（端点已部署可用 ✓）· 接线时顺手补 `AUTH_020`（"API key missing required scope"，403）/
  `AUTH_022`（"Account deactivated"，403）的错误码映射（两码不在现表、会落到原始码串 ✗）✓。
- 验收：两分组在窄屏/宽屏可读；条款版本显示与 `GET /users/me` 一致；凭证互斥规则有单测；导出下载**不触发整段 JSON 解析**（代码审查点）；删当前会话 → 本地登出且无中间态；R1 同步后无需二次拉取 ✓。
- **S4a 契约层完成（2026-10-28 · v0.70.1）**：
  - **Schema**：`LoginSessionSchema`（9 字段，`kind` = `WEB|PLUGIN` 枚举；可空字段 `.nullable().default(null)` ⇒「没有设备」与「不认识该字段」仍可区分）·
    `UpdateProfileRequestSchema`（**复用注册的 `REGEX_DISPLAY_NAME`** ⇒ 前端与服务端同一条规则 ⇒ 服务端会拒的名字不出浏览器 ✓）
  - **API**：`updateDisplayName`（PATCH，校验后发；返回体即最新投影）· `fetchLoginSessions`（一次 `limit=100`、**不重排**）·
    `revokeLoginSession`（204，**不解析信封** —— 与 `deleteApiKey` 同一处理）· `downloadUserExport`（**blob + 不解析**，文件名取 `Content-Disposition`，兜底 `ctt-export-<yyyyMMdd>.json`）
  - **store**：补 `termsVersion` / `emailChangePending`（此前 schema 有、store 丢弃 ✗）；两者都进 `clearAuth` 的重置（否则登出后残留上一个账号的条款版本 ✗）；
    新增 `applyProfile(profile)` 供 `fetchUserProfile` 与 PATCH 响应共用（R1「用响应体同步、不二次拉取」✓）
  - **纯函数** `parseUserAgent`（`lib/utils/user-agent.ts`）：返回 **key + 原始串**（不返回句子 —— 界面要翻译 ✓），
    识别不出时回退截断原文（≤60 字符）✓
  - **一条裁决（导出用的 blob 与 401 刷新不可兼得）**：ofetch 的 `responseType` 对**成功体与错误体一视同仁**（`ofetch.CWycOUEr.mjs:297`），
    且**每请求的 `onResponseError` 会顶掉全局钩子**（`resolveFetchOptions` 是 `{...defaults, ...input}`）⇒ 用 blob 就拿不到错误码 ⇒
    `handle401Error(null)` 落到「清令牌 + 登出」这条**安全兜底**上（不是刷新后重试 ✗）。
    代价：导出遇到过期 token 时登出而非静默续期 —— 应用平时在到期前 5 分钟主动续期，且导出是手动按钮，故罕见且无数据损失 ✓。
    **若将来要两者兼得**，需在 `instance.ts` 让 `getErrorCode` 支持 Blob（异步化）或给导出单独的 401 处理 —— 届时再动 ✓。
  - 测试：API 三条（显示名 / 会话 / 导出）+ 纯函数一条 + store 两条断言（**均已证明能红**：撤掉实现即红 ✓）

- **S4b 界面完成（2026-10-28 · v0.71.0）** —— 第六阶段随之收口：
  - **新页 `/settings/security`**（侧栏「安全」）：登录会话卡 + 数据导出卡。这两件事是账号范围内的资源、不是偏好，
    所以不与外观控件同页；「我在哪些地方登录过」也是读者会按这个名字去找的问题 ✓。
  - **会话卡**：一行一次登录 · 服务端顺序与 `current` 标记**原样渲染**（不重排 —— 那会顶掉服务端的「最近使用」；
    也不用刷新令牌去比对 —— 服务端已经有答案）· WEB 行标题由 UA **经词条**派生（`Chrome · macOS`），原始串只作 tooltip；
    PLUGIN 行标题用 `deviceName`，IDE 名接在种类行（同一台机器可以跑多个 IDE，是两条不同的会话）✓。
  - **撤销语义 —— 与原计划的一处偏差（理由）**：计划写「删除当前会话 = 走登出流程」，实做为**只吊销这一条**会话
    （`DELETE /users/me/sessions/{id}`）再做本地收尾。`logout()` 走的是 `logoutAll`（吊销**全部**），
    点一格却把其他设备一起登出是计划没写出来的副作用 ✓。两条路径共用 store 的 `signOutLocally()`（清令牌/资料/缓存 + 提示 + 跳登录）✓。
  - **导出卡**：blob 原样落盘 · 文件名取服务端 `Content-Disposition` · 429 用**导出自己的额度文案**（三小时次/时），
    不用通用限流文案 ✓ · objectURL 在下一轮任务才回收（同步回收会在某些引擎里取消下载）✓。
  - **显示名编辑（R1）**：对话框 + `UpdateProfileRequestSchema` · 成功后用**响应体** `applyProfile` 同步顶栏与头像，
    不二次拉取 ✓ · 表单初值取自当前名字（留空会以 `undefined` 触达 schema，露出库的原始报错 ✗）。
  - **条款版本**：`GET /users/me` 的值优先；**只在它为空时**才去取 `publicConfig.termsVersion` 兜底 ✓。
  - **顺带修的两处既有缺陷**：① S4a 的 `UpdateProfileRequestSchema` 校验文案是硬编码英文 ✗ ⇒ 改为词条包惰性求值，
    并复用注册的同一组文案（同一条规则只说一次）；② `AUTH_020`（缺写权限）/ `AUTH_022`（账号停用）此前不在错误码表，
    会落到原始码串 ✗ ⇒ 两码补进表 + 两种语言词条 ✓。
  - 测试：单测 **1619 → 1654**（+35）· 组件测试走新的 `mountWithQuery`（真 QueryClient、关重试、每例一个新实例）·
    **关键断言已证能红**：去掉「当前会话」分支 ⇒ 该用例红；导出忽略服务端文件名 ⇒ 该用例红 ✓ ·
    E2E **170 → 175**（安全页折叠与展开 / 撤销只发一条 DELETE 且刷新列表 / 导出按服务端文件名下载 / 九条会话 < 260px）+
    navigation 覆盖新节 ✓ · `check:i18n` **991** 键 ✓。
  - **两轴审查（Standards 8 条 · Spec 6 条，全部成立、全部已修）**：最重的是 **blob 请求读不到错误码** —— 导出的 429 分支
    写成 `code === 'RATE_LIMIT_001'`，而错误体也是 blob ⇒ **该文案从未生效** ✗ ⇒ 改按 `statusCode` 分支（401 交拦截器）；
    另修：撤销失败误用重置链接文案、未识别 UA 被折成一组（改用原始串兜底）、`AUTH_020` 文案只描述一个端点、
    凭证互斥规则未在页面说明；`architecture.md` 两条清单漏新页 + 缺一节；三处重复按钮样式抽成 `SETTINGS_ACTION_BUTTON_CLASS`；
    侧栏枚举测试补 Security；测试断言改哨兵值。另**自查**出撤销失败后列表不重算 ⇒ 改 `onSettled` ✓。
  - **批量撤销接线（2026-10-30 · 随 v0.72.0 发布）**：后端 **v0.88.0** 交付 `POST /api/v1/users/me/sessions/revoke`
    （`@NotEmpty` + 元素非 null · 去重**后** 1..100 · 部分成功 `200 {revoked, skipped}` · `skipped` 不区分原因 ·
    锁按 UUID 升序 · 10 次/时**按账号**）。我们回源读了 DTO 与 service，并在本地 `/v3/api-docs`（版本 0.88.0）确认端点在线 ✓。
    前端：折叠行加「全部撤销」+ 独立确认框（组里从不含当前会话 ⇒ 那句话是真的）→ 只报计数，不解释 skipped；
    **429 后按 `Retry-After` 禁用**（固定窗口 ⇒ 响应头就是剩余秒数；拿不到才回退一小时），并在本标签页记住截止时间 ✓。
    文案上不引入复数语法：项目无先例，类型化的 `t` 也不接受 `(key, plural, named)` 签名 ⇒
    改用任何数量都成立的措辞（`Sign-ins revoked: {revoked}` / `{count} already inactive`）✓；
  - **两轴复查（同日 · Standards 5 条 · Spec 3 条）**：真缺陷是 **429 冷却忽略了服务端的 `Retry-After`** —— 限流是**固定窗口**，
    响应头就是剩余秒数，而首版硬等一小时 ✗ ⇒ 改读该值（拿不到才回退一小时），截止时间写入 `sessionStorage`（刷新不再重新点亮按钮）；
    另修：禁用按钮上的 `title` 永远看不到（禁用态无指针事件）· 两个确认框在 pending 前就关闭（「撤销中」不可达）·
    两处文案把「≤15 分钟内失效」说成「下一次请求即失效」✗；会话的 composable 收敛回 `{ mutation }`（`systemPatterns` §v0.18.1）✓。
    按钮只放动作（`Revoke all` / 「全部撤销」），数量留在徽标——用户指出「结束 21 次登录」不像中文 ✓。
  - **首版列表被用户当场退回（同日，改造后仍在 v0.71.0 内）**：真实账号 14 条会话全是同一客户端 ⇒ 三行一条 + 每行一个「撤销」
    把整页占满，用户原话「这么多条，还都有撤销？本身设计也不行直接占满」。
    **先回源再改**：服务端 `LoginSessionService.listSessions` 走 `findActiveSessionRows` ⇒ 列表**只含未撤销且未过期**的会话
    （上限 100、按最近使用倒序）⇒ 14 条是 14 次**仍然有效**的登录，不是重复行：登出再登入算新的一次，
    **清掉 Cookie 而没有登出**则旧登录一直列到到期（30 天）。数据是真的，问题在呈现 ✓。
    **改法**：当前会话单独一行（带「退出登录」）+ 其余**按客户端归组**（`kind|标题|种类` 为键，跨位置合并），
    组行显示「N 次登录 · 最近 X」+ **展开/收起**；组内才逐条列出并可撤销（单条客户端直接给「撤销」，无展开器）。
    组级**不做**批量撤销 —— `DELETE /sessions/{id}` 限速 10 次/小时，一次点掉 13 条会撞限流 ✓（这是我们自己否决的方案）。
    另加一行说明（再次登录 / 清 Cookie 未登出会留下旧记录），把「为什么这么多」写在页面里，而不是要用户猜 ✓。
    **实测（1440×720，1 条当前 + 13 条同客户端）**：折叠后 **2 行 / 列表 97px / 卡片 243px**（旧版按每条三行约 810px，超过整屏）；
    展开时 15 行 / 786px（用户主动要求）。窄屏 390：溢出 0 · 标题截断 0 · 按钮同高 36px · 列表 201px ✓。
    护栏：E2E 新增「九条会话的列表 < 260px」的高度断言（R37 口径：它指向会真实变的东西）✓。

```mermaid
stateDiagram-v2
 accTitle: 账号凭证状态与可解绑规则
 accDescr: 两种凭证（密码、GitHub）决定账号状态；绑定与设置密码都通向双凭证；解绑仅在还剩另一凭证时允许，密码没有移除端点。

 [*] --> 邮箱注册 : 有密码
 [*] --> GitHub注册 : 无密码
 邮箱注册 --> 双凭证 : 绑定 GitHub
 GitHub注册 --> 双凭证 : 设置密码（password/set）
 双凭证 --> 邮箱注册 : 解绑 GitHub（密码仍在 ✓）
 双凭证 --> GitHub注册 : 不可 —— 无「移除密码」端点 ✗
 GitHub注册 --> GitHub注册 : 解绑被拒 409 AUTH_018（唯一凭证）✗
```

**S5：外观页 ✅ 完成（主题 ✅ · 语言 ✅ · 减少动效 ✅ 2026-10-27 · v0.68.0）**
- 已完成（2026-10-26 / 2026-10-27）：主题三选（含 `System` 分屏预览，固定样片色不读主题变量）· 语言双卡（EN / 中文，即时生效并持久化）·
  **减少动效偏好**（跟随系统 / 减少动效 / 完整动效，三态；设置页第三个区 + 右上「当前：X」解析值）。
- 目标：主题与动效偏好在设置里可见可改（顶栏入口保留 ✓）。
- 交付：主题三选（复用 `setTheme`）· **减少动效**偏好（localStorage + 根属性；与既有 media query 合并；`prefers-reduced-motion` 用户偏好优先级 ✓）· 说明文案（"跟随系统"的含义）。
- 验收：三档主题即时生效并持久化；减少动效开启后动画时长断言为 ~0（复刻既有 `getAnimations()` 量法 ✓）。
- **实际口径与计划的两处偏差（已裁决 · 记录理由）**：
  ① 「与 media query 合并」的实现位置从 CSS 挪到 **JS** ✓ —— CSS 无法把媒体查询与存储值合并 ⇒ 合并只能在 store 里做 ✓；
     根属性承载**最终结论**（`reduce` / `full` / 无）而非「用户选了什么」✓，否则「完整动效」压不过系统、「减少动效」也压不过系统允许。
  ② 落地页的动效判断（hero 入场 / 手机 reveal / 桌面 reveal / 固定滚动段）随之改为**按根属性判断** ✓ ——
     这不是范围蔓延，而是同一个机制里的同一个缺陷：那些规则原本只认媒体查询，不改就等于交付一个在营销页上静默无效的偏好 ✓。
- **审查中实测坐实的两处缺陷（已修）**：用户选「减少动效」时落地页文案**先隐身 70ms**（时长归零仍遵守 `animation-delay`）⇒
  改为「动画不存在」；用户选「完整动效」时落地页入场**无法恢复** ⇒ 同源于媒体查询与存储值两个真相源。
- 验证：单测 1598 · E2E 165（含两条新回归：reduce 时落地页入场不存在、full 在系统要求减少时仍恢复）· type-check · build ·
  `check:i18n` 922 键 · lint · 三视口 + 落地页三态目视 ✓。

**S6：设备与 API Keys 的归属 ✅ 已完成（2026-10-28 · v0.69.0）**
- 已完成（2026-10-19）：设备页迁至 `/settings/devices`，`/devices` 保留重定向；API Keys 原地 `/settings/api-keys`；侧栏按前缀高亮。
- 目标：两个已交付页在设置分组里各就各位（设备 `/settings/devices`、API Keys `/settings/api-keys` 原地 ✓），
  并让**「插件用 API Key / 同步用设备」这层关系在页内读得出来** ✓。
- 本轮补完「页内关系说明 + 两页互链」：
  - **事实回源**（ctt-server + 插件源码）：插件把 **API Key 当 bearer 凭据**调同步接口（`SyncApiServiceImpl`），
    **设备**是插件注册的同步主体（机器 + 最近用的 IDE + 插件版本）✓ —— 两页各自的副标题都讲不到这一层 ✓。
  - **共享组件** `src/features/settings/components/SettingsRelationNote.vue`（一句说明 + 指向对方页面的链接）：
    路由用**路由名**定位（改名会响 ✓）· 链接标签复用 `nav.*` 词条（侧栏与说明用同一个名字 ✓）·
    链接**独占一行**（句子在两种语言里都保持是句子 ✓）· 两页的说明块间距一致 ✓。
  - 两页各一句说明 + 一个链接：设备页 →「API Keys」，密钥页 →「Devices」。
  - 词条 en + zh-CN **同一笔**写两份（924 键对齐 ✓）。
- 验收：✅ 单测 **1602/1602**（新增 2 条：说明在位 + 指向对方路由）· E2E **170/170**（新增 1 条：两页互链可达且来回切换 ✓）·
  type-check / build / lint exit 0 · `check:i18n` 零告警 ✓；桌面与窄屏（390px）目视：说明不溢出、链接独占一行 ✓。

**S7：后端跟进（已实现且已部署 · 2026-10-28 核实）**
- 状态：**R1–R3 已实现（ctt-server v0.83.0 起）· 线上已部署（观测版本 0.87.1）· 三个边界后端已有回归覆盖**
  （同名提交 no-op / 吊销当前会话 / 导出原样落盘 ✓）⇒ **无需后端新开发** ✓。
- 交付：需求文本与答复归档（见 §后端答复）· 核对报告（`.omp/requirements/2026-10-28/account-security-r1-r3-report.md` ✓）·
  按 R1 → R2 → R3 接线（并入 S4 ✓）· 接线后回归三个边界 ✓。
- 验收：三项端点在**当前环境**可用 ✓（已核实 ✓）；契约出入已同轮记录并**以代码为准**更正我们的计划 ✓。
- **后端答复（2026-10-28）**：核对与确认函已回 —— ① 三项源码成立、**本次无后端功能开发** ✓；② 我们记的三处出入逐条确认，
  其中**导出文件名那一条是他们文档的漂移**（他们已修 `docs/api-reference.md` ✓）；③ 他们给三项加了领域事实表与一条约定
  （**列表端点直接返回数组；将来要分页元数据就新增端点/版本化字段，不要改已有响应的类型** ✓）；
  ④ 部署范围已确认（0.87.1 必然包含 ✓）。
  **我们回源复核发现他们答复里一处口径错**：三项功能的**引入版本整体差一个发布** —— 他们说 0.79.0 / 0.81.0 / 0.82.0，
  实际是 **0.80.0 / 0.82.0 / 0.83.0**（提交顺序：`28daa85` 改显示名 → `69e4af3` bump 0.80.0 → `3b315fb` 会话 →
  `41ad34a` bump 0.82.0 → `5c247d3` 导出 → `bc81fff` bump 0.83.0 ✓）。**结论不变**（0.87.1 必含三项 ✓），
  但逐项版本号要更正 ✓ —— 已回给他们。

#### 后端缺口 → 需求文本清单（现状 · 期望 · 理由 · 影响面）

| # | 缺口（已证实）| 期望（提案）| 影响面 |
|---|---|---|---|
| R1 · ✅ 立即投递 | 无 displayName 更新 | `PATCH /api/v1/users/me`，body `{displayName}`，校验同注册 `REGEX_DISPLAY_NAME`（2–50），返回 `UserProfileResponse` | S4 的"改显示名"；排行榜/头像展示随之更新 ✓ |
| R2 · ✅ 立即投递 | 无会话列表 | `GET /users/me/sessions`（设备/客户端/最近活动/创建时间）+ `DELETE /users/me/sessions/{id}`（吊销单个）；`logout-all` 语义不变 | 安全页"登录设备"卡；前端无需新基建 ✓ |
| R3 · ✅ 立即投递 | 无数据导出 | `GET /users/me/export`（JSON，或异步任务 + 下载链接）| 数据与隐私页；合规向（GDPR 风格）✓ |
| R4 · 🚫 **不做**（2026-10-30） | 零偏好域 | **不排期**：周报会与身份类邮件争抢免费额度，且无全局配额保护；重开前提 = 先做配额保护与营销/身份分级 | 决定与成本清单 → `.omp/requirements/2026-10-30/notification-digest-decision.md` ✓ |
| R5 · ✅ **已实现**（v0.73.0 / v0.74.0，2026-11-01） | 无 2FA | TOTP 启用/确认/关闭 + 恢复码轮换；登录第二步 **202 + 信封内 `challengeToken`**；错误码 `AUTH_026`–`AUTH_029`；**每个 2FA 端点必须显式要求 `WEB_SESSION`**（`AUTH_025` 不会自动生效） | 安全页两步验证卡 + 登录第二步页均已上线；**插件不改**（只用 API key）；回函 → `.omp/requirements/2026-10-30/two-factor-auth-reply.md` ✓ |

> **2026-10-30 回源复核 + 投递**：部署版本 **0.88.0** 的 `/v3/api-docs` 里**仍无** `GET/PATCH /users/me/preferences`，
> 也没有任何 `2fa` / `mfa` / `totp` 路径。同日按 R1–R3 的方式写好了两份需求文本并投递（见上表两行的链接）：
> 契约形状、错误码编号、边界语义、验收清单齐备，留下的**五个设计点**（周报按谁的时间算 / 邮件语言 / OAuth 是否过 2FA /
> 插件端怎么办 / 关闭 2FA 需要什么凭据）明确写成了要对方决定的问题，而不是含糊的"待定" ✓。

#### R4 决定：**不做**周报与偏好域（2026-10-30）

四条理由，按分量排序（完整成本清单 → `.omp/requirements/2026-10-30/notification-digest-decision.md`）：

1. **会挤占身份类邮件的额度**：后端只有三个发信入口，全是账号找回类（注册验证 / 重置密码 / 换邮箱验证），
   生产走 SMTP 免费档；代码里**只有按用户限流、没有全局配额保护** ⇒ 额度被周报占满时，**账号找回直接失败**。
2. **体量按构造压过事务邮件**：周报 ≈ 4.3 封/月/人；正常用户一个月的事务邮件通常是 0 封 ⇒ 它天然是主要流量。
3. **产品价值弱**：数据本来就在看板上，邮件只是复制一份。
4. **维护成本落在个人维护者身上**：退订合规 / 退信 / 送达率申诉 / 「我没收到」的支持负担。

**连带关闭**：偏好域、时区偏好、语言偏好（后者本就是纯界面选择，`ctt.locale` 本地存储）· 免登录退订入口。
**重开前提**：先有**全局配额保护 + 营销/身份分级**（身份类可抢占营销额度），再谈摘要模板 —— 顺序反了就是拿账号找回落注。
**与 R5 无关**：R5 的恢复码在 `confirm` 响应里一次返回，不走邮件 ✓。

#### 后端答复（2026-10-18 · 三项全接受）

**状态**：R1–R3 **已实现并合并（ctt-server v0.83.0，2026-10-19）**，上线时间随部署节奏；完整最终契约见下方「最终契约」块
（它**取代**此前各轮答复中与「导出形态 / `timezoneOffset` / 错误码」相关的描述 ✓）。**接入仍等后端的「端点已可用」通知**（部署后）；
`dev-docs/user/frontend-integration.md` 的「规划中的端点」章节只作设计参考，不按它写实现 ✓。

| 项 | 最终契约 | 要点 |
|---|---|---|
| R1 | `PATCH /api/v1/users/me` `{displayName}` → 200 `UserProfileResponse`（与 `GET /users/me` 完全一致）| 校验同注册（2–50）；**同名提交 = 成功**（无需前端特判）· 用响应体直接同步本地状态，**不必再拉一次** `GET /users/me` · 错误 `400 COMMON_003` / `403 AUTH_022` / `403 AUTH_020`（API key 场景）/ `401` · 限流 10 次/小时 · 不做显示名唯一性（昵称非身份标识）|
| R2 | `GET /users/me/sessions?limit=20`（上限 100）→ `{sessions:[{id,kind,deviceName,ideName,userAgent,createdAt,lastUsedAt,expiresAt,current}]}`；`DELETE /users/me/sessions/{id}` → 204 / `404 COMMON_002` | **按 `lastUsedAt` 倒序**（前端不重排）· `kind` = `WEB` / `PLUGIN`（后者才有 `deviceName`/`ideName`；**`userAgent` 两类都有、PLUGIN 可忽略**）· `userAgent` = 原文、可空、写入前截断 512、**服务端不解析**（显示名由我们派生，见 S4）、轮换后沿用创建值 · `createdAt` = 首次登录、`lastUsedAt` = 最近刷新（**可空**：从未刷新为 `null`）· 可空字段的**键始终存在**（值 `null`，便于区分"没有设备"与"不认识该字段"）· **`current` 由后端判定**（前端不传 refresh token；API key 调用时恒 `false`）· **删当前会话 = 登出**（清本地令牌 + 跳登录）· 被踢的客户端刷新得 **`401 AUTH_003`**（早期口径的 `AUTH_008` 已作废 ✗）· 已签发访问令牌有 **≤15 分钟**残余窗口（已知取舍）· **行内无 `deviceId`**（只 `deviceName`/`ideName`；将来要从会话卡跳设备页再加，无迁移成本）· 限流 **60 次/小时**（列表）/ 10 次/小时（吊销）|
| R3 | `GET /users/me/export?timezoneOffset=<分钟>`（**必填**，±720）→ `200 application/json;charset=UTF-8`，**单一 JSON 文档**（非 NDJSON、非外壳）· 文件名 `ctt-export-<yyyyMMdd>.json` | **原样存为 `.json`**（不 `JSON.parse` 后再序列化、不丢 `sessions`）· `timezoneOffset` = `-new Date().getTimezoneOffset()`（UTC+8 → 480）；缺失/越界 → `400 COMMON_003` · 文件内时间**本地时间、无 `Z`**（唯一例外 `serverExport.generatedAt`，UTC）· 顶层 = `exportVersion`（"1.0"）/ `exportTime` / `totalSessions` / `sessions[]`（插件端导入格式，逐字一致）/ `serverExport{}`（账号/设备/统计/成就/OAuth/登录会话/API key 元数据）· **不含软删会话**（插件端导入按"未删除"落库，导出会"复活" ✗）· **空值为空字符串而非 `null`** · 不含任何凭据 · 限流 3 次/小时 · 不做异步任务（实测全库 707 kB；升级触发：单用户 >10 MB 或 p95 >5 s）|

**后端同步事项（2026-10-18）**：① 只出计划、线上零变化 ② 会话 `current` 由后端判定、导出流式——我们的功能设计不用改 ③ 错误码零新增（`AUTH_008` 复用为"该会话已被登出"
——**此条已被最终契约取代：被踢 → `AUTH_003`** ✗→✓）
④ 交付顺序 R1→R2→R3 ⑤ 规划章节未实现前不照写 ⑥ 他们的计划文件已按代码改正（此前 `AUTH_013–018` 语义记录错位；**我们的映射表是对的**）。

**第二轮同步（同日 · 只含新信息）**：`userAgent` **采纳**（8→9 字段；原文、可空、≤512、不解析、轮换不变；与 `session_id` 同一迁移、**不影响排期**）·
导出**无外壳**（首行即 `header`）· 会话**按 `lastUsedAt` 倒序** · 行内**无 `deviceId`**（将来可加、无迁移）· 导出含软删除会话（`isDeleted`）·
刷新与吊销**按会话串行化**（"踢了就一定失效"；既有登出接口一并覆盖）· 凭据：JWT 三端点全通，API key 分别 WRITE / READ（我们走 JWT，无需配置）。

**最终契约（2026-10-19 · ctt-server v0.83.0 · 取代此前口径）**：端点总览 = `PATCH /users/me`（10 次/小时）· `GET /users/me/sessions`（60 次/小时）· `DELETE /users/me/sessions/{id}`（10 次/小时）· `GET /users/me/export`（3 次/小时）；
鉴权：JWT 或对应 scope 的 API key（我们走 JWT ✓）；错误码零新增（`COMMON_002` 404 / `COMMON_003` 400 / `AUTH_003` 401 / `AUTH_020` 403 / `AUTH_022` 403 / `RATE_LIMIT_001` 429）。与我们早前口径的差异：

| # | 早前口径 | 现在 | 我们的动作 |
|---|---|---|---|
| 1 | 导出为 `application/x-ndjson`、逐行 `type` | **单一 JSON 文档**（`.json`）| 接入按 JSON 下载；计划里"逐行解析"的说法作废 ✗（**尚未写代码，无需返工** ✓）|
| 2 | 导出无参数 | `timezoneOffset` **必填**（±720）；缺失/越界 = `400 COMMON_003` | 导出按钮带参数（`-new Date().getTimezoneOffset()`）✓ |
| 3 | 被踢会话刷新 → `AUTH_008` | **`401 AUTH_003`** | 无需新映射：`AUTH_003` 已是终态码（清令牌 + 跳登录）✓；但**通用文案表里的 AUTH_003 是"重置链接无效"** ✗ ⇒ 会话场景只走终态路径、不借用通用文案 ✓ |
| 4 | 文件名含 `<userId>`、`.ndjson` | `ctt-export-<yyyyMMdd>.json` | 仅命名 ✓ |
| 5 | 会话列表 / 吊销 / 显示名 | 不变 | 无 ✓ |

会话列表补充（最终口径）：`lastUsedAt` 可空（从未刷新 = `null`）、可空字段**键始终存在**（值为 `null`）、`limit` 默认 20 / 上限 100、限流 **60 次/小时**（早前口径 20 ✗）、API key 调用时 `current` 恒 `false` ✓。

另有一处反转：第二轮所说的"导出含软删会话（`isDeleted`）"**已作废**——最终契约**不含软删会话**（否则插件端导入会"复活"已删记录 ✓）。

**后端两处顺带发现**：① 插件会话刷新时被误记为网页会话、有效期被续成 30 天（配置中"插件端 14 天"从未生效）——**随 R2 一并修**，修前列表里插件会话会显示成网页登录 ✓
② 他们计划文件的 OAuth 错误码清单与代码不符，已改正 ✓。

#### 交付清单

| 子任务 | 核心产出 | 状态 |
|---|---|---|
| S1 设置骨架与导航修正 | SettingsShell 四段（后删除）+ `/devices` 重定向 + 菜单指向修正；五段导航现由 AppSidebar 承担 | ✅ 已完成（2026-10-19）|
| S2 i18n 基建 | i18n 实例 + 词条包 + 切换器 + 格式统一 + check-i18n | ✅ 已完成（2026-10-20）|
| S3 词条迁移 | 六批全部完成；914 键对齐；含模板文本/属性/常量表/图表轴/`document.title` 的兜底扫描 | ✅ 已完成（2026-10-27 · v0.67.1）|
| S4 账号与安全整合 | `/settings/security` + 条款版本 + store 字段 + R1/R2/R3 接线（`src/features/settings/views/SecurityView.vue:94-97`） | ✅ 已完成（S4a v0.70.1 · S4b v0.71.0） |
| S5 偏好页 | 主题 ✅ · 语言 ✅ · 减少动效 ✅（三态 + 根属性承载结论 + 首帧同步 + 落地页联动）| ✅ 已完成（2026-10-27 · v0.68.0）|
| S6 设备与 API Keys 归属 | 路由迁入 ✅ · 旧路径重定向 ✅ · 两页互链 ✅（`DeviceListView.vue:166-168`、`ApiKeysView.vue:233-235`） | ✅ 已完成（v0.69.0） |
| S7 后端跟进 | 契约最终版（v0.83.0 已实现，**线上已部署 0.87.1** ✓）· 接入设计并入 S4 | ✅ 已交付 · 2026-10-28 核实 |

#### 风险与开放问题

| 风险 | 反例 / 已知例外 | 规避 |
|---|---|---|
| ~~i18n 大爆炸迁移回归面广~~ | 已发生并已收口 | 六批分批迁移 + 每批全量门禁；最终 914 键、单测 1589、E2E 161 全绿（2026-10-27）✓ |
| ~~词条漂移（新增功能不回写 zh）~~ | 仍适用（长期） | `check:i18n` 守卫 + `Messages` 类型约束（英文加键而中文没跟上是编译错误）✓ |
| 路由改动牵连既有 E2E/书签 | `protected-routes` 断言 `/settings/*`；`/devices` 有独立 spec | IA 变更时同轮更新断言 + 旧路径重定向 ✓ |
| 后端排期不确定 | R1–R5 全在对方仓库 | 需求文本先行、前端就绪设计解耦；S1–S6 不阻塞于后端 ✓ |
| zh-CN 翻译质量 | 机器直译会伤专业度 | 迁移分批 + 每批人工校对；术语表（词条包内注释）✓ |
| 主题/动效偏好与既有机制打架 | `public/theme.js` 首帧只认 `vueuse-color-scheme` | 新增偏好不改既有键；减少动效用独立属性 ✓ |
| ~~双语并存期观感不统一~~ | 已结束（2026-10-27）| 全站迁移完成，无未迁移页面；后续新增功能只需 `check:i18n` 把关 ✓ |
| 端点未上线前误按规划文档实现 | `dev-docs/user/frontend-integration.md` 已加「规划中的端点（尚未实现）」章节 | 接线等待后端「端点已可用」通知；规划章节只作设计参考 ✓ |
| 并行负载下 E2E 偶发单例失败（2026-10-19/20 多轮各一次，每次不同用例） | 单跑与串行均通过；本轮已修四类具体成因：热力图滚动竞态（改轮询）、删号同文定位器（收敛 `role="alert"`）、热力图年度用例整体超时（该用例上限 45s）、落地页"页面不得移动"断言（先等字体与一帧布局、并断言 hash 未变） | 本地全量并行 + 单一 dev server 的组合本身有时序余量不足；CI 走 `workers: 1` + `retries: 2` ⇒ 以 CI 为准；若 CI 仍复现，按失败用例逐一定位（已有先例：每次都能落到具体断言/竞态）✓ |

#### 整体验收标准

- [x] 设置板块：全部设置页从侧栏与头像菜单**可达且指向正确**；无悬空路由常量（2026-10-19 S1 ✓）
- [x] i18n：切换 zh-CN 后**全站**中文（含标签标题、图表轴、属性文案与各类 toast）、刷新保持、`<html lang>` 同步；两词条包键集合相等（2026-10-20 S2 基建 ✓ · 2026-10-27 S3 全量 ✓ 914 键）
- [x] 账号与安全：条款版本展示与 `/users/me` 一致；最后凭证不可解绑有提示（与 `AUTH_018` 对齐）— 2026-12-16 核实：`AccountSection.vue` 以 `authStore.termsVersion`（`/users/me` 的 `applyProfile` 写入，缺失时回退 publicConfig）展示，`AccountSection.test.ts` 覆盖；`PasskeyCard.vue` 对 `AUTH_018` 显示最后登录方式提示（`PasskeyCard.test.ts`），OAuth 解绑 `AUTH_018` 有映射 toast（`ProfileView.test.ts`）
- [x] 外观：主题三档即时生效；减少动效开启后动画时长 ~0（`getAnimations()` 断言）— 2026-12-16 核实：`PreferencesView.test.ts` 覆盖三档单选写入 theme store；`e2e/settings/motion.spec.ts` 实测 reduce 下全文档动画/过渡时长 <1ms 且运行中 `getAnimations()` 为 0，刷新后保持，Full motion 覆盖系统偏好，落地页入场动画在 reduce 下不存在
- [x] 门禁：单测 1589 / E2E 161 / lint / type-check / build 全绿；`check:i18n` 已接入收尾检查（2026-10-27 ✓）
- [x] 需求文本：R1–R3 已实现（2026-10-19 · v0.83.0 最终契约：导出 = 单一 JSON + `timezoneOffset` 必填；被踢 = `AUTH_003`；会话 `lastUsedAt` 可空）；**R4 已否决**（见 §R4 决定）· **R5 已实现并接入**（登录第二步 v0.73.0 · 安全页开启侧 v0.74.0）

#### 明确不做

- 统计面板功能与改进（先放着 ✓）· 邮件模板本地化（后端侧）· 显示时区偏好 · **头像上传（本阶段不做**，保持哈希种子头像 ✓）·
  通知/邮件偏好（R4 已否决）· 托管/运维（第七阶段）· 任何后端代码改动（只出需求文本 ✓）

### 第七阶段：工程质量与生产化 ✅ 已完成（P7.1–P7.8 全交付；P7.6 于 2026-12-15 收口；P7.9 的 PWA 与 SonarQube Cloud 于 2026-12-15/16 交付收口）

> **现状**：生产静态产物由前端发布流程持有（`current` = `0.80.1-881ab6ce9afa`，
> `0.80.0-51fa4cfeece9` 及更早版本留作回滚），后端只保留 `/ctt-server/*` API 路由；
> 前端仓库版本 `0.80.1`。
> 本阶段把**发布权、验收、回滚**收回前端，并把「能上线」变成可重复的证据，而不是一次手工拷贝。
>
> **依赖**：ctt-server 生产可用；ctt-web#2 是生产认证验收单；本阶段**不修改** ctt-server。
> `docs/` 与 `README.md` 仍用英文；本计划与记忆用中文。
>
> **完成定义**：P7.1–P7.8 是首发阻断项；P7.9 是首发后的增强项。任何一项没有证据，不标记完成。

#### 7.0 执行顺序与边界

| 顺序 | 子阶段 | 交付 | 依赖 |
| --- | --- | --- | --- |
| 1 | P7.1 CI 质量门 | PR 上可判定的 lint / type-check / unit / build / 核心 E2E | 无 |
| 2 | P7.2 发布权与静态产物 | 前端可重复发布、保留旧版本、可回滚 | P7.1 |
| 3 | P7.3 生产认证验收 | GitHub OAuth、hCaptcha、Passkey/TOTP 的生产证据 | P7.2、ctt-web#2 |
| 4 | P7.4 性能与可访问性 | 首屏预算、Lighthouse 指标、可访问性门槛 | P7.1 |
| 5 | P7.5 安全与隐私 | CSP/安全头、依赖与秘密扫描、存储说明一致性 | P7.2 |
| 6 | P7.6 可观测性 | 前端错误与 Web Vitals 可定位到版本 | P7.2 |
| 7 | P7.7 发布与回滚演练 | 生产一次发布、一次回滚，旧版本仍可服务 | P7.3–P7.6 |
| 8 | P7.8 文档与交接 | 发布/回滚 runbook、README、计划与记忆同步 | P7.7 |

**边界**：不在本阶段改后端接口、签名或数据模型；不在前端仓库保存生产密钥；生产静态文件的唯一所有者是前端发布流程。

**master 同步节奏**：每个 P7.x 收口时评估一次非 AI 同步，不按单个 PR、也不攒到 P7.8 全部结束；纯 AI/文档阶段不同步。

#### 7.1 P7.1 CI 质量门 ☑（2026-12-13）

- **目标**：阶段收口与 master 合并前，能用同一套门回答「格式、类型、单测、构建、核心链路是否通过」；`develop` 日常不被完整套件拖慢。
- **实施**：新增 `.github/workflows/ci.yml`，在 `master` PR/push 与手动 `workflow_dispatch` 上执行完整门；`develop` 用本地 `vp check`、相关单测/构建与必要 E2E，不接生产库，不按每个 push/PR 跑全套。
- **验收**：master PR 干净时全绿；故意破坏类型或单测的探针 PR 必红；develop 的本地门有记录；required check 能阻止 master 合并；workflow 中不出现明文密钥。
- **证据**：master CI run、红灯探针 PR、develop 本地门输出；不把本地「我跑过了」当 master CI 证据。

- **落地**：`gate` 是 `master` 的 PR/push 与 `workflow_dispatch` 上唯一的必需检查，覆盖格式、lint、类型、单测（含 release 工具测试）、构建与首屏预算、E2E、依赖审计、秘密扫描、隐私存储一致性；`#17` 用四个确定性探针证明检查能红，`#20` 让审计在 registry 不可达时不误报。
- **证据**：`master` 同步 PR #25/#26/#29 与手动 dispatch `49105977324` 均绿；`lint, types, unit, build, e2e` 已设为 master 的 required status check。develop 的日常改动只跑本地相关门。

#### 7.2 P7.2 发布权与静态产物 ☑（2026-12-13 切换完成）

- **目标**：前端从 clean checkout 独立发布，静态产物由发布流程独占；发布与回滚都可重复。
- **实施**：`pnpm build` 产物写入不可变目录 `releases/<version>-<sha>`；用原子 symlink 切换 `current`；由 edge/nginx 指向该目录；旧 release 至少保留 1 个；发布脚本禁止直接覆盖正在服务的目录。
- **验收**：生产 `index.html` 引用的带 hash 资源与本次构建一致；`curl -I` 为 200；旧版本目录仍存在；回滚只切 symlink，5 分钟内完成；发布日志包含版本、commit、时间与产物摘要。
- **证据**：发布日志、`sha256sum`、生产 `curl` 响应、回滚前后版本对比；不把口头声明当证据。
- **已交付的部分（`#28`，`c99670e`）**：`scripts/release.sh` 从干净 checkout 构建，发布到 `releases/<version>-<sha>`，经 `.current.<pid>` + `mv -T` 原子翻转 `current`，`--keep` 修剪永不删除正在服务的目录；`scripts/rollback.sh` 不重建、只翻符号链接。两个脚本共用 `<root>/.release.lock` 串行化（发布/发布、回滚/修剪），且都拒绝 `.`/`..` 逃出 `releases/`。10 个临时目录测试含红-绿证明，shellcheck 与 dry-run 全绿。
- **切换（2026-12-13 15:49Z）**：生产 static root 实际在 access host `dogyun-hk` 的 nginx（`/var/www/ctt.ahogek.com`），只有 `/ctt-server/*` 走隧道到 Caddy；在 edge 上加静态 `root` 是死配置。已从干净 `725cb96` 发布 `0.78.3-725cb9696062`，当时 `current` 指向该目录（17:36Z 已切到 `0.79.0`，见 §7.10）；`/release.json`、入口资源 sha256 三方一致；nginx worker 可穿越读取。静态产物的唯一所有者是前端发布流程。
- **安全头**：同一份 vhost diff 在六个 `add_header` location 内联补上 CSP（含 `frame-ancestors 'none'`）、XFO、nosniff、Referrer-Policy、Permissions-Policy，404 与 SPA 兜底也带全；备份 `.bak-1797175775`（切换前，回退会丢五头）与 `.good-1797179319`（含头）。
- **审计后的收尾**：移除生产根里的 `…-drill` 目录（否则 `--previous` 会选它），把部署根从 `501:staff`（host 上无此 uid）改为 `root:root`，验证 `--previous` 在只有一个 release 时给出明确错误而非误翻。

#### 7.3 P7.3 生产认证验收 ☑（2026-12-14，#2 关闭）

- **目标**：用户能在生产完成 GitHub OAuth、hCaptcha、Passkey/TOTP 全链路，失败有可读反馈。
- **实施**：按线上 `/v3/api-docs` 逐条核对回调与挑战端点；用测试账号走 OAuth 回跳、Cookie 刷新、hCaptcha、通行密钥注册/登录/第二步；录制最小证据；不在仓库写真实 sitekey/secret。
- **验收**：四项链路各有一条生产证据；刷新令牌只存在 httpOnly Cookie；未登录/过期/重放路径有明确错误码映射；issue #2 的验收清单逐项勾选并有链接。
- **证据**：issue #2 评论、脱敏截图/录像、网络请求摘要（不含 token/cookie 值）。
- **落地（#2，2026-12-14T14:32Z 关闭）**：owner 在真实浏览器会话跑完四项，全部 PASS —— GitHub OAuth 回跳直达看板、
  Passkey 注册后 Touch ID 免密登录、TOTP 登记 + 第二步、恢复码；无 refresh token 落入 URL 片段，未登录/过期有错误码。
- **两条 follow-up 复验（2026-12-14T16:33Z）**：关闭 2FA 后邮箱 + 密码直接进看板，无挑战页；
  captcha 跟随界面语言（首载 `hl=en`，切到简体中文后 `hl=zh`）。即 #48 修复随 0.79.1 上线、#45 关闭。

#### 7.4 P7.4 性能与可访问性 ☑（2026-12-13）

- **目标**：首发不因包体、LCP、CLS、INP 或键盘/读屏问题退化。
- **实施**：接入 `rollup-plugin-visualizer`，首屏 chunk ≤200KB gzip；`@lhci/cli` 对生产构建跑 LCP <2.5s、CLS <0.1、INP <200ms；可访问性 ≥90；至少覆盖 1440×900 与 390×844，亮/暗两种主题。
- **验收**：预算超限时 CI 红；Lighthouse 报告随 PR 保存；键盘可完成登录与设备吊销；不引入新的第三方运行时图标/字体。
- **证据**：visualizer 报告、Lighthouse JSON/HTML、关键页面截图。

- **落地（`#27`，`124ad95`）**：`pnpm build` 现为 `type-check → build-only → check:bundle`；预算按**首屏闭包**（脚本 + `modulepreload` + 启动即取的 `zh-CN` 分片）计，实测 **189.3 kB / 200 kB**，把常量降到 150 后构建立即以 `Over budget by 39.3 kB` 失败。Lighthouse 覆盖 4 页 × 2 视口 × 明暗共 16 次审计（后续改为每页每 profile 3 次、共 48 次，见本节的抖动修复条），实测 LCP 0.41–1.37 s、CLS 0–0.006、TBT 0–1 ms、a11y 91–100；报告以 artifact 保留 7 天。
- **评审补的两处（`7bcaeee`）**：其一，**重定向必须判失败** —— SPA 跳转后 `requestedUrl`/`finalUrl`/`mainDocumentUrl` 都仍是原路径，只有 `finalDisplayedUrl` 反映 `/auth/login`，故门禁比较后者，种子失效时 8 条受保护审计整批退出 1；其二，fixture 的 `IDE`/`DEVICE` 键名改为 `IDES`/`DEVICES`，与 `DistributionTypeSchema` 对齐，避免将来设备面板拿语言桶而门禁仍绿。
- **顺带修掉的真问题**：`SummaryStatGrid` 在手机宽度下数值落地时塌陷 ~0.15 CLS，改为预留数值盒与 delta 行的空间（390 px 与 1440 px 实测卡片高度前后一致、无 layout-shift 记录）。
- **已知边界**：Lighthouse 用 fast-4G lab 模型（不注入 CPU 降速）；移动现场模型下 `/dashboard` LCP ≈ 6 s，属真实低端设备结论，留给现场数据；INP 以 TBT 代理。
- **门禁抖动修复（`#65`，2026-12-15）**：master 最近 12 次 run 只红 1 次（run `49351026471`），唯一失败项是 TBT 350 ms 超 300 ms，同一 commit 下一轮 255 ms 即绿——`numberOfRuns: 1` 把 runner 争用当成了回归。`collect.numberOfRuns` 1 → 3；`total-blocking-time` 改 `median`（三次中位数吸收一次尖峰），LCP/CLS/accessibility 仍 `pessimistic`（三次每次都要过），300 ms 预算与 INP <200 ms 产品目标都不动。`check-lighthouse.mjs` 把每个 profile 的 LHR（JSON 与 HTML）移进 `.lighthouseci/<profile>/` 后逐个 assert：`lhci assert` 只按 final URL 聚合，48 条混在一个目录时中位数会被两个桌面 profile 拉平（实测阈值 3.5 ms 时混合目录绿、`mobile-dark` 自身中位数 4 ms 红）。
  本地实跑 48 次审计 **386 s 全绿**：TBT 中位数只有 `/dashboard` 非零（`mobile-dark` 4、`desktop-light` 3、`desktop-dark` 6 ms），LCP 最大 1.47 s、CLS 最大 0.006、a11y 最小 91。回归检测力：同一批记录按 1 ms 断言仍红（`found 4/3/6`）；把 `mobile-light` `/` 的三次记录改一次 350 ms 仍绿（中位 0），改两次即红（中位 350，`found 350`）。代价：collect 从约 2 分钟增至约 6.5 分钟。rebase 到 `develop`（`8696884`）后再跑一次仍全绿（16 组 page×profile 的 TBT 中位数全为 0，LCP 最大 1.37 s、a11y 最小 91）。

#### 7.5 P7.5 安全与隐私 ☑（2026-12-14，前端侧收口；API 路由残差移交后端）

- **目标**：生产头、依赖、秘密与存储说明都可核对。
- **实施**：CSP 与安全头由 edge/nginx 下发（含 `frame-ancestors`）；hCaptcha sitekey 走环境注入；`pnpm audit --prod` 与秘密扫描进 CI；`privacy-{en,zh}.ts` 的存储表与源码逐键一致；依赖升级走独立小 PR。
- **验收**：生产响应头含 CSP 且无 inline script 例外；无 HIGH/CRITICAL 漏洞；仓库无密钥；`privacy-parity` 测试绿；第三方仍只有认证页 hCaptcha。
- **证据**：`curl -I` 头、audit 报告、扫描报告、隐私一致性测试输出。

- **已落地（`#16`）**：`scripts/scan-secrets.mjs`、`scripts/check-privacy-parity.mjs` 与依赖审计进入同一 `gate`，`pnpm audit --prod --audit-level=high --ignore-registry-errors` 在 registry 失效时不误报也不漏报真漏洞；master 的绿 run 即这三项的证据。
- **生产头证据（`#33`，2026-12-13 15:19–16:12Z）**：`/`、SPA 兜底、hashed JS/CSS/SVG、`/theme.js` 与 404 的响应头由 nginx vhost 的六处 `add_header` 内联下发，实测含 CSP（含 `frame-ancestors 'none'`）、`X-Frame-Options: DENY`、`nosniff`、`Referrer-Policy: strict-origin-when-cross-origin` 与 `Permissions-Policy`；文档仍保留 meta CSP 兜底，页面只有两个带 `src` 的 `<script>`，无 inline 例外。备份 `.bak-1797175775`（切换前，回退会丢五头）与 `.good-1797179319`（含头）留在宿主上。
- **残差（ctt-server 侧，不在本仓）**：`/ctt-server/*` 仍缺 `Permissions-Policy`，另有 `Referrer-Policy: no-referrer`、契约外 `X-XSS-Protection`、API CSP 的 `img-src` / `connect-src` 少 hCaptcha 裸域、`HEAD` + `Origin` → `403` 四处；#33 复验后四项不变且无新回归。五处分歧与最小修复见 `.omp/requirements/2026-12-14/api-response-header-drift.md`，归 ctt-server owner。HSTS 只在明文 301 上验证过，同属该交接。

#### 7.6 P7.6 可观测性 ☑（2026-12-15）

- **目标**：生产错误能回答「哪个版本、哪个页面、什么错误」，且不采集个人数据。
- **实施**：Sentry（或等价服务）通过 `VITE_SENTRY_DSN` 注入；`release` 使用 `package.json` 版本 + commit；上传 source map；对邮箱、token、cookie 做 scrub；未配置 DSN 时保持 no-op，不阻塞本地/预览。
- **验收**：合成错误在生产可见并带 release；错误事件不含 token/cookie/邮箱；关闭 DSN 时页面无报错；包体增量在 P7.4 预算内。
- **证据**：一条脱敏错误事件、release 字段、包体对比。
- **代码上线（`#30`，`0.79.0` 起在线上）**：错误上报是 opt-in，未配置 `VITE_SENTRY_DSN` 时无 SDK chunk、无请求、
  无控制台输出；带 DSN 时在 `mount` 后动态加载，首屏实测 190.4 kB / 200 kB；`beforeSend` / `beforeSendSpan` 洗邮件、令牌、
  Cookie、`ctt_*` 存储、2FA 挑战与验证码；source map 上传只在 master push，PR 构建跳过。
- **生产验收（2026-12-15，`0.79.3-4e2de7d00564`）**：生产页抛出 `ctt-sentry-verify-0.79.3`，Sentry 项目 `javascript-vue`
  记为 `JAVASCRIPT-VUE-2`；入口 `/assets/index-ClK0yU9j.js`，`indexSha256 1b9f9eb4…1969a845`；release 身份为
  `<version>+<shortsha>`（本次 `0.79.3+4e2de7d`）。#8 已关闭，验收证据写在该 issue 的关闭评论里。
- **DSN 与凭据**：`VITE_SENTRY_DSN` 存仓库变量、构建时注入；`SENTRY_AUTH_TOKEN`（job `org:ci`）存 secret，仅用于 master push
  的 source map 上传；两者都不进构建产物之外的仓库文件。首次 0.79.3 构建漏注 DSN（环境变量未带到 build host），
  坏产物已删除并以仓库变量重建。
- **CSP 缺口（本轮真因）**：SDK 已捕获错误但投递被浏览器拦下 —— `connect-src` 不含 ingest origin
  `https://o4512601085640704.ingest.us.sentry.io`。修复取**两处 CSP 的交集**：`index.html` 的 meta 与 vhost 的六个 location
  同时追加该 origin（只改 HTTP 头不够，页面 meta 仍会拦）；vhost 备份 `ctt-server.conf.bak-1797270556`，`nginx -t` 通过后 reload，
  0.79.3 实测两类 CSP 都含该 origin。
- **计费**：Sentry Developer（免费）计划，账户**无支付方式**；超额按官方语义丢弃事件、不扣费，因此不存在账单风险。
- **残差**：`JAVASCRIPT-VUE-1`（`Object captured as exception with keys: statusCode,statusMessage`）是验收期间出现的真实事件，
  不是本次合成错误；尚未排查，若复现再看。它不改变 P7.6 的验收结论。

#### 7.7 P7.7 发布与回滚演练 ☑（2026-12-13，带残差）

- **目标**：第一次由前端执行的生产发布与回滚都有记录。
- **实施**：按 P7.2 发布一个新版本；在观察窗内检查首页、登录、设置、静态资源 200；随后回滚到上一 release；再切回新版本（可选）。
- **验收**：发布后生产版本与 `package.json` 一致；回滚后旧资源仍可用；两次切换均无白屏/控制台致命错误；runbook 步骤可被另一人照做。
- **证据**：发布/回滚日志、版本对比、关键页面截图、控制台与网络摘要。
- **已执行**：15:52–15:53Z 四次翻转（正式→drill→正式→drill→正式），每次首个请求时间与 `/release.json`、入口资源 200 均已记录；`open_file_cache` 未启用，实测翻转后下一请求即生效（0 秒窗口）。当时停在 `0.78.3-725cb9696062`（17:36Z 正式切到 `0.79.0`，见 §7.10），首页/登录页实拉可挂载，hCaptcha 渲染、零 console 错误；15:54Z 一次瞬时 `TLS unexpected EOF`，五次重试与之后全部 200。
- **残差**：新人照 `docs/release.md` 演练时发现旧版 runbook 不可端到端照做（构建/服务分处两台机器且传输步骤缺失、非交互 shell 无 node、默认 `--keep 3` 会剪掉需要回退的版本）；已由 `#36` 补齐（见 §7.8）。旧 HTML 的缓存命中仍会在切换后请求旧的 hash 资源并 404，需浏览器重新校验，已记为已知边界。

#### 7.8 P7.8 文档与交接 ☑（2026-12-14）

- **目标**：发布、回滚、故障处理不依赖某一个人记忆。
- **实施**：新增/更新 `docs/release.md` 与 `docs/operations.md`（英文）；README 补生产入口与版本说明；本计划回填证据；`memory-bank/` 记录发布架构与事故教训。
- **验收**：文档中的命令可在 clean 环境复现；回滚步骤不超过 5 分钟；README 不宣称未验证的能力。
- **落地（`#36`，`178c4b0`；`#35`，`493ec3c`）**：`README.md` 与 `docs/operations.md`、`docs/release.md`、`docs/security.md` 按真实拓扑重写——构建机与 access host `dogyun-hk` 分离、产物经 `rsync` 传输、非交互 shell 显式补 nvm/node、保留数不再剪掉 `--previous`、正向翻转与回滚都只切 symlink；`docs/security.md` 把 `/ctt-server/*` 标成「当前行为，待后端修」。新人照 runbook 演练后暴露的四个阻断已在该 PR 内按评审意见修复，并在可能处用 HTTPS 复验。
- **证据**：`master` = `2368599`（`#37` 同步；agent-only 路径 0）；门禁 `49135700591` 是同一棵树的 PR run（绿，9m56s），不是合并后另跑的一次；`memory-bank/domains/release/*`、`index.yaml`、`progress.md`、`activeContext.md` 与 runbook 同步。
- **残差**：API 响应头交接（P7.5）与 #2 生产验收不属于文档范围，见 §7.10。

#### 7.9 首发后的增强项 ✅（PWA 与 SonarQube Cloud 已交付）

- [x] PWA（2026-12-15 · 随 `0.80.0` 上线）：`vite-plugin-pwa` + Workbox，`registerType: 'prompt'`（`autoUpdate` 会在
  部署瞬间整页刷新，丢半写的 API Key、打开的对话框与滚动位置）+ 每小时检查一次更新；预缓存只有构建产物
  （`js/css/html/svg/png/ico/woff/woff2/webmanifest`，忽略 `.map`），`runtimeCaching: []`，`skipWaiting`/`clientsClaim`
  关闭；导航兜底 `/index.html`，denylist 为 `/ctt-server`、`/api`、`/release.json`；跨源请求（Sentry、hCaptcha）不经过 worker。
  策略集中在 `src/lib/pwa/pwa-policy.ts`，`vite.config.ts` 与单测读同一份 ⇒ 测试断言的是构建真正下发的策略。
  线上证据：SW `active`/`controller` 均为 true、`/manifest.webmanifest` 200；登出不需要清缓存（无任何运行时缓存）。
- **发布侧（PWA 带来的新约束）**：vhost 增两个精确 location（`= /sw.js`、`= /manifest.webmanifest`）下发
  `Cache-Control: no-cache`，各自重复六个安全头（`add_header` 不继承）；宿主 `mime.types` 无 `webmanifest` ⇒
  在 location 内用 `default_type application/manifest+json` 修，未编辑共享映射。
- **kill switch 边界**：`VITE_PWA_SELF_DESTROY=1` 必须前缀 `scripts/release.sh`（脚本自己跑 `pnpm build` 门，
  只前缀 `pnpm build-only` 会把 stub 建进随后被覆盖的目录），且必须来自 `current` 未服务的 commit；发布后核对
  `sw.js` 是 ~608 B 的 stub（`grep -c 'registration.unregister()'` = 1），多 KB 的 Workbox worker 说明开关没生效。
  `VITE_DISABLE_PWA=1` 不是这个开关：已安装的 worker 不会再被访问，会一直留着缓存。
- [x] Sonar 全量规则（2026-12-16 · 已接入 SonarQube Cloud）：org `ahogek`（Free 计划，无支付方式），
  项目 `AhogeK_ctt-web`（公开）；GitHub App 仅授权 `ctt-web` 仓库；AutoScan 零配置 ⇒ 无 `SONAR_TOKEN`、
  无工作流改动、无 `sonar-project.properties`。首轮分析：63k LOC、117 open issues（Overall code）、
  重复率 8.9%、覆盖率暂无数据、安全评级 C、1 条分析 warning、质量门禁未计算。推送自动分析，PR 新推送同跑。
  接入前继续用 oxlint 覆盖能覆盖的规则，覆盖不了的明说。2026-12-16 UI 分诊：19 个 OPEN 全部处置
  （Accept 12 / False positive 7，登记见 `docs/security.md`）；新代码重复率门禁待处理（3.74% vs 3%）。
- [x] 依赖自动升级：Renovate/Dependabot 只开小 PR，CI 全绿才合并；基础镜像与前端依赖分开配置。
  （2026-12-15：配置已随 #51 合入 master，`app/renovate` 开出 #55/#56，但无 check、无合并，生效待核。）
  （2026-12-15 复核：生效已确认。#56（@tsconfig/node24 → 24.0.6 patch）2026-12-14T17:10:46Z 合入 develop
  （`946730f`）；#55（node24 → node26 replacement）17:11:10Z 关闭，未合入。关闭后由 `0a82d29` 在
  `.github/renovate.json` 增加 rule：`matchPackageNames: ["@tsconfig/node24"]` +
  `matchUpdateTypes: ["replacement"]` + `enabled: false`——CI 现已钉 `node-version: '26'`（`.github/workflows/ci.yml:52`），
  但 `package.json` engines 仍允许 ≥20.19/≥22.12；`@tsconfig/node26`（26.0.2）会把 target/lib 抬到 es2025
  （含 ESNext.Temporal）并丢掉 `strict`，运行时基线尚未统一到 26，仍属人工决策。提交前缀均为 `chore(deps)`。
  同日 Renovate 开出并合入 #62（@types/node → 26.6.12）、#63（eslint-plugin-playwright → 2.12.3）、
  #66（tailwind-merge → 3.7.3）、#67（@playwright/test → 1.66.0）；#63 因 2.12.3 发布仅 32 分钟违反
  pnpm 12 内置 `minimumReleaseAge`，由 #68（`9689e85`）回退到 2.12.2。）

#### 7.10 发布就绪状态（2026-12-16）

- **线上**：`current` = `0.80.1-881ab6ce9afa`（entry `/assets/index-6lFLg-xR.js`，`indexSha256 de7d297b…accfdf`，
  `createdAt 2026-12-16T11:20:38.339Z`）；`/release.json` 的 version / commit / entry / hash 与线上 `curl` 一致；
  盘上 9 个 release，回滚前驱为 `0.80.0-51fa4cfeece9`，另有 `0.80.0-c2e1c7a7308b`、`0.80.0-f8c72b5f9eb8`、
  `0.79.3`、`0.79.2`、`0.79.1`、`0.79.0`、`0.78.3`，回滚只切 symlink（P7.2 / P7.7 已演练）。
- **2026-12-16 发布（0.80.1-881ab6ce9afa）**：版本 0.80.1；含 a11y 表单标签（#109）、脚本守卫与 Sonar 修复
  （#107）、仓库卫生（#108）、发布文档（#106）与 master 同步（#110）；回滚前驱 `0.80.0-51fa4cfeece9`。
- **2026-12-15 同步发布（0.80.0-c2e1c7a7308b）**：依赖刷新（#75，当时 vue-router 暂钉 5.4.0 规避 #77，2026-12-16
  已由 PR #91 解钉 5.7.1）与文档同步（#73、#78）；按 AGENTS §4.7 仅依赖变更不改版本号，仍为 0.80.0。
  Renovate 生效中：#70（eslint-plugin-playwright）、#71（commitlint）、#72（@lucide/vue）、#76（vue ecosystem）均已开出；
  #76 带 vue-router 5.4.0 → 5.7.1；PR #91（`d544fc8`）已移除 `.github/renovate.json` 的 hold 规则并关闭 #77，
  修法为 landing reveal e2e 的 `loadFreshPage`（reload 前 `scrollTo(0,0)`，断言未改），PR head 全量 e2e 205 通过。
- **2026-12-16 同步发布（0.80.0-51fa4cfeece9）**：仅依赖升级（#72 `@lucide/vue` 1.92.0、#85 `tw-animate-css` 1.5.0）
  与 master 同步（#104 `51fa4cf`）；按 AGENTS §4.7 仅依赖变更不改版本号，仍为 0.80.0。
- **2026-12-15 发布记录（0.80.0）**：内容为 PWA（§7.9 第一项）、Sentry localhost 守卫（#60）、日额度 429 文案（#61）、
  Lighthouse 门稳定化（#65）、依赖五笔（#62/#63/#66/#67/#68）与 master 同步（#69）。PWA 的两个新 location 与
  manifest MIME 修都在同一次 vhost 改动里；实测 SW `active`/`controller` 为 true、manifest 200、六头齐全。
- **2026-12-15 发布记录（0.79.3）**：0.79.3 是 P7.6 的生产验收版本（0.80.0 的回滚目标）；master 同步 PR #58（`4e2de7d`）通过
  `check-master-clean` 与完整 gate 后，由 build host 以仓库变量 `VITE_SENTRY_DSN` 重建并 `tar` 传输；entry hash 三处一致。
  版本内含 CSP `connect-src` 补齐 Sentry ingest origin（`3d79d66`）与版本号（`9f7cb1b`）；0.79.2 只升版本号。
- **0.79.1（2026-12-14）**：第三版，首版走 clone + `tar`（145 个文件）；#2 于 2026-12-14T14:32Z 关闭
  （OAuth / Passkey / TOTP / 恢复码四项生产 PASS），#45 于 16:30Z 关闭，两条 follow-up 已在 0.79.1 复验通过。
  内容：captcha 语言（#48）、品牌全称（#49）、依赖升级（#50；audit 12 → 4）、Renovate 配置（#51）、master 守卫（#47）。
- **历史（保留）**：0.79.0 于 2026-12-13T17:35:35Z 落盘、17:36:11Z 翻链，首次由前端切流，内含 opt-in 可观测性
  （#30）、首页能力文案 24 → 34（#34）与 `rollback.sh` 用法修正（#39）；P7.7 的四次翻转都在 0.78.3 上完成，零窗口。
- **master 与 develop**：产品路径（`src`、`public`、`scripts`、`.github`、依赖与文档）逐字节一致；
  `origin/master` 不含任何 agent 文件（#46 清掉 701 个），每笔同步的 `check-master-clean` 守卫均绿
  （#52 / #53 / #58 / #69；master `f8c72b5` 即 0.80.0 的同步落点）。
- **Renovate（已生效，2026-12-15 核实）**：配置随 #51 合入 master，`app/renovate` 于 2026-12-14T17:01Z 开出 #55 / #56。
  历史观察（2026-12-15）：两条分支当时都没有 check、也没有合并，没有任何 renovate 改动进入 develop，故未写成「已生效」。
  复核：#56 于 2026-12-14T17:10:46Z 由 owner 合入 develop（`946730f`，`chore(deps)`），是 renovate 的第一笔落地；
  #55（node24 → node26 replacement）17:11:10Z 关闭，改由 `0a82d29` 的 rule 永久禁用该 replacement。
  同日 Renovate 开出并合入 #62（@types/node，19:19:56Z）、#63（eslint-plugin-playwright，19:15:03Z）、
  #66（tailwind-merge，19:25:48Z）、#67（@playwright/test，19:28:43Z）；#63 随即由 #68（19:18:03Z，`9689e85`）
  回退 `eslint-plugin-playwright` 至 2.12.2。
- **未合并**：无 open PR（#56 已合入、#55 已关闭并加 rule 抑制）；远端残留 `renovate/tsconfig-node24-replacement`
  分支（#55 关闭后未清理），不影响其他 PR。
- **需 owner**：P7.6 已无阻塞（#8 关闭；DSN、上传 token、CSP 均已就位并端到端验证）；
  API 安全头五处分歧已移交 ctt-server（P7.5），不阻塞前端发布，只阻塞「同一 origin 响应头一致」的表述。
  P7.9 的 Sonar 已于 2026-12-16 接入 SonarQube Cloud（AutoScan 零配置，无 token/工作流改动），不再阻塞。
- **已修复（2026-12-15，随 0.80.0 上线）**：`JAVASCRIPT-VUE-1` 经查为 `url=http://localhost:4173/settings/profile`、
  `release=0.79.3+4b6ddef` 的本地 preview 事件，不是生产用户。根因：本地/测试构建带 DSN 时会把事件写进生产
  Sentry 项目。#60 让 localhost / 127.0.0.1 / ::1 / 0.0.0.0 完全不加载 SDK，preview 与 e2e 不再污染生产信号。
- **事故 1（清单）：14 个已合 PR 带着未勾项合并（2026-12-15）**：合并前没人跑清单检查，14 个 PR 的 `- [ ]` 原样
  进了 develop。已加 AGENTS 硬规则——合并前 `grep -c '^- \[ \]'` 必须为 0——并把 14 个 PR 的勾选回填。
  同源一条：#57 合并后 master run 实际因 Lighthouse TBT 350 ms 红，而 PR run 是绿的；PR 绿不是合并后的证据
  （#65 的三次中位数正是从此而来）。
- **事故 2（供应链接口）：Renovate 推送了刚发布 32 分钟的包（2026-12-15）**：`eslint-plugin-playwright` 2.12.3
  发布 32 分钟即进 PR，违反 pnpm 12 内置的 `minimumReleaseAge`（**是 pnpm 内置策略，不是 `pnpm-workspace.yaml`
  里的数字规则**），develop 的 frozen install 直接失败。已回退 2.12.2（#68）。教训：Renovate 不认识这条内置门槛，
  新包 PR 合入前必须过 frozen install，「只开小 PR」不等于安全。

### API Key 管理 ✅ 已完成

> **归属与时间线**：本模块前端交付为 **v0.11.0 – v0.15.2（2026-08）**，早于第三阶段（Dashboard，v0.19.0）与第六阶段（设置 IA，v0.69.0）；后端端点为 ctt-server **v0.36.0 – v0.40.1**。页面最终位于第六阶段的 `/settings/api-keys`（`src/router/modules/settings.ts:47-52`）。本节因沿革保留在第七阶段之后，**不是第七阶段或第八阶段的交付**——读阶段边界以第六阶段为准。
> **实施状态：** ✅ 已完成（前端 v0.11.0 – v0.15.2；后端 ctt-server v0.36.0 – v0.40.1）
> **本阶段目标：** 在「设置」板块新增 `/settings/api-keys` 子页面，为 JetBrains 插件用户提供 API Key 的创建 / 查看 / 吊销完整闭环，对接 ctt-server 的 `/api/v1/auth/api-keys` 端点。
> **核心复用：** `lib/api/instance.ts`（JWT Bearer 自动注入 + 401 拦截）/ `lib/schemas/`（Zod 运行时校验）/ `vee-validate`（表单校验）/ TanStack Query v5（Server State + 30s staleTime）/ `shadcn-vue`（Dialog / Table / Badge / Skeleton 组件）/ Sonner toast。
> **后端能力（已就绪）：** CRUD 端点（REST + Swagger）/ SHA-256 哈希存储（raw key 仅创建时返回一次）/ 认证管线 `Bearer cttak_xxx_xxx` / Scope 权限 `READ` · `WRITE` · `SYNC` · `ADMIN` / 全生命周期审计事件 / 限流（创建 10/小时/用户，认证 10 次失败/60 秒/IP）/ 集成测试覆盖率 93.5% / 83.5%。
> **设计原则：** raw key 仅创建时展示一次，前端不存储；列表页仅显示 `keyPrefix` + 元数据；吊销操作需二次确认；不做 Key 编辑（scope/expiresAt 不可修改，需吊销后重建）；不做批量吊销；不做使用统计图表（首期只显示 `lastUsedAt`）。
> **视觉参考：** 列表页参考 GitHub Settings → Developer settings → Personal access tokens；rawKey 展示参考 Stripe / OpenAI 创建密钥后的一次性弹窗。
> 待确认 当前仅作为 JetBrains 插件认证凭证的管理界面，不涉及多租户密钥分发。
#### 页面结构
- 路由：`/settings/api-keys`（**Settings 板块**，与「个人资料 / 账号安全 / OAuth 绑定」并列，需登录）
- 布局：页头（标题 + 说明 + 「创建 API Key」按钮）→ 空状态（列表为空）→ 表格列表（名称 / 前缀 / 权限 / 状态 / 最后使用 / 创建于 / 过期于 / 操作）
- 三个弹窗：**创建 Key 表单** → **RawKey 一次性展示** → **吊销确认**（都用 Modal 承载，不新增独立创建页 / 详情页）
- 状态标签：`ACTIVE`（绿）/ `EXPIRED`（灰）/ `REVOKED`（红），使用 shadcn-vue Badge 组件
#### 关键错误码提醒（详见 dev-docs/apikey/`frontend-integration.md`）
- `409 AUTH_014` — 达到 20 个 API Key 上限（表单顶部横幅提示）
- `429 RATE_LIMIT_001` — 创建限流（10 次/小时/用户），friendly toast + `Retry-After` 倒计时
- `401 AUTH_010` — Key 不存在或不属于当前用户（**BOLA 防护，两种情况同一错误码，不泄露 Key 是否存在**）
- `401 AUTH_002` — JWT 过期，走全局登录拦截，本模块不做特殊处理

#### G：API Key 列表页骨架 ✅ 已完成
**目标：** 已完成（v0.11.0）— 打通 `/settings/api-keys` 路由，实现 GitHub PAT 风格表格 + 加载/错误/空态。
> 📌 **接口**：`GET /api/v1/auth/api-keys`（列表，JWT 认证；后端同时提供 `GET /{id}` 详情接口，列表已含全部字段故首期未调用）
**1. Schema 层**
- [x] `ApiKeySchema`：`id`（UUID）/ `name`（string 1–100）/ `keyPrefix`（`cttak_xxxxxxxx`）/ `scopes: ApiKeyScope[]` / `status: ApiKeyStatus` / `lastUsedAt: string | null`（ISO8601 UTC）/ `expiresAt: string | null` / `revokedAt: string | null` / `createdAt: string`
- [x] `ApiKeyScopeEnum`：`z.enum(['READ', 'WRITE', 'SYNC', 'ADMIN'])`；`ApiKeyStatusEnum`：`z.enum(['ACTIVE', 'EXPIRED', 'REVOKED'])`；TS 类型从 Schema 推导（`z.infer`），禁止手写 interface
- [x] `ApiKeysPayloadSchema`：`{ keys: ApiKey[] }` — 与后端 `ApiKeysResponse` DTO 对齐（后端返回 `RestApiResponse<ApiKeysResponse>`，`data` 内含 `keys` 数组，非直接数组）
**2. API 层（`src/lib/api/api-keys.ts`）**
- [x] `fetchApiKeys(): Promise<ApiKey[]>` — 通过 `apiFetch` 调用，`RestApiResponseSchema` 解包后经 `ApiKeysPayloadSchema` 校验；TanStack Query key：`['api-keys']`，默认 `staleTime: 30s`
- [x] （首期不实现，后端无独立详情端点；如后端后续新增再补）
**3. 页面与组件**
- [x] `src/features/settings/views/ApiKeysView.vue`（路由 `/settings/api-keys`）：页面容器，Skeleton 加载态，错误态（AlertTriangle + Retry），空状态；**表格列表**（GitHub PAT 风格）：名称 / 前缀（等宽字体）/ 权限（Badge 组）/ 状态（Badge）/ 最后使用 / 创建于 / 过期于 / 操作（吊销按钮占位）
- [x] 空状态：无 Key 时展示「No API keys yet — Create an API key to use with the JetBrains plugin」+「Create API Key」CTA（禁用占位，M2 启用）
- [x] 状态标签：`ACTIVE` 绿（emerald）/ `EXPIRED` 灰（outline）/ `REVOKED` 红（destructive），复用 shadcn-vue Badge；scopes 渲染为 Badge 组；相对时间 `formatRelativeTime()`（过去 "3d ago"，未来 `expiresAt` 显示 "in 3d"，null 显示 "Never"），悬浮显示绝对时间；`useApiKeys` composable（`src/composables/useApiKeys.ts`）封装 TanStack Query `useQuery`
- [x] 路由挂载：Settings 板块侧边栏入口「API Keys」已加入 `src/components/app/AppSidebar.vue`（KeyRound 图标，与「Profile」并列）
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Schema | `src/lib/schemas/api-key.schema.ts` | ✅ 已完成 |
| API | `src/lib/api/api-keys.ts`（`fetchApiKeys`） | ✅ 已完成 |
| Page | `src/features/settings/views/ApiKeysView.vue`（四态视图 + 表格 + `useApiKeys` composable，内联实现） | ✅ 已完成 |
**验收标准：**
1. 已完成 手动在数据库插入 3 条测试数据后，`/settings/api-keys` 页面正确渲染表格所有列（含 ACTIVE / EXPIRED / REVOKED 三种状态）
2. 已完成 空状态引导展示「No API keys yet」+「Create API Key」CTA
3. 已完成 状态标签颜色正确（Active 绿 / Expired 灰 / Revoked 红）；scopes 以 Badge 组展示；未登录访问自动跳转 `/auth/login?redirect=/settings/api-keys`（复用 auth guard）
4. 已完成 （已合并至上一行）
**完成记录（v0.11.0）：**
- 新增 `src/composables/useApiKeys.ts`（TanStack Query `useQuery`，`staleTime: 30s`，queryKey `['api-keys']`）
- `AppSidebar.test.ts` 已更新：`KeyRound` mock、`/settings/api-keys` 路由、导航断言
- 验证：`pnpm build`（type-check + build-only）exit 0；`pnpm test:unit` 928/928 全绿；`pnpm lint` clean
- 组件内联实现（与 `DeviceListView` 模式一致），未拆分独立组件文件；「Create API Key」与「Revoke」按钮为禁用占位，M2/M3 启用

#### H：创建流程 + RawKey 一次性展示（含核心 RawKeyDialog） ✅ 已完成
**目标：** 已完成（v0.12.0）— 创建表单弹窗 → 提交 → **RawKey 一次性展示弹窗（（重点）核心）**的闭环已完成，20 个上限与限流错误均正确处理。
> 📌 **接口**：`POST /api/v1/auth/api-keys`（限速 10 次/小时/用户）
> **待确认 安全要求**：raw key 仅在创建响应中返回一次，前端不存储；关闭 RawKeyDialog 后无法找回；后端仅保存 SHA-256 哈希。已完成 已满足：`pendingRawKey` 在对话框关闭时即清除，raw key 不驻留内存。
**1. Schema 层**
- [x] `CreateApiKeyRequestSchema`：`name`（`z.string().min(1).max(100)`）、`scopes`（`z.array(ApiKeyScopeEnum).min(1)`）、**`expiresAt`**（`z.iso.datetime().optional()`，必须为未来时间，与后端 `@Future` 对齐；前端仅做 UX 校验，服务端二次校验为准）
- [x] `CreateApiKeyResponseSchema`：`{ rawKey: string, apiKey: ApiKey }`（`rawKey` **仅此一次返回**）
**2. API 层（`src/lib/api/api-keys.ts`）**
- [x] `createApiKey(data: CreateApiKeyRequest): Promise<CreateApiKeyResponse>`；TanStack Query `useMutation`（`useCreateApiKey`），成功后 `queryClient.invalidateQueries({ queryKey: ['api-keys'] })`（queryKey 常量为 `API_KEYS_QUERY_KEY`，与列表共用）
**3. 页面与组件**
- [x] `CreateApiKeyDialog.vue`（位于 `src/features/settings/components/`）：Dialog 表单（vee-validate + Zod）
- Name 输入框（必填，100 字符限制，建议默认值 `<设备名> — <IDE>` 可编辑）
- Scopes 交互（**采用简化模式**）：预置「JetBrains 插件推荐」（`READ + SYNC`）+ 「自定义」两个 Tab；自定义展开 4 个 checkbox；至少选 1 个，未选则提交按钮禁用
- 过期时间（**预设 + 自定义**）：预设 30 天 / 90 天 / 1 年 / 永不过期单选；「自定义」切换到日期选择器（必须为未来时间）；提交期间 Button loading 态防重复提交；提交成功 → 关闭表单 → 立即弹出 `RawKeyDialog`
- [x] `RawKeyDialog.vue`（**（重点）整个模块最关键的组件**）：遵以下需求实现
- **视觉醒目**：等宽字体（16–18px），warning 色底背景，四周留白
- **易复制**：单击 rawKey 文本区域自动全选；独立「复制」按钮，复制成功后变为「已复制 ✓」（2s 后恢复）；**三层降级**：`navigator.clipboard.writeText` → `document.execCommand('copy')` → 提示「手动全选复制」
- **难关闭（防误触）**：遮罩层点击**不关闭**；键盘 Esc **不关闭**；必须点击「已复制，关闭」按钮才能关闭（**采用强约束：需先点击过「复制」按钮才可点击「关闭」**）
- **警示文案**：顶部图标 + 红字「待确认 此 Key 只显示一次，关闭后无法再次查看」；底部辅助：「请将 Key 粘贴到 JetBrains 插件的『登录』设置中」。**可访问性**：`role="alertdialog"` + `aria-labelledby`，焦点自动落到 rawKey 文本区域
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Schema | `src/lib/schemas/api-key.schema.ts`（新增 Create Request / Response Schema） | ✅ 已完成 |
| API | `src/lib/api/api-keys.ts`（`createApiKey`） | ✅ 已完成 |
| Component | `src/features/settings/components/CreateApiKeyDialog.vue` • `RawKeyDialog.vue` （重点） + `composables/useCopyToClipboard.ts`（`src/composables/`） | ✅ 已完成 |
**验收标准：**
1. 已完成 从空状态开始，创建 → 复制 rawKey → 关闭弹窗 → 列表出现新行（首行）— `useCreateApiKey` 成功后 invalidate `['api-keys']` 触发列表刷新
2. 已完成 表单校验：name 空 → 报错；scopes 全未选 → 提交按钮禁用；过期时间选自定义时若选择过去日期 → 报错
3. 已完成 RawKeyDialog：Esc 键、遮罩点击**均不关闭**；未点击「复制」时「已复制，关闭」按钮禁用；复制成功后按钮启用且文案变为「已复制 ✓」
4. 已完成 复制成功后剪贴板内容与 UI 展示的 rawKey 完全一致（三层降级实现）
5. 已完成 `409 AUTH_014` 展示上限横幅「你已创建 20 个 API Key，达到上限。请先吊销一个不再使用的 Key」，不清空表单；`429` 展示 friendly toast
**完成记录（v0.12.0，2026-08-02）：**
- 新增测试 29 个（schema 8 + clipboard 5 + RawKeyDialog 9 + CreateApiKeyDialog 6 + toast 错误路径 1），全量 957/957 通过
- 错误码补充：`AUTH_014`（20-key 上限）、`AUTH_010`（BOLA）映射至 `api-error.ts`
- 审查修复：`pendingRawKey` 关闭时清除（raw key 不驻留内存）、scopes 空禁用提交、toast 错误路径测试
- 验证：`pnpm build` exit 0；`pnpm test:unit` 957/957；`pnpm lint` clean

#### I：吊销流程 ✅ 已完成
**目标：** 在列表行末对 ACTIVE Key 提供「吊销」按钮，二次确认后调用 DELETE 接口，成功后更新该行状态为 REVOKED。
> 📌 **接口**：**`DELETE /api/v1/auth/api-keys/{id}`**（成功返回 204，JWT 认证）
> **待确认 幂等性**：二次吊销同一 key 后端返回 204，前端**不报错**；连续两次点击不产生额外副作用。**BOLA 防护**：`401 AUTH_010` 覆盖两种情况——Key 不存在 / Key 不属于当前用户，前端**统一提示**「API Key 不存在或已被删除」（不泄露 Key 是否存在）
**1. API 层（`src/lib/api/api-keys.ts`）**
- [x] `revokeApiKey(id: string): Promise<void>` — 调用 `DELETE /api/v1/auth/api-keys/{id}`；**204 空 body 不做 envelope 解析**（ofetch 对 204 返回 null，`RestApiResponseSchema` 解析会失败）；TanStack Query `useRevokeApiKey()`（`src/composables/useApiKeys.ts`），成功后 `invalidateQueries(['api-keys'])`（`API_KEYS_QUERY_KEY` 常量）
**2. 页面与组件**
- [x] 表格行末「吊销」按钮：**仅 `status === 'ACTIVE'` 时显示**；`src/features/settings/components/RevokeApiKeyDialog.vue`（实际路径——原计划 `src/features/api-keys/components/` 已过时）：二次确认 Dialog（AlertDialog，基于本次新增的 `src/components/ui/alert-dialog/` reka-ui 封装原语）
- 标题：「Revoke API Key」；正文：「After revocation, devices using this key can no longer sync data.」+ 「Key 名称：\{name\}」 + 「Key 前缀：\{keyPrefix\}」（等宽字体）
- 「取消」按钮（默认聚焦——`@open-auto-focus` + `preventDefault` 显式化，防误触）+ 「确认吊销」按钮（**destructive 红色**）；提交期间 Button loading 态（Revoking... + spinner）
- 「吊销」按钮（红色，破坏性操作样式）
- [x] 吊销成功后：关闭 Dialog；列表该行状态从 `ACTIVE` → `REVOKED`（红色标签）；「吊销」按钮消失（因不再是 ACTIVE）；Sonner toast「API Key revoked」
- 关闭 Dialog（pending 期间禁止关闭：`handleOpenChange` 守卫）
- 列表页自动刷新（query invalidation），该 Key 状态变为 Revoked
- Toast 提示成功
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| API | `src/lib/api/api-keys.ts`（`revokeApiKey`，DELETE） | ✅ 已完成 |
| Component | `src/features/settings/components/RevokeApiKeyDialog.vue` | ✅ 已完成 |
**验收标准：**
1. 已完成 「吊销」按钮仅在 `status === 'ACTIVE'` 的行末显示；EXPIRED / REVOKED 行无按钮（`ApiKeysView.test.ts` 集成测试覆盖）
2. 已完成 二次确认 Dialog 正确展示 Key 名称 + keyPrefix；吊销 ACTIVE Key 后：列表状态变为 REVOKED（红色标签），toast 提示成功（组件 + 视图测试覆盖）
3. 已完成 **幂等**：前端 `isPending` 守卫防双击 + 后端 204 幂等双保险；连续两次点击不产生前端错误
4. 已完成 **BOLA**：`src/lib/api/instance.ts` 拦截器修复——AUTH_010 属资源级 401（用户已认证），不再触发登出；前端统一提示「API key not found or no longer accessible.」（不区分“不存在”与“无权限”，复用 `mapApiErrorCode` 映射）
**完成记录（v0.13.0，2026-08-04）：**
- AUTH_010 拦截器修复是本次关键前置：原逻辑对任意非可重试 401 移除 token 并派发 UNAUTHORIZED_EVENT（登出），会导致吊销他人 key 时用户被强制登出（违反验收标准 4）
- UI 文案为英文（*当时*项目强制英文、i18n 未启用）；计划中中文文案为概念描述 —— **该策略已于 2026-10-27 反转**：界面文案统一走词条包，中英双轨 ✓
- 新增 `src/components/ui/alert-dialog/` reka-ui 封装（8 文件 + index）——项目原本缺失该 shadcn-vue 原语
- 测试 +28：api-keys.test.ts +7、instance.test.ts +3（AUTH_010 flat/wrapped）、useApiKeys.test.ts +5、RevokeApiKeyDialog.test.ts +8（含焦点）、ApiKeysView.test.ts +5（新建）→ 985/985（58 files）
- 两轮双轴审查（Standards + Spec）：修复 `selectedKeyForRevoke` 状态清理、Cancel 默认聚焦显式化、JSDoc 准确性、视图集成测试；AlertDialogAction 按 shadcn 完整原语集惯例保留
- 验证：`pnpm type-check` / `build` / `test:unit` / `lint` 全绿；版本 0.13.0（develop + master，非 AI 内容已 cherry-pick）

#### J：边界打磨、错误映射与集成 ✅ 已完成
**目标：** 覆盖所有异常路径，完善加载 / 错误 / 边界态，接入错误码映射，与「设置」板块整体导航打通。
**错误码映射（对齐 dev-docs/apikey/**`**frontend-integration.md**`**）：**
- [x] `409 AUTH_014` → 创建表单顶部横幅（v0.12.0 已实现，本轮回归验证）：「You have reached the maximum of 20 API keys. Revoke an unused key before creating a new one.」+ 表单内容不清空
- [x] `429 RATE_LIMIT_001` → toast 读秒：新增 `getRetryAfterSeconds(error)` 双源兼容（HTTP `Retry-After` 头 delta-seconds/HTTP-date → body `retryAfter` ISO Instant → null），有 timing 显示「Please try again in Ns.」，无则回退静态映射文案；**注意：ctt-server 当前 429 响应既无 Retry-After 头也无 retryAfter 字段（已核对源码），读秒为未来兼容，现实际显示静态文案**
- [x] `401 AUTH_010` → toast 统一提示（v0.13.0 已实现，拦截器排除登出）：「API key not found or no longer accessible.」，不区分不存在与无权限
- [x] `401 AUTH_002`（JWT 过期）→ 不做本模块特殊处理，走全局 token 刷新 / 登录拦截
- [x] 网络异常 / 后端 5xx → `getErrorMessage` 兜底文案（「An unexpected error occurred. Please try again later.」语义等价「服务暂时不可用」）
**边界与打磨：**
- [x] 加载态：列表页首次加载 Skeleton（本轮新增 ≥300ms 防闪烁，成功与错误路径均保持最短展示，有缓存的后台刷新不重现）；Mutation 期间 Button loading（既有）
- [x] 错误态：`useQuery.isError` → 错误占位（图标 + 文案）+ 「Retry」按钮（既有，ApiKeysView 内联实现）
- [x] 排序：默认 `createdAt DESC`（后端已排序，前端保持顺序，无前端排序逻辑）
- [x] 相对时间：现有 `formatRelativeTime` 实现（等效 `dayjs.fromNow()`：`lastUsedAt` null →「Never」、`expiresAt` null → 斜体「Never」、过去/未来日期均处理）；**未引入 dayjs 依赖**（项目 R12 禁冗余依赖，现有实现功能覆盖）
- [x] 可访问性：本轮补强 sr-only 表格 caption + Revoke 按钮行级 aria-label；键盘导航（Tab 到按钮、Enter 触发）为原生 button 行为；Dialog 焦点由 reka-ui 管理 + `@open-auto-focus` preventDefault 显式化（v0.13.0）
- [x] 响应式：≥768px 表格视图；\<768px 卡片视图（v0.15.0 完成，不再延后——用户决定提前实施）
- [x] Settings 侧边栏「API Keys」入口（v0.11.0 已实现，与 Profile 并列）；顶部导航栏本轮新增「Settings」下拉项直达 `/settings/api-keys`；**面包屑未实现**——项目无面包屑组件/体系，侧边栏导航已覆盖，按项目一致性不新增
- [x] （本模块与设备管理不再耦合；API Key 属于认证模型，不属于设备模型）
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| Error | `src/lib/utils/api-error.ts`（AUTH_010 / AUTH_014 / RATE_LIMIT_001 映射 + 新增 `getRetryAfterSeconds`） | ✅ 已完成 |
| Page | 侧边栏入口在 `src/components/app/AppSidebar.vue`（Settings 组）；错误态占位在 `ApiKeysView.vue` 内联实现（图标 + 文案 + Retry）——原计划 `SettingsLayout.vue` / `ApiKeysErrorState.vue` 不适用：项目无面包屑布局体系，错误态无复用场景 | ✅ 已完成（路径修正） |
**验收标准：**
1. 已完成 冒烟走一遍所有异常路径：网络断开 / 20 个上限 / 429 限流 / JWT 过期 / BOLA 越权——各分支均有代码路径与单元测试覆盖（AUTH_014 横幅回归断言、429 双路径、AUTH_010 拦截器 + 组件、AUTH_002 全局既有、网络/5xx 兜底），无未处理 promise
2. 已完成 Skeleton 首次进入展示 ≥ 300ms（成功 + 错误路径均有 fake-timer 测试）；Sonner toast 读秒（`getRetryAfterSeconds` 10 个用例；当前后端无 timing 信息时回退静态文案）
3. 已完成 `AUTH_010` 统一提示不泄露账号信息；键盘 Tab 到「Revoke」按钮、Enter 打开 Dialog（原生 button）；Dialog 焦点管理正确（reka-ui + preventDefault）
**完成记录（v0.14.0，2026-08-07）：**
- 本轮实际新增：`getRetryAfterSeconds` 双源 helper（api-error.ts + barrel 导出）、CreateApiKeyDialog 429 读秒分支、Skeleton ≥300ms 防闪烁（watch + 定时器，卸载清理）、sr-only caption + 行级 aria-label、AppHeader「Settings」下拉直达
- 偏差说明：Retry-After 无后端支撑（双源兼容为未来就绪）；dayjs 不引入（R12，现有 formatter 等效）；面包屑不新增（无项目惯例）；错误态不提取独立组件（内联已完整）
- 测试：+18 → 1003/1003（58 files）；`pnpm type-check` / `build` / `lint` 全绿
- 双轴审查（Standards + Spec）：0 硬性违规；修复投机死代码（`error.retryAfter` 顶层候选）、补 floor/ceil Why 注释、删冗余复位、补错误路径 skeleton 测试
- 版本：0.14.0（develop + master cherry-pick，非 AI 内容）
**完成记录补充（v0.15.0，2026-08-07）——响应式卡片视图：**
- 响应式条目按用户决定提前实施（原标注延后 v2）；表格包 `hidden md:block`，新增 `md:hidden` 卡片视图（复用 statusVariant/formatRelativeTime/scopeLabel，卡片风格对齐 DeviceListView；页头 Create 按钮移动端仍可见，不重复添加）
- 测试 +3 → 1006/1006（58 files）；type-check / build / lint 全绿；版本 0.14.0 → 0.15.0

#### K：测试覆盖（Unit + Component + E2E） ✅ 已完成
**目标：** 认证 / API Key 核心链路有自动化保障，与项目已建立的测试体系对齐（Vitest 4 + Testing Library Vue + Playwright `page.route()`，非 MSW）。
**状态：** 已完成（v0.15.1，2026-08-07）— 单测 1026/1026（61 files）+ E2E 13/13（chromium），type-check / build / lint 全绿
**单元测试（Vitest）：**
- [x] `src/lib/api/__tests__/api-keys.test.ts`：Mock `apiFetch`，验证 `listApiKeys`（GET）/ `createApiKey`（POST，含可选 `expiresAt` 与 AUTH_014 传播）/ `revokeApiKey`（DELETE，幂等 204）的请求参数（method / URL / body）与响应解析
- [x] `src/lib/schemas/__tests__/api-key.schema.test.ts`：Zod 运行时校验用例（合法数据通过、非法数据抛错、边界：`lastUsedAt=null` / `expiresAt=null`）
- [x] `src/composables/__tests__/useApiKeys.test.ts`：`useApiKeys` query（queryKey / 30s staleTime / listApiKeys 委托）+ `useCreateApiKey` mutation（payload / 成功 invalidate / 失败不 invalidate）+ `useRevokeApiKey`（既有）
- [x] `src/composables/__tests__/useCopyToClipboard.test.ts`：三层降级（navigator.clipboard → execCommand → 手动提示）
**组件测试（Testing Library）：** 实际路径为 `src/features/settings/` 下（计划中的 `src/features/api-keys/` 为过时路径）
- [x] `src/features/settings/views/__tests__/ApiKeysView.test.ts`：列表渲染、Skeleton、空状态、Error 态、状态标签颜色、响应式卡片视图（v0.15.0）
- [x] `CreateApiKeyDialog.test.ts`：表单校验（name 空 / scopes 未选 / expiresAt 过去时间）、提交 loading、`409 AUTH_014` 横幅、429 countdown toast
- [x] `RawKeyDialog.test.ts`（**（重点）重点**）：复制成功后按钮变为「已复制 ✓」；**未点击复制时「已复制，关闭」按钮禁用**；Esc **不关闭**弹窗；遮罩点击**不关闭**；`role="alertdialog"` + `aria-labelledby`/`aria-describedby` 显式断言
- [x] `RevokeApiKeyDialog.test.ts`：二次确认、吊销成功、幂等（连续两次点击仅触发一次 mutation，pending guard）
- [x] 真实表单集成守卫（`.form.test.ts` × 3）：CreateApiKeyDialog / SetPasswordDialog / EmailChangeDialog 走真实 vee-validate + ui/input 链路，防「defineField 绑定失效」类回归（v0.15.1 修复的两个生产 bug 同源）
**E2E 测试（Playwright）：**
- [x] `e2e/api-keys/list.spec.ts`：进入 `/settings/api-keys` → 展示空状态；mock 返回 3 条数据 → 渲染表格；仅 ACTIVE 行显示 Revoke 按钮
- [x] `e2e/api-keys/create.spec.ts`：完整创建链路（打开表单 → 填写 → 提交 → RawKeyDialog → 复制 → 关闭 → 列表出现新行）
- [x] `e2e/api-keys/revoke.spec.ts`：吊销 ACTIVE Key → 二次确认 → 状态变为 REVOKED → 按钮消失
- [x] `e2e/api-keys/errors.spec.ts`：`409 AUTH_014` 横幅（表单保留）、`429` toast（静态消息 + 带 `retryAfter` body 的 countdown toast）、`401 AUTH_010` toast（不登出）
- [x] `e2e/api-keys/rawkey-dialog.spec.ts`：Esc / 遮罩点击**不关闭**验证 + 复制门控关闭
**交付物清单：**
| 类型 | 文件 | 状态 |
|---|---|---|
| 单元测试 | `src/lib/api/__tests__/api-keys.test.ts`（含 createApiKey POST / expiresAt / AUTH_014） | ✅ 已完成 |
| 单元测试 | `src/lib/schemas/__tests__/api-key.schema.test.ts` • `useApiKeys.test.ts`（query + create mutation）• `useCopyToClipboard.test.ts`（三层降级） | ✅ 已完成 |
| 组件测试 | `src/features/settings/views/__tests__/ApiKeysView.test.ts`（原计划 `src/features/api-keys/__tests__/ApiKeysPage.test.ts` 为过时路径） | ✅ 已完成 |
| 组件测试 | `src/features/settings/components/__tests__/CreateApiKeyDialog.test.ts` • `RawKeyDialog.test.ts` （重点） • `RevokeApiKeyDialog.test.ts` • 真实表单集成守卫 `.form.test.ts` × 3 | ✅ 已完成 |
| 组件测试 | `src/features/settings/components/__tests__/RevokeApiKeyDialog.test.ts`（二次确认 / 成功 / 双击幂等） | ✅ 已完成 |
| E2E 测试 | `e2e/api-keys/list.spec.ts` • `create.spec.ts` • `revoke.spec.ts` • `errors.spec.ts` • `rawkey-dialog.spec.ts` （重点）（13 用例） | ✅ 已完成 |
**验收标准：**
1. 已完成 单元测试全绿（API + Schema + Composables）— 1026/1026（61 files）
2. 已完成 组件测试覆盖所有交互场景，尤其 RawKeyDialog 的「难关闭」+「复制降级」+ 真实表单集成守卫（防绑定类回归）
3. 已完成 E2E 覆盖完整创建 → 复制 → 吊销流程 + 所有异常路径（409 / 429 静态 + countdown / 401 AUTH_010 不登出）— 13/13（chromium）
4. 已完成 Lighthouse 可访问性得分 ≥ 90 分 — **实测 91/100**（2026-08-07，Lighthouse 13.4.1，chromium，审计 `/settings/api-keys` 已登录态）。修复：`--muted-foreground` 浅色模式 `#8a8f98` → `#62666d`（对齐 `DESIGN.md`，对比度 3.25:1 → 5.77:1，修复 23 处卡片视图低对比度）。已知边缘：shadcn 默认 destructive 色 #e7000b 在白底 4.48:1（差 0.02，全局 token 一致，未改）；vue-devtools 注入元素触发 aria-prohibited-attr（仅 dev server，生产不含）。lighthouse 已加为 devDependency（13.4.1），审计方式：Playwright 登录态 + puppeteer-core 连接 + `lighthouse(url, flags, config, page)` Node API
**完成记录（v0.15.1，2026-08-07）：**
- E2E 套件 7 文件（fixtures / helpers / 5 specs）+ playwright.config 修复（pnpm webServer、1920×1080 viewport）
- **修复 2 个生产 bug（同源）**：CreateApiKeyDialog + SetPasswordDialog/EmailChangeDialog 的 defineField + passive Input 绑定失效（输入永不同步到 vee-validate model）→ 迁移 FormField + componentField 模式（LoginForm 同款）
- 双轴审查修复：createApiKey POST 单测（+3）、errors.spec 死代码清理 + fallback 去重、useApiKeys composable 覆盖（+5）、RawKeyDialog aria-labelledby 显式断言、429 countdown E2E（+1）
- 偏差说明：组件测试实际位于 `src/features/settings/`（计划中 `src/features/api-keys/` 为过时路径）；API 函数名为 `listApiKeys`（计划中 `fetchApiKeys` 为过时名称）；测试框架为 @vue/test-utils（Testing Library Vue 未引入，项目既有惯例）

#### API Key 管理交付清单 ✅ 已完成
| 子任务 | 核心产出 | 状态 |
|---|---|---|
| G：列表页骨架 | 路由 `/settings/api-keys` • Schema + `listApiKeys` API（计划中的 `fetchApiKeys` 为过时名称）+ 表格视图 • 空状态 + 状态标签 + 相对时间 | ✅ 已完成（v0.11.0） |
| H：创建流程 + RawKey 弹窗 （重点） | Create Schema + `createApiKey` API + `CreateApiKeyDialog` • **`RawKeyDialog`（难关闭 + 三层复制降级 + a11y）** • 409/429 处理 | ✅ 已完成（v0.12.0） |
| I：吊销流程 | `revokeApiKey` API（**DELETE**）+ `RevokeApiKeyDialog` 二次确认 + 幂等处理 + BOLA 防护统一提示 | ✅ 已完成（v0.13.0） |
| J：边界打磨与集成 | 错误码映射（AUTH_010 / AUTH_014 / RATE_LIMIT_001）+ Skeleton 防闪烁 + Error 态 + Settings 侧边栏集成 + 可访问性 + 移动端卡片视图（v0.15.0） | ✅ 已完成（v0.14.0 + v0.15.0） |
| K：测试覆盖 | Unit + Component（重点 `RawKeyDialog`）+ Playwright E2E（`page.route()` mock，对齐 e2e/auth 模式）+ 真实表单集成守卫 | ✅ 已完成（v0.15.1） |
**全部子任务交付完毕（v0.15.2 止）**：组件实际位于 `src/features/settings/`（计划中的 `src/features/api-keys/` 为过时路径）；API 函数名为 `listApiKeys`。

#### 风险与开放问题
| 项 | 风险 | 缓解措施 |
|---|---|---|
| rawKey 泄露 | 用户截图 / 日志 / 剪贴板监控 | ✅ 已落实：警示文案 + 强约束「已复制，关闭」按钮（未复制时禁用，Esc / 遮罩点击均不关闭） |
| 复制失败 | 部分浏览器 / 环境 clipboard API 受限（HTTP / iframe / 老浏览器） | ✅ 已落实：三层降级 `navigator.clipboard.writeText` → `document.execCommand('copy')` → 提示手动全选复制（`useCopyToClipboard`，有单测） |
| 时区显示 | 后端 UTC，用户看本地时间 | ✅ 已落实（方案有偏差）：未引入 dayjs（R12 依赖红线），复用既有 `formatRelativeTime` / `formatDate`（含未来日期处理），相对时间 + 绝对时间展示 |
| 名称长度 | 用户输入 \> 100 字符 | ✅ 已落实：前端 `maxlength=100` • Zod `.max(100)` 校验；后端二次校验返回 400 |
| 时间旅行攻击 | 用户篡改本地时间通过前端 `expiresAt` 未来性校验 | ✅ 已落实：后端 `@Future` 强制二次校验；前端仅做 UX 层校验（`z.iso.datetime()` • 未来时刻 refine），不视为安全边界 |
| 移动端优先级 | 首期 \<768px 卡片布局 | ✅ 已落实（提前于 v2）：v0.15.0 交付移动端卡片视图（`md:hidden` 卡片 + 桌面表格双视图） |
| 国际化 | 文案 i18n | ✅ 已完成（2026-10-27 · v0.67.1）：列表/表格/卡片、创建与确认对话框、校验文案与 toast 全部走词条 |
#### 整体验收标准
- [x] 冒烟测试：创建 → 查看 → 吊销 → 20 个上限 → 429 限流 → BOLA 越权，**无控制台报错、无未处理 promise** — E2E errors/revoke/create specs 覆盖全部异常路径（409 横幅 / 429 toast / 401 AUTH_010 不登出）
- [x] Lighthouse 可访问性得分 ≥ 90 — 实测 91/100（v0.15.2，Lighthouse 13.4.1，见 K 节验收标准 4）
- [x] 与后端 dev 环境完成至少 1 次真实联调（swagger-ui `localhost:8080/ctt-server/swagger-ui）` — 2026-12-16 核实（历史待办已过时）：后续真实后端已验证创建/列表（2026-08-09 真实联调暴露 Jackson NON_NULL 空值省略导致 Zod 解析失败并修复，见 `memory-bank/archives/2026-08-16-activeContext-archive.md`）、删除约束与 BOLA（2026-08-17 双账号实测 ACTIVE 409 AUTH_023 / REVOKED、EXPIRED 204 / 重复删除 BOLA，见 `memory-bank/archives/2026-09-10-activeContext-archive.md`）、创建限流（2026-08-21 实测 #1–10 201 · #11 429 RATE_LIMIT_001）；无单独一次会话的完整冒烟记录不改变已完成真实联调的事实
- [x] README 补充 `/settings/api-keys` 路由说明 — 已并入 README「已完成 Implemented Features」API Key Management 行（含列表 / 创建 / 吊销 / 错误映射 / 响应式卡片视图描述）
- [x] 单元 + 组件 + E2E 测试全绿 — 1026/1026 单测 + 13/13 E2E（chromium）
**验收结论：已完成 基本达成（v0.15.2 止），1 项待办** — 4/5 达标；剩余「与后端真实联调」已于 2026-08-09/17/21 真实后端验证补齐（2026-12-16 记账）
#### 相关文档
- `dev-docs/apikey/frontend-integration.md` — 完整错误码映射、字段说明、请求/响应示例（**权威接口文档**）
- `docs/dev-handbook.md` — 项目开发手册（如何新增路由、API、组件测试）
- ctt-server v0.36.0 – v0.40.1 — 后端 API Key 模块交付记录

---
## 🏠 第八阶段：产品首页（落地页） ✅ 已完成（P1–P6 全交付 · 2026-10-17 记账收口）

### 定位与边界

现状：`/` 直接 `redirect: { name: LOGIN }`（`src/router/modules/auth.ts:9`）—— **未登录访客被推进登录页**，没有任何"这是什么"的门面。本阶段补上门面。

**为什么算架构级**：它改变**应用入口**，并触及路由结构 + 守卫 + 新增一个公开层（第三个 Layout）。

**本阶段明确不交付**：
- 任何认证流程改动（登录/注册/守卫对**受保护路由**的行为一字不动）
- 任何售卖与支付（免费模型：无档位、无价格、无购买控件）
- i18n（*当时*不交付：首页文案保持英文硬编码，与其余模块一致）—— **该边界已于 2026-10-27 被 S3 覆盖**：落地页全页（含示例数据说明、源码对话框、页脚）已随六批迁移走词条 ✓
- 后端改动（本阶段零接口依赖）

### 三项已定决策

| 决策 | 取值 | 理由 |
|---|---|---|
| **入口策略** | `/` **始终**呈现首页；**顶栏只有一个账户入口** —— 未登录为 `Sign in` → `/auth/login`，已登录变为 `Open dashboard` → `/dashboard` | 这页同时承担**产品门面 / 作品集 / 开源入口**三重身份，不该因为"自己登录着"就打不开。**为什么是登录页而不是注册页**：注册页没有 OAuth，而登录页同时提供 GitHub 登录与「Create account」——**一个入口覆盖新老两类访客**（详见 P1 完成记录的修正表） |
| **开源入口** | 导航（含右上角）**常驻仓库地址**，主 CTA 与它并列；页脚再给一次 + 最小部署命令 | 开源是**产品事实**而非营销话术 ✓ —— 开发者会先看仓库再看宣传页；把入口藏起来反而损失信任 |
| **免费与赞助** | 先讲清**开源免费与自行部署**；托管同步服务标注 **"Not offered today"**、整卡无控件；捐赠渠道常驻（带内支持行 + 页脚，同源 `SUPPORT_CHANNELS`） | **产品完全免费**（2026-10-08 所有者裁定）：无档位、无价格、无购买控件 —— 页面不许出现价格数字（单测钉死）；渠道只从单一来源取，各处不发明 |
| **视觉方向** | **继承产品自身语言**（以暗色为基调） | `DESIGN.md` 原文把 `#08090a` 定义为 *"the canvas for hero sections and marketing pages"* —— 营销画布是这套系统**本来就预留的**，不是折中 |
| **已决（2026-10-02 用户裁定）：默认跟随系统** ⇄ 此前这一格记的"默认深色"是**误当已决** ✗（同日撤销） | 默认 = `auto`（跟随系统）；深色 / 亮色均为可选（ctt 已有 auto/dark/light 三档，无需新建） | **（以下为依据注记 —— 曾被用作"默认深色"的理由，已被用户否决 ✗，保留仅作对照）**：**(a) ctt 自身** —— `DESIGN.md` 暗色提及 27 处、亮色仅一节；源码 **358 个 `dark:` 变体**，实态即 dark-first；**(b) 同类先例** —— Linear `服务端 HTML 直接输出 <html data-theme="dark">`、Supabase / Raycast 亦然（**开发工具类默认深色**）；**(c) 观感证据** —— 设计水准高的三站全是深色（亮度 9 / 18 / 8），而唯一的浅色同类 WakaTime 被判定设计最弱 ✗（同类性≠质量 ✗）。**采纳自托管研究的边界**：转化研究说浅色利于阅读 ✓ —— 故正文与 CTA 区必须保证**对比度**，而非推翻深色基调 ✓ |
### 视觉基准（全部取自 `DESIGN.md`，**新增令牌 = 0** 为硬指标）

| 用途 | 取值 |
|---|---|
| 画布（hero 与营销） | `#08090a` —— 设计系统明确指定给营销页 |
| 面板 / 抬升面 | `#0f1011` / `#191a1b` / `#28282c` |
| 唯一强调色 | `#5e6ad2`（CTA 底）/ `#7170ff`（链接、活态）/ `#828fff`（hover） |
| 文字阶梯 | `#f7f8f8` / `#d0d6e0` / `#8a8f98` / `#62666d` |
| 分隔 | `rgba(255,255,255,0.05–0.08)` 发丝线 |

**两条纪律**：① **靠明度分层，不靠颜色分层** —— 全系统只有一个彩色，首页引入第二种即品牌散架；② 任何新值都必须能从 `DESIGN.md` 推导 —— 需要新灰阶就**回去问系统**，不就地发明。

### 入口与路由（架构影响）

```mermaid
flowchart LR
 accTitle: 入口策略变更
 accDescr: 现状是根路径重定向到登录页；改后根路径始终呈现首页，已登录时替换 CTA。受保护路由的守卫行为不变。

 before["现状 / → redirect LOGIN"]
 after["改后 / → 首页（公开）"]
 cta{"已登录?"}
 act_a["CTA: 免费开始"]
 act_b["CTA: 打开控制台"]
 guard["guard: 未登录 → LOGIN?redirect="]

 before --> after
 after --> cta
 cta -->|否| act_a
 cta -->|是| act_b
 after -.->|"受保护路由不变"| guard

 classDef old fill:#ffe4e6,stroke:#e11d48,color:#881337
 classDef new fill:#dcfce7,stroke:#16a34a,color:#14532d
 classDef keep fill:#f1f5f9,stroke:#64748b,color:#334155
 class before old
 class after,act_a,act_b new
 class guard,cta keep
```

---
### P1：入口与路由骨架 ✅ 已完成

> **交付于 2026-09-19 · v0.47.0** —— develop `46601e7`（含记录）· master `2e22f5f`（4 个非 AI 提交逐个 cherry-pick）✓ 两分支 clean 且已推送。
> **验收 5/5 全达成** ✓ 证据见下方「完成记录」。

**目标：** `/` 从「重定向到登录」变为「公开首页」，且**受保护路由的守卫行为完全不变**。

- [x] 新增 `src/layouts/MarketingLayout.vue`：公开层外壳（顶栏 + 内容 + 页脚），**不引入** AppLayout 的侧边栏与用户菜单 ✓
- [x] 新增路由 `RouteNames.LANDING`，`/` 指向 `features/landing/views/LandingView.vue`（懒加载，与既有 feature 一致）✓
      实施注记：同时新增 `RouteNames.MARKETING_LAYOUT`（镜像既有的 `AUTH_LAYOUT` 模式：**布局级命名 + 视图级命名**）；路由落在 `src/router/modules/landing.ts`（与既有 feature 模块一致），因此 `router/index.ts` 的 `constantRoutes` 空置并**随之删除**（不留悬空结构）
- [x] 移除 `src/router/modules/auth.ts` 的 `redirect: { name: RouteNames.LOGIN }`；`/auth/*` 子路由不动 ✓
- [x] 守卫：`/` 加入**公开白名单**（`requiresAuth: false`），并确认 guest-guard **不**把已登录用户从 `/` 弹走 ✓
      实施注记：守卫只在 `requiresAuth` 为真时拦截 → **公开即不设该标志或显式 `false`**；而 **`guestOnly` 会把已登录用户弹去 dashboard** —— 故 `/` **绝不能**标它。此语义已写进 `landing.ts` 的 JSDoc 与 E2E 用例
- [x] **核实死代码**：`src/views/HomeView.vue`、`src/views/AboutView.vue` 是否被任何路由/组件引用；无用则**删除** ✓
      核实结果：`HomeView` **仅**被旧路由引用 ✓；`AboutView` **零引用** ✓ → 两者均已删除
- [x] 顶栏 CTA 随登录态切换文案与目标 ✓ —— **实际目标改为 `/auth/login` 而非 `/auth/register`**（见下方修正表）

**验收标准（全部达成 ✓）：**
1. ✓ 未登录访问 `/` 呈现首页；`/dashboard` 仍跳 `/auth/login?redirect=/dashboard` —— **既有 `protected-routes.spec.ts` 全绿**
2. ✓ 已登录访问 `/` 仍呈现首页（不被 guest-guard 弹出），CTA 指向 `/dashboard` —— **由新增用例钉住**（`toHaveCount(1)` 断言入口唯一）
3. ✓ `/` 的 chunk 独立 —— 构建产物 `feature-landing-*.js` **1.32 kB**，未并入 `vendor` / 主包

**实施中的两处修正（原计划写错，已按产品事实更正）**

| 原计划 | 实际交付 | 为什么 |
|---|---|---|
| 顶栏 CTA：未登录 → `/auth/register` | 未登录 → **`/auth/login`**，文案 **`Sign in`** | **注册页没有 GitHub OAuth**（已取证：`LoginView` + `LoginForm` 有 `getGitHubAuthorizeUrl('login')`，注册页零 OAuth 引用）→ 送去注册页会让**最主流的 GitHub 人群**撞上死路。登录页是枢纽：GitHub 登录与「Create account」都在那里，**一个入口覆盖两类人**。措辞取应用自身用词（`LoginForm.vue` 的按钮即 `Sign in`） |
| hero 主按钮：`Get started` → 注册页 | **`Install the plugin`** → JetBrains Marketplace | 首屏该卖的是**产品本体**（插件采集数据，Web 是配套面板），而不是账户表单。地址**已核实**：Marketplace API `searchPlugins?search=Code Time Tracker` → xmlId `com.ahogek.code-time-tracker` → `plugins.jetbrains.com/plugin/29379`（302 downloads） |

> **两条设计教训（已写进 `memory-bank/domains/ai-workflow/principles.md`）**：
> ① **照搬通用套路前先验前提** —— "hero → 注册页"这个常见做法的前提是**注册页含 OAuth**，ctt 不满足，照搬即失效；
> ② **用户给的局部事实不等于设计结论** —— "绝大多数叫 Sign in"说的是**顶栏**，把它推广到 hero 会让首屏最值钱的位置变成顶栏的复制品。

**完成记录**

- **交付物**：`src/router/modules/landing.ts` · `src/layouts/MarketingLayout.vue` · `src/features/landing/views/LandingView.vue` · `RouteNames` 增补 · `vite.config.ts` 分包分组 · 删除 `HomeView.vue` / `AboutView.vue` · `404View` 与 `OAuthErrorView` 的 `HOME` 引用改指 `LANDING`
- **改名波及单测**：6 个 view 测试的 `RouteNames` mock + `guard.test.ts` + `App.test.ts` 一并更新（不更新则编译不过）
- **实施中补做**：移除 `/auth` → LOGIN 的重定向（清单要求，**首轮遗漏**，复查时补上）
- **文档同步**：`README.md`（landing 功能行 + 布局清单 + 目录树）· `docs/architecture.md`（目录树 · 路由样例去掉已删的 redirect · 元字段表补 **`guestOnly`**（此前未记录却由 guard 实际使用）· 修正陈旧的 `stores/` 清单：`counter.ts` 已不存在，`theme.ts`/`publicConfig.ts` 反而漏记）
- **测试**：单测 **1437/1437** ✓ · E2E **24/24**（landing 4 + root 2 + auth 18，含 `protected-routes` 全部）✓ · `type-check` / `lint` / `build` 全绿 ✓
- **验证方式**：pre-commit 钩子跑过 `vp fmt` / `vp lint --fix`，故对**提交后**的状态重跑全部门禁（不拿格式化前的结论充当证据）
- **一处遗留（非本阶段范围）** ✗：**注册页没有 GitHub OAuth** —— 顶栏的 `Sign in` 入口已缓解；根治需先只读核对 `../ctt-server` 的 OAuth 建号语义（R3/R13），**归用户排期，AI 不得自行改动注册流程**

---
### P2：视觉基元与版面节奏 ✅ 已完成（收口 2026-09-24 · 交付 2026-09-20 → 2026-09-22）

> **版本 v0.47.5 → v0.51.0** ✓ · **验收 3/3 达成** ✓（其中一处附条件 ✗，见「开口项」）· 逐段记录见文末「完成记录（第一~五段）」✓。

**目标：** 把"继承产品语言"落成可复用的基元，使后续区块**不需要各自发明样式** ✓ —— `LandingSection.vue` 是这个契约的唯一执行者 ✓（P3 起所有区块传参使用 ✓）。

**交付清单（全部完成 ✓）**

| 交付 | 落点 | 证据 |
| --- | --- | --- |
| 区块容器与纵向节奏 | `features/landing/components/LandingSection.vue`（`as` / `spacing` / `width` 三个 prop ✓） | 4 例单测，**先证伪后信任** ✓（容器改 1100px → 红 ✓） |
| 标题层级 | `@theme` 的 `--text-display-xl/lg/display` · `--text-heading-1/2/3` —— 取值**逐字**取自 `DESIGN.md` §3 ✓ 不新造字号 ✓ | h1 实测 **64px / 510 / −1.408px / 行高 1** ✓ |
| 手写 `:hover` 守卫 | `src/` 全部**手写** `:hover`（16 条 / 4 文件）包入 `@media (hover: hover)` ✓；Tailwind 变体不动（v4 已编译进同一查询 ✓） | 真机 A/B：`hasTouch` 下悬停**不变色** ✓ ⟷ 桌面变色 ✓ |
| 主题首帧 | `public/theme.js`（**经典脚本 + 外链** ✓ —— `index.html` 的 CSP 是 `script-src 'self'`，内联会被拦 ✗） | 隔离测试（拦掉 bundle）✓；键是 **`vueuse-color-scheme`** 而非 `theme-appearance` ✓ |
| 粘性导航契约 | `--marketing-header-height: 3.5rem`（定义在 `MarketingLayout.vue` 壳元素 ✓ 消费于 `h-[var(…)]` ✓ —— **单一来源** ✓） | 320 / 390 / 1440 零横向溢出 ✓ |
| 表面与分隔 | 既有令牌 ✓ + 按 `DESIGN.md` §4 注册 `--surface`（暗 `rgba(255,255,255,0.02)` / 亮 `rgba(0,0,0,0.02)` ✓）—— **P3 消费** ✓（此刻不造空壳 ✗） | 确认到一处分歧并已按规范注册 ✓ |
| 主/次按钮 | 复用 `components/ui/button` ✓ **未新建任何样式** ✓ | `ghost` 变体两个面落回令牌 ✓（悬停实测 rgb(113,112,255) / rgb(130,143,255) ✓） |
| `motion-reduce` 全量覆盖 | `src/assets/main.css` 的全局规则（`animation-duration` / `transition-duration` → `0.01ms !important` ✓ + `iteration-count: 1` + `scroll-behavior: auto` ✓） | A/B：正常态 `0.15s` → reduce 态 `1e-05s` ✓ |
| `transition-all` 清零 | 43 处按真实目标改窄（19 输入框 → `transition-[color,box-shadow]` · 11 卡片 → `transition-[box-shadow,transform]` · 5 按钮 → `transition-colors` …） | 像素判据：文字带拉普拉斯方差 **696.5 → 758.6** ✓（修前 454.2 ✗ = 用户报的"悬停字发虚" ✓） |
| 令牌审计 | 首页面三文件（`MarketingLayout` · `LandingView` · `LandingSection`）**零自造颜色 / 零自造阴影 / 零内联 style / 零硬编码色值** ✓ | 例外仅 4 项且各有出处 ✓：`max-w-[1200px]`（§5）· `max-w-[730px]` · `leading-[1.08]` · `tracking-[-0.022em]`（后三项均为实测可推导规则 ✓） |
| 动效（**按需做** ✓） | hero 入场 + 离场交棒（`DESIGN.md` §10 七字段 ✓） | LCP 252/256/252 ⟷ reduce 256/260/256 ✓（入场不拖首绘 ✓） |
| **面板动效**（P2 最后一项 ✓） | AuthLayout 三块展示面板：**指针驱动** ✓ · 一个 **rAF 运动学时钟** ✓ · **场景级底光** ✓ · **SVG 聚光** ✓ | 静止 = 恒等矩阵 ✓ · 悬停 `matrix3d(0.998…)` + 浮起 5px ✓ · 移开回恒等 ✓ |

**验收标准（3/3 ✓ 实测 2026-09-24 · 1440×900 · 暗 / 亮 / reduce）**

1. ✓ **未新增无出处的令牌** —— 新增两处（§3 标题阶梯 ✓ §4 `--surface` ✓）**均有出处** ✓；其余例外 4 项列在上表「令牌审计」✓；`--marketing-header-height` 实测 header **57px** = `border-box` 的 56 + 1px 底边 ✓（**非漂移** ✓）。
2. ✓ **亮/暗双模成立** —— h1 两主题**逐值相同**（64px / 510 / −1.408px / 行高 64px ✓）；`--background` `#08090a` ↔ `#f7f8f8` ✓，`--card`/`--surface`/`--border` 同步反转 ✓；15 处文本审计 **14 处 ≥ 4.5** ✓，1 处（hero 眉题）**已由用户目视裁定：可接受 ✓ 不改动**（2026-09-24 ✓）；原始读数留在第五段 ✓。
3. ✓ **reduce 下无位移/缩放** —— `getAnimations()` **0** ✓ ⟷ 对照组 **5** ✓；reduce 下全部 `transition-duration` = 全局规则的 `0.01ms` ✓。
   - **显式局限 ✗**：**滚动动效现在不可测** —— 落地页 `scrollHeight == viewport` ⇒ 没有可滚内容 ✓（与「章节式滚动待内容就位后再评估 ✓」一致 ✓）。**不得**把 `movedOnScroll = 0` 当证据 ✗ —— 对照组同为 0 ✓ ⇒ 该探针**无自证能力** ✗。

**开口项（2026-09-24 复核：仅剩 1 项未决 ✗）**

- **按钮 `ghost` 变体残留两串 `text-shadow` 字面值** ✗（发光）：落回令牌需**一对新令牌** ✗ ⇒ 只报告、未改 ✓ —— **这是 P2 现在唯一未决项** ✓（要不要为发光加一对令牌 ⇒ R7 你的决定 ✓）。
- **目视验收五项 → 用户确认"没啥问题" ✓**（2026-09-24）⇒ 一律维持现状 ✓（结论档在 `.omp/qa/visual-qa.md` ✓）。
- 探针三坑（已入领域 ✓ 供后续复用 ✓）：`browser.open({ viewport })` **不生效** ✗ ⇒ 用 `page.setViewport()` ✓；Tailwind v4 的 `color` 是 **`oklab(…)`** ✗ ⇒ 对比度必须过 canvas 归一化 ✓（否则读出 **1.05 假象** ✗）；reduce 把 `transition-duration` 变成 `0.01ms` ✗ ⇒ 不能拿「≠ `0s`」当非零判据 ✓。

**明确不在 P2 范围 ✓（延续既有决定 ✓）**：移动端 Sheet 菜单（P3/P4 有锚点再建 ✓）· 卡片表面令牌的消费（P3 ✓）· 章节式滚动动效（内容就位后 ✓）。

**依据（已入领域 ✓ 本节不再留第二份 ✗）** —— 研究快照与实测基线全在 [`domains/landing-page/`](../memory-bank/domains/landing-page/)：`principles.md`（证据分级与什么可凭质感决定）· `practices.md`（实测基线 · 组件原型 · 陷阱）· `references.md`（哪家站教了什么 + 源码路径）· `scenarios.md`（LS1–LS6 操作规程）✓，并由 [`index.yaml`](../memory-bank/index.yaml) 索引 ✓。
> **历史说明**：本节原有的 8 块研究清单（令牌体系 / 组件内部实现 / 主题落地实现 / 移动端范围 / 组件交互规格 / ctt 现状回源 / UI 逻辑指纹 / 视觉基线）已在完成时**删除** ✗ —— 耐久结论逐条迁入上列领域文件 ✓（含 2026-09-24 补迁的 5 项 ✗→✓），仅留结论与出处 ✓。删除理由：同一事实两处保留会互相打脸 ✗（实例：旧块内"滚动动效默认不做" ✗ 与用户 2026-09-21 的修正「按需做」✓ 曾并存 ✓）。


**完成记录（第一段，2026-09-20）：**

- **交付**：`src/features/landing/components/LandingSection.vue` —— 营销区块的**唯一外壳**（后续区块传参，不再各自发明内边距 ✗）。
  接口 `as`（语义标签）· `spacing`（`none|sm|md|lg`）· `width`（`container|prose|full`）；取值全部可回源 `DESIGN.md`：容器 **1200px §5** · 8px 栅格横距 **24→32px §5** · 区块节奏 **80→48px §8** · 阅读列 **~730px**（`landing-page/practices.md` 实测基线）。
- **测试**：`__tests__/LandingSection.test.ts` 4 例；**先证伪后信任** ✓（把容器宽度改成 `1100px` → 红；还原 → 绿）；`vue-tsc` 零错误。
- **画面未变** ✗：`LandingSection` 目前**零引用** ✓（只落基元，尚无区块使用）—— 这也是"验收标准 1（未新增令牌）"此刻即可成立的原因。
- **同轮更正两条已被证伪的前提**（见上）：触摸目标 44×44 ✓ 与 hover 媒体查询规则 ✓ **均已在 `DESIGN.md` §8**，不再是"待你确认后写入" ✗。
- **版本**：`0.47.5`（PATCH：内部基元，无用户可见行为变化）。
- **当时的剩余项**（**后均已交付 ✓**，见上「交付清单」）：标题层级基元 → 手写 `:hover` 审计 → `motion-reduce:` 变体统一 → 主题首帧 → 移动端/粘性导航基元 → 令牌审计。

**完成记录（第二段 · 手写 hover 守卫，2026-09-20）：**

- **交付**：`src/` 全部**手写** `:hover` 规则包入 `@media (hover: hover)` —— 共 **16 条 / 4 文件**（`ThemeToggle.vue` 2 · `AuthLayout.css` 11 · `ScrollFadeList.vue` 2 · `TermsDialog.vue` 1）。
  Tailwind 变体**不动** ✓：v4 把它们编译进同一媒体查询（在浏览器里数到产物中的该查询块 ✓）。
- **真机对照（决定性证据 ✓✓）**：受管 Chrome，同一页面同一元素：
  桌面（`hover: hover` ✓）hover 后 `rgba(0,0,0,0.02) → 0.04` **变色** ✓（**桌面零回归** ✓）；
  触摸（`hover: none` ✓，`page.emulate({ isMobile, hasTouch })`）hover 后 **保持 0.02 不变** ✓✓ —— 守卫确实生效 ✓。
- **测量陷阱（本段踩到并记录 ✗✓）**：`page.emulateMediaFeatures([{name:'hover'}])` **不受支持** ✗（报 `Unsupported media feature: hover`），而**我最初的 `.catch(() => null)` 把它吞掉了** ✗ → 那轮"触摸场景"实际一直跑在桌面条件下 ✓，结论完全反了 ✗。**改用 `page.emulate({ hasTouch: true, isMobile: true })`** ✓ 才真正翻转 `hover: hover → none` ✓✓。教训与 `content-visibility` 一节归入领域文件 ✓。
- **验证**：相关单测 35/35 ✓ · `vue-tsc` 零错误 ✓ · 版本 `0.47.6`（PATCH）。
- **当时的剩余项**（**后均已交付 ✓**）：`motion-reduce:` 变体统一 → 主题首帧 → 移动端/粘性导航基元 → 令牌审计。

**完成记录（第三段 · AuthLayout 三块 3D 面板的静止契约，2026-09-20 — 尝试后否决、已回退 ✗，方案暂停）：**

- **诉求（用户原话）**：进场动画停下后**静止要方方正正**，鼠标移上去才**浮起/按压**（pen 的手感）；"你上次丑是停下来后不是铺平的方方正正，而是斜七竖八乱七八糟"。
- **两次尝试均被否决并回退** ✗：① 把两块面板的阴影重写为分层黑 + 弱光 —— 判"丑、比原来还差"；② 三块面板 `baseRotate*` 归零 + `forwards → backwards` —— 真机现象"**进场停下后突然卡片变大一圈变模糊**，其余啥也没有"。
- **根因（已定论 ✓）**：入场关键帧的 `to` 是 `translateZ(0) rotateX(0) rotateY(0) rotateZ(0) scale(1)` = **平且同深度**，而 `animation-fill-mode: forwards` 让它**永久占据 `transform`** ⇒ 组件里的 `translateZ`（**40 / 0 / −60**）与 `baseRotate*`（15/-20/-3 · 10/-15/2 · 18/-25/-4）**从未生效** —— 这恰恰是"原本就是正"的机制 ✓。改成 `backwards` 会**解锁内联 transform** ⇒ 顶面板在场景 `perspective: 1000px` 下按 `+40px` 朝观察者**放大 + 透视发虚** ✓（另两张 Z=0/−60，故肉眼只在最上面那张看到）。
- **暂停的方案（未实施 ✓，用户指示"这个动画多次下来都没好结果，先不动了"）**：`baseRotate*` 与 `translateZ` **同时归零**（静止 = 恒等矩阵 = 与原像素同一）**且** `forwards → backwards`（悬停才能接管）。**验收判据**：静止时 `getBoundingClientRect()` 尺寸 == 布局尺寸，且 `getComputedStyle(el).transform` 为恒等矩阵 —— 出现放大/模糊即红。
- **代码状态**：`src/` **零改动** ✓ —— 与 `cba90a9` 逐字节一致（sha256 已比对 ✓）；本轮只更新 `memory-bank/` 与本文件。
- **✅ 2026-09-21 已复起并解决** ✓：实施方案即下面那条（组件侧归零 + fill `backwards` ✓），但**真因比本记录深一层** ✗ —— `useCardTilt` 的 `currentRotate*` 是普通 `let`、`transform` 是无依赖的 `computed`、且 `rafId` 从不复位 ⇒ 静态基角与悬停**都从未生效** ✓。三处同修后真机实测：静止 = 恒等矩阵（rect == 布局尺寸 ✓）· 悬停 → `matrix3d(0.998…)` 且浮起 5px ✓ · 移开回恒等 ✓ · reduce 下静止 ✓；回归测试先红后绿 ✓（2 条 ✓）。
- **教训已归领域文件** ✓（本文件不重复）：`domains/landing-page/practices.md`（静止契约与验收判据 · 探针陷阱：`browser.open({viewport})` 不生效、`mouse.move` 到正中即倾斜零点）· `domains/ai-workflow/practices.md`（SFC style 子请求才是 CSS 语法判定 · 验证浏览器不得抢用户焦点）。

**完成记录（第四段 · 主题首帧 · 导航契约 · 令牌审计，2026-09-20）：**

- **主题首帧 ✅**：`public/theme.js`（同源经典脚本，置于 `<head>`、在应用模块之前）。**关键约束**：`index.html` 的 CSP 是 `script-src 'self'` ✗ → 内联脚本会被拦，必须外链 ✓。**存储契约实测**：视觉状态在 `vueuse-color-scheme`（VueUse `useDark` 默认键）**而不是** `theme-appearance`（那只是用户模式偏好）✗；值为裸字符串 `dark|light|auto`，缺失按 `auto` 处理；并同步 `style.colorScheme` ✓。**证据**：隔离测试（拦掉 bundle，页面只剩该脚本）—— 存储 dark → 首帧 `class="dark"` + `colorScheme=dark` ✓；light → 不 dark ✓；无存储时按系统深/浅各自正确 ✓；`dist/index.html` 中该 tag 确实在应用模块**之前** ✓；单测 **1443/1443** ✓ · E2E **103/103** ✓ · 版本 `0.47.7` ✓。
- **导航契约 ✅**：`--marketing-header-height: 3.5rem` 定义在 `MarketingLayout.vue` 壳元素上，顶栏高度由 `h-[var(...)]` 消费 —— **单一来源** ✓。实测：变量解析 **56px** == header 实测 **56px** ✓；320/390/1440 三档**零横向溢出** ✓、最窄档 CTA 仍在视口内 ✓。移动端 Sheet 菜单**刻意不建** ✗（当前顶栏无区块链接，建了就是空壳；P3/P4 有锚点时再建）。受影响的 `e2e/landing` 3/3 ✓。
- **令牌审计 ✅**：见上（4 项例外，全部有出处）。
  - **提交** ✓：该批（`MarketingLayout.vue` / `index.html` / `public/theme.js` / 版本号 0.47.7）已于**当日 2026-09-20** 随 `ebb9b2a` 进入 develop ✓，随后续版本进 master ✓（当时记录的"未提交 ✗"是彼时状态 ✓ 已闭环 ✓）。


**完成记录（第五段 · 面板动效复起交付与 P2 收口；交付 2026-09-21/22 · 收口 2026-09-24）：**

- **面板动效 ✅ —— P2 最后一项，第三段的暂停已于 2026-09-21 解除 ✓**：交付路线是**指针驱动**而非"入场姿态"——
 ① `c14b9e9`：展示面板手势由 hit-testing 改为**指针源**驱动 ✓；② `3667fae`：三张卡共用**一个 rAF 运动学时钟**（积分器 + `MAX_ROTATION_STEP = 0.65°/帧` ✓）并做**各向同性归一化** `R_ref = hypot(W,H)/2.4` ✓（此前竖直灵敏度是水平的 **2.64×** ✗）；③ 底光由"卡自带 `::after`"改为**场景级单层** `.auth-underglow`（z=0 ✓ 显式类名取代 `nth-child` 位置规则 ✓）；④ 聚光描边由 CSS `mask` 换为 **SVG `<rect>` + `userSpaceOnUse`** ✓。
 **真机**：静止 = 恒等矩阵（rect == 布局尺寸 ✓）· 悬停 `matrix3d(0.998…)` + 浮起 5px ✓ · 移开回恒等 ✓ · reduce 静止 ✓。
- **版本**：v0.48.1 → **v0.51.0** ✓。提交 `c14b9e9`（代码）· `e225abc`（版本）· `90ed64d`（文档）· `e908693`（记忆）✓；master **逐个 cherry-pick** 8 个非 AI 提交 ✓ ⇒ 内容面差异 **0 文件** ✓（AI 文件 0 ✓）。
- **P2 验收、显式局限、探针三坑、开口项与范围边界** → 全部上移到本节顶部（「验收标准」/「开口项」/「明确不在 P2 范围」✓），**此处不再留第二份** ✗。

---
### P3：Hero 与「真实产品」价值演示 ✅ 已完成（v0.51.50 – v0.53.10；观感与文案经用户逐项裁定，2026-10-02 收口 ✓）

> **状态：A 段（hero）✓ v0.51.50 · B 段（价值演示区）✓ v0.52.0 · 分幕舞台 ✓ v0.53.0/0.53.1 · 观感与文案 ✓（v0.53.5–0.53.10）· 源码入口收口 ✓（v0.53.11–0.53.17：顶栏加 GitHub 图标 ✓、两端统一为**弹窗** ✓；五版滚动动效全被否 ✗）—— 本阶段闭环 ✓；P4 已收口（v0.54.0）✓；P5 ✅（免费与赞助 v0.55.11–13）；P6 余真机截图基线 ✓。**
> **观感与文案全部闭环 ✓（2026-10-02）**：滚动行程与停稳段 ✓ · 窄屏按时长淡化 ✓ · 字阶「主次够」✓ · 留白「通过、没啥太大问题」✓ · 定位文案「不点名替代谁、保持平实」✓ · 右缘贴边「自然 OK」✓ —— 均已冻结（R30 ✓）。**下一步 = P6 收口**（真机整页截图基线），待你点开 ✓。
> 验收 3/3 已具备证据 ✓（见下方「完成记录（第一段）」）· 目视验收与冻结项见 [`../.omp/qa/visual-qa.md`](../.omp/qa/visual-qa.md) ✓。

**目标：** 首屏 3 秒内说清"这是什么、我能用"，并且**用产品自己作证**而非抽象插画。

> **前置**：手机上大标题的大小 **已定 —— 维持现状 64px** ✓（2026-09-24 用户目视确认"没啥问题" ✓ ⇒ hero 阶段**不再纠缠此项** ✓，跟着现状做即可 ✓）。

- [x] **评估定位手法** —— ✅ **已裁（2026-10-02 · 用户）：不点名替代谁，保持平实陈述** ✓：Plausible 的 H1 是「Easy to use and privacy-friendly **Google Analytics alternative**」—— 直接**点名它替代谁**；这属产品/市场决策，本 AI 不擅自定 ✗ ⇒ 用户裁定**不采用对比式定位** ✓。
- [x] Hero：一句话定位（平实陈述，**不用营销腔**）+ 副文案 + 主 CTA + 次 CTA + 视觉主体 ✓
      交付形态：**满屏居中**（`min-height: calc(100svh - var(--marketing-header-height))` + `items-center`，消除高视口下的空场 ✓）· 左列文案 + 右列产品窗**重叠 + 透视**（用户要求"不用这么板正…做重叠效果，类似透视感，大小不一" ✓）
  - **主 CTA 已定（P1 交付时拍板）** ✓：**`Install the plugin`** → JetBrains Marketplace `plugin/29379`（地址已核实）。原计划写的「免费开始 → 注册页」**已废弃** ✗ —— 首屏该卖产品本体，且注册页没有 OAuth
  - **次 CTA** ✓：`View source` → 打开**源码弹窗**（三仓库 + 各自角色 ✓；裸 `href="#source"` 留作无 JS 兜底 ✓）（开源是产品事实，入口为一等公民）
  - **账户入口不放 hero** ✗：归顶栏（`Sign in`）—— 营销首屏卖产品、工具导航管账户，职责分离
  - 账号入口是否再入 hero：**当前判断为否** —— 顶栏已常驻，重复即浪费首屏最值钱的位置（此判断在 P3 实施时可复核）
- [x] **视觉主体用真实组件渲染**（热力图 / 7 维度榜单 / 奖杯柜），喂**代表性样例数据**，而不是截图或插画 ✓
      **实际选型**：`SummaryStatGrid`（取 3 项）+ `RankedDistributionList`（7 项语言榜，走真实行模型 `useRankedDistribution`），包在**产品窗口框**里 ✓。
      **热力图有意排除 ✗**（与验收 2 冲突）：`HeatmapChart` 是 ECharts **canvas** 且内部自带查询 —— LCP 不能是图片，canvas 同理 ⇒ 换用上面两个 DOM/SVG 组件 ✓。
  - 参照证据（2026-09-18 实测 Plausible 首页 —— 与 ctt 同构：开源 + 自托管免费 + 云版付费）：首页视觉 **58 个 inline SVG / 10 个 img / 0 个 canvas**，**hero 内确有 >400×200 的大视觉**。即：同类产品的产品展示走的是**矢量/组件**而非位图 ✓
- [x] 价值演示区：2–3 个"你的一天会变成这样"的片段，每个一句话说明 + 一个真实组件 ✓
      交付形态：`LandingProofSection.vue` 紧跟 hero ✓ —— 片段 ① **完整 6 卡汇总**（hero 只显示 3 张 ⇒ 此处是新信息 ✓）· 片段 ② **奖杯柜 3 条阶梯**（含一条**重置型** ✓ —— 只有它带"已达成多少周期"的历史行 ✓，这是读者理解"进度会归零"必须看到的那部分 ✓）
  - **收紧到首屏之后立刻**：研究结论是 *"Stack Proof Early — do not wait until the bottom; add proof right under the main header"*。ctt 没有客户 logo 可用 ✗，**可用的证明就是产品本身**（真实组件渲染）+ 仓库 —— 因此这一段必须紧跟 hero，**不能被能力清单挤到后面** ✓
- [x] **每个视觉都配一行说明/收益点** —— 不让截图自己说话（外部研究的一致结论：开发者工具页最常见失手就是丢一张图不作解释）✓ **已交付**：两段各一行说明 + 各自 `Example data` 徽标，E2E 逐段断言（2 条 caption 非空 ✓、2 个徽标 ✓）
- [x] 样例数据集中定义（单一来源），且**明确标注为示例**，不冒充真实用户数据 ✓
      单一来源 = `src/features/landing/demo-data.ts` ✓（`EXAMPLE_LANGUAGES` / `EXAMPLE_SUMMARY_SECONDS` / `EXAMPLE_DATA_BADGE` / `EXAMPLE_DATA_NOTE`）；**`total` 由语言行推导**而非手写 ✗（首版两处手写数字自相矛盾 90h vs 3148h，目视复核抓出后改为推导 ✓）；窗口 chrome 条上常驻 `Example data` 标识 ✓

**验收标准：**
1. 首屏无需滚动即可看到：产品是什么 + 一个真实 UI 证据 + 主 CTA
2. 首屏 LCP 元素为文本或内联 SVG，**不为图片**（无外部图片依赖）
3. 组件在移动端不溢出；表格/榜单在窄屏改为堆叠而非横向滚动


**完成记录（第一段 · A：hero 交付；2026-09-29 · v0.51.50）**

- **交付物**（7 个文件 ✓）：
  - 新 `src/features/landing/demo-data.ts`（样例数据单一来源 ✓）
  - 新 `src/features/landing/components/LandingHeroPreview.vue`（产品窗口框：chrome 三点 + 标签 + `Example data` 标识 + 圆角边框 + `data-surface="card"` ✓）
  - **抽取**（非复制 ✗）`src/features/dashboard/components/summary-stat-fields.ts`（`SummaryStatItem` / `SUMMARY_STAT_FIELDS` / `SUMMARY_ACCENT_ICONS`）与 `SummaryStatGrid.vue`（纯 props 展示层 ✓，保留原容器查询阈值与四个 testid ✓）；`SummaryCards.vue` 改为只留查询 + 映射，渲染委托展示层 ⇒ **dashboard 与营销页共用同一份实现** ✓
  - 改 `src/features/landing/views/LandingView.vue`（hero 版面）+ `src/assets/main.css`（hero 三个独立模块：`.hero-viewport` · `.hero-frame-3d` · `.hero-bloom` ✓）
- **关键取舍**：
  - **热力图不进 hero** ✗ —— canvas + 自带查询，与验收 2（LCP 非图片）直接冲突 ✓
  - **`<script setup>` 不能有 `export`** ✗ ⇒ 类型与字段表必须放独立 TS 模块，否则 SFC 编译报 `ScriptCompileContext.error` ✓
  - **复杂 CSS 走 `main.css` 而非 Tailwind 任意值**：实测被静默丢弃的有 `min-h-[calc(100svh-var(--marketing-header-height))]` ✗ 与**逗号型任意值** `minmax(0,1fr)` ✗；而 `lg:-ml-[12%]` / `lg:scale-[1.04]` **能**编译 ✓ —— 判定必须用**运行时 `getComputedStyle`**，`grep dist` 会被转义骗过 ✗
  - **已知代价**（有意接受 ✓）：带 `transform` 的元素**或祖先**会让 `mask-composite` 描边环完全不画 ⇒ 倾斜层成为祖先 ⇒ 暗色下产品窗失去"圈边"，仅靠扁平边框兜底 ✓
- **验收证据**：1440×1080 hero 高度 = 视口 − `--marketing-header-height`（56px）✓、`emptyBelowHero = -1`（"空?感"消除 ✓）· 产品窗 645×437（>400×200 参照 ✓）· `images = 0 && canvas = 0` ✓ · 1512/1440/1280 重叠 68px 且不压字形 ✓ · 375×812 `overflow = 0` ✓ · 单测 **1453/1453** ✓ · landing E2E **9 用例** ✓（首屏三要素 / 375 无溢出 / 示例标注）· `build` / `lint` 全绿 ✓
- **冻结（R30）**：暗色两片的品牌色投影经用户刷新目视确认"**现在没问题的**" ✓（配方 `0 16px 60px 0 oklch(from var(--primary) 0.62 calc(c * 1.6) h / 0.08)`）⇒ 结论档在 `memory-bank/domains/landing-page/hero-composition.md` ✓，**不得**再当"发现"重报 ✗
- **B 段（价值演示区）未开工** ✗：完整 6 卡汇总 + 奖杯柜片段（每个配一行说明 ✓）仍待做；奖杯形状需先读 `Trophy` / `TrophyTier` / `TrophyArt`（不猜 ✗）


**完成记录（第二段 · B：价值演示区交付；2026-09-30 · v0.52.0）**

- **交付物**（5 个文件 ✓）：新 `src/features/landing/components/LandingProofSection.vue` ✓（两个片段，均走 `LandingSection` 的外壳 ✓ 视觉量一律取自 P2 的 `@theme` 阶梯 ✓）· `demo-data.ts` 补 `EXAMPLE_TROPHIES` ✓ · `LandingView.vue` 在 hero 之后挂载 ✓ · `e2e/landing/page.spec.ts` +2 用例 ✓ · 新 `LandingProofSection.test.ts`（3 用例 ✓）
- **示例数据仍然只有一个来源，且经真实模型推导** ✓：奖杯由 `buildTrophies()` 从示例徽章行生成 —— 分组 / 阶梯顺序 / `earned` / `currentTier` / `nextTier` / 完成度全部由真实代码算出 ✓（与榜单走 `useRankedDistribution`、会话走 `groupSessions` 同一纪律 ✓）；**周阶梯的进度直接取 `EXAMPLE_SUMMARY_SECONDS.thisWeek`** ✓ ⇒ 两条相邻表面的数字不可能互相矛盾 ✓
- **每段都带说明与示例标注** ✓（P3 把它列为交付物而非装饰 ✓）：两段各自一行说明 ✓ + 各自一个 `Example data` 徽标 ✓，E2E 逐段断言（2 条 caption 非空 ✓、2 个徽标 ✓）
- **验收证据**：1440×900 与 375×812 均 `overflow = 0` ✓；演示区内 **0 img / 0 canvas**（整页同为 0 ✓ ⇒ 验收②的"非图片"前提在整个落地页成立 ✓）；6 个 `summary-value` ✓、3 张 `trophy-card` ✓；375 下奖杯卡三张同 x ✓（**堆叠而非横向滚动** ✓ 满足验收③）；暗色几何与亮色逐值相同 ✓；单测 **1456/1456** ✓ · landing E2E **7/7** ✓ · `build` 全绿 ✓
- **已知代价**：`feature-landing` chunk 由 1.32 kB 增至 ~20 kB（gzip ~7 kB ✓）—— 因为证明区纳入了 `SummaryStatGrid` / `TrophyCard` / `trophy-model` ✓；它们与 dashboard 共享同一实现（不复制 ✗）⇒ 分包把共享模块留在各自 chunk，属**有意**取舍 ✓

**完成记录（第三段 · B 段重做：分幕舞台；2026-09-30 · v0.53.0）**

用户三轮回退后的定稿形态（原话："你根本没实现 ahogek-blog 里主页的滚动机制 … 以 hero 页为中心，滚动时下面的内容会上来也来到中心成为新的 hero 页内容" ✓）：

- **机制**：blog 的映射式照搬 —— 层 `translateY` 以**视口单位**从 `120` 到 `50`（= 停靠在视口中心 ✓，`-50%` 抵消自身高度 ✓）。实现为 pinned 舞台：`.stage`（轨道 300svh）+ `.stage-pin`（sticky 满屏裁切）+ 各幕自己的 `scroll(root block)` 区间（**零 JS 监听** ✓ 与 blog 的 JS+React 状态不同 ✓）。
- **手交次序（第一版算法错、已按实测重算）**：hero `0→90svh` 淡出、下一幕 `80→180svh` 渐入上移 ⇒ 两层同时可见度乘积在 8 个采样点均为 **0.000** ✓（此前 beat 从 60svh 就开始升、hero 到 100svh 才淡完 ⇒ 叠加态 ✗）。
- **顺带修出的真错** ✗：最后一幕复用了"离开"关键帧 ⇒ 滚到底内容会**再淡出**（实测 1.2 屏 1.00 → 2.0 屏 0.00 ✗）⇒ 新增 `beat-hold`（v0.54.1 起更名 `beat-arc` 并补尾段退场 ✓），到底仍 1.00 / 居中 offset 0 ✓。
- **内容合并**：网格与阶梯同幕（用户："这两个不是一个级别的吗 / 同一个东西不该拆开" ✓）⇒ 两个 **同级 h2**（此前被我降成 h3，还撞上阶梯里 h2=400 / h3=590 的字重冲突 ✗）。
- **网格**：53 列 × 7 行 = 364 格、格子 15px、铺满 951px ✓；色阶用 dashboard 自己的六档；Mon/Wed/Fri 行标与格子**同源高度**（曾写死 11px 导致差一格 ✗）。
- **示例数据三轮返工**（用户：太假 ✗）：周日不再整行空白（空日 52/52 → 12/52 ✓）· **任何一列不得全空**（休假 12 天纯零改为 14 天带两次短会话 ✓）· 日变化乘子 0.75–1.25 → 0.1–2.45（跨过离散档位 ⇒ 每行 4–7 档 ✓）。
- **验证**：单测 **1461/1461** ✓（含"任何一列不得全空"，已先证伪：单日期版摘掉规则仍绿 ⇒ 改扫 12 个起始日后摘掉即红 ✓）· landing E2E **7/7** ✓（新增"节拍顶边 == 视口中心 ±4px"）· build 全绿 ✓ · reduce / 无 scroll-timeline 时退回普通流 ✓。
- **顺带修复**：`src/test/setup.ts` 的 `ResizeObserver` 模拟是不可构造的箭头函数 ⇒ 任何 `new ResizeObserver` 的组件在测试里直接崩 ✓（改为 class ✓）。
- **仍未解决（用户已知）**：观感"整体上还是缺少高级感" ✓ —— 用户明确"先这样，先提交一版" ✓，作为后续单独一轮处理 ✓。

**完成记录（第四段 · P0 首屏可见性；2026-10-01 · 未提交）**

评审给定的优先级与边界（原话要点）：**先修首屏信息不可见（P0）→ 再验证画布与产物的明度分离（P1）→ 最后才动字阶与节奏（P3）**；
「构图完全不动」与「把 h1 放回首屏」不能同时成立 ⇒ **可见性修复必须有按视口限定的独立例外** ✓。

- **手机（<1024px）退出舞台**：舞台与两条动画限定 ≥1024px ⇒ 退回文档流。实测 375×812：h1 `113→369`（完整可见）· CTA `553–593` · 产品窗自 `693` 起露出 · `overflow = 0` ✓。
- **矮桌面（`max-height: 840px`）**：hero 幕加 `margin-block-start: 1.25rem`（非 transform ⇒ 不与动画竞争）。实测 1440×800 净空 **11.6px** ✓；**900/1080 与改动前快照逐值一致** ✓。
- **顺带真错** ✗：舞台关闭时 `.stage-pin` 的 `flex items-center` 会让两条节拍**并排**（375 下第二条 `left=375`，页面多出 375px 横向滚动，此前被 `overflow: clip` 掩盖）⇒ 改为无条件 `flex-direction: column` ✓。
- **门禁扩到 9 条**：关系 2 条 · 亮暗几何一致 · CTA/平面折叠线 · **快照逐矩形比对（900/1080）** · 800 净空 · 手机文档流三要素 · reduce 终态。反向验证过：把浮卡压回文档流即变红 ✓。
- **未做（按评审要求留到下一轮）** ✗：任何观感改动 —— **亮色材质 ✓ 已于 2026-10-02 交付（见「完成记录（第五段）」✓）；深色画布的尝试同日被用户撤销 ✗（默认 = 跟随系统 ✓）；字阶与留白仍留待下一轮** ✗；
  `animation-timeline` 一列的口径已订正（原报告把它当成"滚动导览"的证据 ✗，改为未验证项）。

**完成记录（第五段 · 观感轮第一段：亮色卡片材质 ✓ · 默认深色尝试已撤销 ✗；2026-10-02 · v0.53.5）**

- **交付物（最终 = 2 个文件 ✓）**：`src/assets/main.css`（亮色卡片材质模块 ✓）· `src/layouts/MarketingLayout.vue`（`data-surface-scope` ✓）；**下列尝试已回退 ✗**：`public/theme.js`（首帧默认 + 种子 ✗）· `src/stores/theme.ts`（`initTheme()` 曾改默认深色 ✗）· `src/stores/__tests__/theme.test.ts`（用例曾改「首访 = 深色且不咨询系统」✗）；目视证据 `.omp/qa/p3-hero-2026-09-26/light-material-1440x900.png` ✓。
- **默认深色 —— 已撤销** ✗✓：曾按方向表里一句**被我误记成"已决"**的记录实现（2026-10-02）；同日用户裁定「**默认就系统**」✗ ⇒ 代码全部回退（`theme.js` / `stores/theme.ts` / 单测还原 ✓），默认 = `auto` ✓。**留下的教训（仍有效 ✓）**：VueUse 在 store 创建时会写自己的 `auto` 默认值，**把"从未选择"的证据顶掉** ⇒ 任何"首访默认"类改动都绕不开这一层（当时靠首帧脚本种键才生效 ✓）；**另一条**：表里写着"已决"也应视为**我的记录**而非用户授权 —— 本次即因此返工 ✓。
- **亮色材质**：值逐字取自设计系统 §6 阶梯（Level 1 接触层 + 多层栈 ✓）；选择器 `:where(:root:not(.dark) [data-surface-scope='marketing']) :where([data-surface='card']:not(.hero-plane > *))` ⇒ 权重 (0,0,0) ✓ —— 上一轮正是**权重压掉定位守卫**才翻车 ✗ ⇒ `:where()` 是纪律 ✓；作用域限于营销壳 ⇒ 登录页 / 看板零波及 ✓；两片产品面排除在外 ✓（各自保留 `shadow-2xl` ✓）。
- **已知代价** ✓：作用域内 `hover:shadow-sm` 失效（无层级规则胜过工具类 ✗）—— 演示瓦片不交互 ✓，看板副本不受影响 ✓。
- **验收证据**（1440×900 实测）：首访 `dark=true` · 键 `dark`/`dark` · 画布 `rgb(8,9,10)` ✓；亮色画布 `rgb(247,248,248)` · **11/11 张卡有材质** ✓；**几何与评审基线逐值一致** ✓（平面 top 306 / 浮板 top 112 / CTA 431–471 ✓）· 亮暗两主题矩形逐值相同 ✓ · 面板 `position: absolute` 两主题都成立 ✓ · 溢出 0 ✓ · img/canvas 0 ✓；单测 **1461/1461** ✓ · landing E2E **21/21** ✓ · build/type-check/lint rc=0 ✓。
- **本轮仍未做** ✗：**字阶与留白**（涉及 R30 冻结项「整体留白」⇒ 动前须重新征询 ✓）；**对比式定位文案**（产品 / 市场决策，待用户裁决 ✗）。

**完成记录（第六段 · 滚动节奏重排；2026-10-02 · v0.53.6）**

- **用户报告** ✗：「A year of coding / The ladders 定太久了；淡出渐入不自然、有卡顿感，除非滚得非常慢」⇒ 取证：内容幕到达窗口仅 **22svh**（正常速度下约 2–3 帧走完 ⇒ 读成"跳一下" ✗）、停稳后**约 98svh 纯等待** ✗ —— 先停后跳正是手感差的来源 ✓。
- **改** ✓：轨道 `300svh → 260svh`；hero 溶解 `0→95svh`（前 1/3 停留）；内容幕到达 `85→160svh`（**55svh 行程** ✓）；尾巴 20svh ✓ —— 每条区间都落在可滚范围（160svh）内 ✓。
- **验证** ✓：测试运行器两轮滚动（快 240px/帧、慢 60px/帧，各 60 次滚轮）帧间隔**全部 17ms、0 帧 >32ms** ⇒ **排除渲染卡顿**，观感问题确属节奏 ✓；landing E2E **21/21** ✓（含"第二幕停在视口中心 ±4px" ✓）· 单测 1461/1461 ✓ · build/type-check/lint 全 0 ✓。
- **待用户复看** ✗：滚动手感（本轮回合我停用了浏览器自查 ⇒ 手感由用户裁定 ✓）。
- **追加修正（v0.53.7 ✗✓）**：v0.53.6 只做了"缩短停留 + 拉长窗口"（轨道 260svh ✗），**猛滚一次仍被跨过** ✗ ⇒ 定性：滚动驱动动画按**滚动距离**计进度，轨道必须**长于一次手势** ✓；对照博客源码（其时间轴 8000px、注释"为快速滚动/触控板增大取值" ✓）⇒ 轨道 **480svh**（≈3.5 屏行程）、hero 溶解 `0→215svh`、到达 `200→355svh`（停 332svh · 松钉 380svh）✓；探针：2700px 处 progress **0.645** / opacity 0.76 ✓、3240px 停稳 ✓；E2E 的停稳断言改为 3.6 视口（越到松钉点会把整段带上移 ✗ 实测 123px 假阳性 ✓）。
- **追加修正二（v0.53.8 ✗✓）**：用户窗口 <1024 ⇒ 实际走的是**手机版式**（钉住舞台不生效 ✓）—— 而那条路径的淡化同样按滚动距离计 ✗ ⇒ 1000px 手势整段跨过（探针实测首屏 1→0、下一块直接 1 ✗）；改为**状态驱动 + 固定 600ms 过渡**（`useRevealOnScroll` 写 `data-reveal-state` 三态 `in/above/below` ✓；`.hero-panel { animation: none }` 因动画 `fill` 会压过过渡 ✗✓）⇒ 探针实测 `below→in` **0.11 → 0.92 → 0.98** ✓；lint 0 · 单测 1465/1465 · landing E2E 21/21 ✓。
- **追加修正三（v0.53.9 ✗✓）**：用户「A year of coding… 定的太短，一滚就滚掉进页底」⇒ 桌面路径的停稳段只有 **48svh**（停 332svh · 松开 380svh ✗）⇒ 轨道 480→**560svh**、松开点 460svh，末屏停稳段扩到 **≈128svh**（1.3 屏 ✓）；窄屏路径末块之后直接页脚 ⇒ `.stage` 加 `padding-block-end: 32svh` 呼吸位 ✓；E2E 增"再滚半屏仍停在中心"守卫 ✓。
- **追加修正四（v0.53.10 ✗✓）**：用户「大窗口的最右边应该顶着最大宽的最边缘…有个差不多 120px 的边距」⇒ 实测为**产品面**（绘制右缘 1302 vs 容器内容右缘 1416 ✗）⇒ 按用户要求**只右移、不动比例**：`lg:ml-[34%]→[42.2%]`（宽度仍 54% ⇒ 尺寸 735×629 不变 ✓）⇒ 绘制右缘 **1416 = 容器内容右缘** ✓；对照基线只更新左/右两值（垂直未动 ✓）。**同日字阶判定**：用户看真机后「主次够、没啥问题」⇒ 保持 ✓（本项关闭 ✓）。

---
### P4：能力清单 · 怎么工作 · 开源 ✅ 已完成（v0.54.0 · 2026-10-04）

**目标：** 用**具体事实**建立可信度，并正面回答"我的数据去哪了"。

- [x] 能力清单：6 个 UI 维度（服务端 7）× 合法周期 = **34 个 UI 维度×周期组合（服务端 41）** / 67 徽章 **14 阶梯** / 多设备同步 / 设备与 API Key 管理
  - **形状照抄参照物的做法**：Plausible 每条价值点都是「一句功能 + 一个**具体后果**」——「No training necessary」「Loads fast and won't affect your **Core Web Vitals**」「代码公开可审计」「**数据不出欧洲**」。ctt 对应写法示例："单文件同步、无中间层" / "数据存在**你自己的**服务端" / "JetBrains 插件采集，**不占用你的编辑器进程**"（示例只示范句式，最终文案在实施时定）
- [x] 「怎么工作」三步：插件采集 → 同步到你的服务端 → Web 看板（三步横向，窄屏纵向）
- [x] 数据归属声明：可自部署 / 数据在你自己那里
- [x] 开源区：仓库入口 + 最小部署命令（可复制）
  - **交付记录（v0.54.0）**：三块落在舞台之下（`LandingCapabilities` / `LandingHowItWorks` / `LandingOpenSource` ✓）；能力清单四条的出处 = 榜单契约 / 成就契约 / 同步引擎（插件 README）/ 设备与密钥页 ✓；`#source` 锚点迁入开源区（弹窗仍为主入口 ✓）、页脚删"MIT"混称句 ✓；部署命令取 server README 快速开始逐字 ✓；E2E 24/24（含窄屏纵向断言 ✓）；README 榜单行旧态同步纠正 ✓；退场溶解与桌面渐入经用户复查两轮定稿（v0.54.2：400→556svh 溶解 + `data-reveal-band` 渐入 ✓）；v0.54.3 起该淡入为**过场之下一切**的标准（页脚并入 ✓）；年网格块入场改为定时 600ms 淡入（`useScrollFade` @200svh ✓ v0.54.4）；退场亦改定时 900ms（@400svh ✓ v0.54.5，不再靠滚动距离 ✓）；开场屏退场同标准（900ms @140svh ✓ v0.54.6）；v0.54.7 两处接缝改**交叉淡化**（年网格入场 140svh 同点 + 上升自 60svh 起；退场延至 500svh ✓）；v0.54.8 修滚动手感（删首屏开场停稳、年网格连续上升到 ~412svh 才停 ✓）；v0.54.9 节奏收口（轨道 400svh · 触发点 140→120svh · 释放 300 · 年网格连续升到 ~270 才停 · 退场无自身上冲 ⇒ 1.0× ✓）；v0.54.10 大滚挂起（快滚中入场先挂、停稳再播 ⇒ 落点看得到入场动画 ✓）；v0.54.11 年历块退场补钉住内上滚（231→299svh ≈0.27×、止于释放点 ⇒ 与首屏同款 ✓ 不弹射 ✓）；v0.54.12 页脚去揭示（最后一屏正常滚动 ✓ 观察器收窄至视图根内 ✓）；v0.54.13 审查收口（注释卫生 / 记忆恢复 / README 同步 / `useScrollFade` resize ✓）。
  - **锚点已平移 ✓（v0.54.0）**：`id="source"` 现落在开源区（舞台之下三块的最末 ✓），两处入口的裸 `href` 直达该区；页脚列表保留为目录 ✓。

**验收标准：**
1. 清单里每一条都能在代码或后端契约里对应上（不写产品做不到的事）
2. 三步图在窄屏可读（不压缩成不可读的横排）

---
### P5：免费与赞助（**免费模型已决 2026-10-08**）✅ 已交付（v0.55.11–v0.55.13）

**状态：定价承载结构已随免费模型退役** —— `pricing-plans.ts` / `PricingTable.vue` / `LandingPricing.vue` 已改名改写为 `run-options.ts` / `RunOptions.vue` / `LandingFree.vue`（v0.55.11）；价格、支付通道与订阅风控**全部作废**（模型内无售卖）。历史材料：`.omp/business/pricing-strategy-archive-2026-10-07.md`（旧收费版原样归档）· 现行口径见免费版 `business-plan.md` / `pricing-strategy.md`。

**目标：** 页面如实呈现"全免费 + 自愿赞助"，不留任何售卖口径。

- [x] **免费带（v0.55.11）**：`LandingFree.vue`「Free, every part of it」—— 免费陈述 + 两个运行方式（自托管 `Free` → `#source`；托管 `Not offered today` **整卡无控件**）+ 支持行
- [x] **支持渠道（v0.55.11）**：`SUPPORT_CHANNELS`（`site-links.ts` 单一来源：Ko-fi / Afdian / Solana）—— 带内 + 页脚两处同源；README「Support」节同轮 ✓
- [x] **零数字约束**：免费带不出现任何价格数字（单测 `[\d$€£]` 断言）；托管格无链接/按钮（单测 + E2E 双钉）✓
- [x] **旧口径清理（v0.55.12）**：页脚 "hosted sync service" 行、托管格"数据可搬走"句、README 定价描述 —— 全部改写 ✓
- [x] **宽度统一到 1440（v0.55.13）**：顶栏/首屏/版块/页脚同盒同边距（详见 P3 收口行）✓
- [x] **托管实例定位 ✅ 已决（2026-10-09）：将部署正式托管服务** —— 尽力而为的免费公共服务（**无可用性承诺**、可随时停、可导出迁移）；施工在后端/运维侧；本仓待办 = 实例开通时更新落地页卡片（暂不动）。

**验收标准：**
1. 页面零价格数字、零购买控件（单测 + E2E 覆盖 ✓）
2. 免费/赞助叙事与业务文档逐句一致（无"订阅 / 试用 / 档位"残留）
3. 三渠道链接在带内与页脚同源（`SUPPORT_CHANNELS`）✓

---
### P6：测试 · 真机验证 · 文档 ✅ 已完成（2026-10-10 收口；真机截图基线已收）

**目标：** 首页作为公开入口，必须有与其它模块同级的测试与验证基线。

- [x] 单测：布局/路由骨架（CTA 随登录态切换）、免费带零数字 + 托管格无控件、各区块渲染不抛错 —— **1478/1478 ✓**
- [x] E2E（`e2e/landing/`）：未登录访问 `/` 呈现首页且**不被重定向**；已登录访问 `/` 呈现首页且 CTA 指向 `/dashboard` —— **26/26 ✓**（含三缘对齐 · 免费带 · 手机不溢出 · 滚动交棒）
- [x] **真机视觉验证**：独立浏览器（Playwright Chromium）打开 `/`，截图确认首屏、滚动各段、亮/暗两种模式、窄屏断点（不靠文本推断）—— **2026-10-10 已收 ✓**：26 张 = 7 段 × 亮/暗 × 1440/390，**生产构建**实拍，存 `.omp/qa/p6-visual-2026-10-10/` ✓（同轮修亮色窄屏窗口阴影，见完成记录）
- [x] 更新 `README.md` 与 `docs/architecture.md` ✓（README 逐轮同步；architecture 已含 landing 树与路由注释）
- [x] 更新 `memory-bank/` ✓（P1 已建领域；横切约定入 `systemPatterns.md` ✓）

**验收标准：**
1. `type-check` / `lint` / `build` 全绿；单测与 E2E 计入全量基线且无回归
2. 真机截图覆盖：首屏、价值演示、能力、怎么工作、免费、开源、页脚 —— **已收 ✓**（26 张 = 7 段 × 亮/暗 × 1440/390 的生产构建实拍，见 `.omp/qa/p6-visual-2026-10-10/`）
3. `docs/architecture.md` 与 `README.md` 已反映新入口

**完成记录（P6 收口；2026-10-10 · v0.55.16）：**

- **真机截图基线（26 张）** ✓：7 段（首屏 / 窗口特写 / 能力 / 怎么工作 / 免费 / 开源 / 页脚）× 亮/暗 × 1440×900 / 390×844，独立浏览器（Playwright Chromium）打开 `/` 对**生产构建**（`pnpm run build` → `vp preview` 4173）实拍，存 `.omp/qa/p6-visual-2026-10-10/`；横向溢出实测全 0 ✓。取景前等"视口内全部渐入块播完"再拍（首版曾把下一段拍成半透明 ⇒ 修后重拍 ✓）。
- **同轮修复：亮色窄屏 hero 窗口阴影过重**（用户报 ✗✓）：两片产品面此前窄屏不同档 —— 窗口 `shadow-2xl`（单层 25%）vs 浮板 `shadow-xl`（两层 10%）；改窗口为 `shadow-xl lg:shadow-2xl` ⇒ 窄屏两片同档；桌面（≥lg 两片仍 2xl）与暗色（两片同走紫色微光 8%）实测零变化 ✓；改前/改后同框实拍 + 计算值对照 ✓；修复待用户手机复看（`.omp/qa/visual-qa.md` 已登记）。

---
### 交付清单

| 子任务 | 核心产出 | 状态 |
|---|---|---|
| P1：入口与路由骨架 | `MarketingLayout` + `/` 公开路由 + 守卫白名单 + CTA 随登录态 + 死代码核实 | ✅ 已完成 v0.47.0 |
| P2：视觉基元与节奏 | 区块容器 ✓ · 手写 hover 守卫 ✓ · 主题首帧 ✓ · 粘性契约 ✓ · 标题阶梯 ✓ · 表面与分隔 ✓（令牌化，卡片待 P3） · 按钮复用 ✓ · motion-reduce 全局覆盖 ✓ · 面板动效 ✓ · 令牌审计 ✓ | ✅ 全部交付（第一~五段 ✓；第五段 = 2026-09-24 收口 ✓） | 移动端 Sheet 菜单（P3/P4）· 卡片表面令牌（P3）· 章节式滚动动效（内容就位后）—— 均为**已记录的延后** ✓ 非缺口 ✓ | ✅ 已完成 v0.51.0 |
| P3：Hero 与价值演示 | Hero + 真实组件渲染的样例展示 + 样例数据单一来源 | ✅ **已完成** v0.51.50 + v0.52.0（A：hero ✓ B：价值演示区 ✓） |
| P4：能力 · 怎么工作 · 开源 | 数字化能力清单 + 三步流程 + 数据归属声明 + 仓库与部署命令 | ✅ 已交付（v0.54.0） |
| P5：免费与赞助 | 免费带 + 支持渠道（单一来源）+ 零数字/无控件双钉 + 旧口径清理 | ✅ 已交付 v0.55.11–v0.55.13（托管实例定位 ✅ 已决：将部署，尽力而为/无可用性承诺） |
| P6：测试 · 真机 · 文档 | 单测 + E2E + 真机截图 + README/architecture/memory-bank | ✅ 已完成（单测 1478 ✓ · landing E2E 26 ✓ · **真机截图基线 26 张已收 ✓ 2026-10-10** · README/architecture/记忆 ✓） |

### 风险与开放问题

| 项 | 风险 | 缓解措施 |
|---|---|---|
| 入口变更影响既有 E2E | `protected-routes` / `guest-guard` 依赖当前跳转行为 | **已实测** ✓：`protected-routes` / `guest-guard` / `login` / `logout` **全绿未改**；但 `e2e/vue.spec.ts` **必须重写** —— 它原本断言"未登录访问 `/` 跳登录、登录后看 Home"，与新契约**正好相反**（教训：*受影响的 E2E 未必是被点名的那几个，凡断言过旧行为的都要逐一核对*） |
| 「继承产品语言」容易走样 | 实施时随手加新灰阶/新彩色 | **已闭环 ✓（P2）**：令牌审计已交付 —— 首页面三文件零自造/零内联/零硬编码 ✓，例外 4 项各有出处 ✓；新增令牌（§3 阶梯 · §4 `--surface`）均写明出处 ✓ |
| 真实组件作视觉主体 | 组件带查询逻辑，直接嵌入首页会发请求 | P3 明确用**样例数据**驱动，组件需能在"无查询"下渲染（若做不到，抽取展示子组件，不复制实现） |
| 定价结构先于业务 | 结构可能与最终档位不匹配 | **已闭环（2026-10-08）✓**：免费模型 ⇒ 不再有档位/价格，风险消失；数据驱动仍适用 —— 改文案即改页面 |
| **支付合规与资金风险（已作废）** | 原为 Paddle 订阅链（拒付 ≤$20/笔 · 申报 · PIPL · 资金扣留） | **免费模型（2026-10-08）后整链作废**（无售卖）；仅余：捐赠人工对账（见 `.omp/business/pricing-strategy.md`）+（若上线托管）PIPL 评估 `[提案]` |
| **视觉与文案脱节** | 丢一堆截图不加解释 —— 开发者工具落地页最常见的失手 | P3 把"每个视觉配一行说明"列为**交付物**（不是可选） |
| 首页拖慢首屏 | 视觉密集 + 组件较多 | P3 要求 LCP 元素非图片；`/` 独立 chunk；P6 真机确认 |

**整体验收标准（按阶段进度逐条勾选）：**
- [x] 未登录访问 `/` 呈现首页；受保护路由守卫行为**未变**（既有 E2E 全绿）✓ **P1 达成**
- [x] 已登录访问 `/` 仍呈现首页，CTA 指向 `/dashboard` ✓ **P1 达成**
- [x] 首页**未新增设计令牌**（或新增有出处）✓ **P1 达成** · **P2 复核达成**（新增仅 §3 标题阶梯 / §4 `--surface`，出处逐条写在 P2 段 ✓；例外 4 项见「令牌审计」✓） —— 首屏只用既有语义类（`bg-background` / `text-foreground` / `text-primary` / `border-border` / `text-muted-foreground`），零新值 ✓
- [x] 亮/暗两种模式下都成立 —— ✓ **P2 达成**（h1 两主题逐值相同 ✓ 令牌同步反转 ✓ 15 处文本 14 处 ≥ 4.5 ✓；1 处 4.24/4.42 ✗ 已登记为开口项）
- [x] `prefers-reduced-motion: reduce` 下无位移/缩放 —— ✓ **P2 达成**（`getAnimations()` **0** ⟷ 对照组 **5** ✓；滚动动效因页面无可滚内容**未覆盖** ✗ 已如实标注）
- [x] 免费带零价格数字、托管格无控件（单测 + E2E 双钉）—— **P5 达成（v0.55.11）** ✓
- [x] 单测 + E2E + 真机截图三处证据齐备 —— **单测 1478/1478 ✓ · landing E2E 26 用例 ✓ · 真机截图 26 张基线已于 2026-10-10 收（P6 ✓）**（P3 的 A 段以运行时读数与 E2E 断言为证 ✓）
- [x] README / `docs/architecture.md` / `memory-bank` 已同步 ✓ **P1 达成**

### 目视验收（交给人判的部分）

> 需要你**看一眼、说一句**的项集中在 [`../.omp/qa/visual-qa.md`](../.omp/qa/visual-qa.md) ✓ —— **当前无待判项** ✓（第一批 5 项 2026-09-24 确认无问题 ✓）；本文件不收录感官判断类内容 ✗（计划只放工程事实与决策 ✓）。

---

## 📌 进度同步（2026-09-18 · v0.45.3）
> 上一次页面同步停在 v0.15.2（2026-09-13 编辑），此后仓库推进到 **v0.45.3**。本节补齐这段缺口，并把仍未完成的事项列为新目标。
> 事实来源：`memory-bank/progress.md` 与 `memory-bank/domains/`（均为仓库内可复核记录），后端契约均对照 `ctt-server` 源码核实。
### 本阶段完成总览
| 模块 | 核心产出 | 状态 |
|---|---|---|
| Leaderboard 契约重建 | 页面此前**从未能工作**：契约层调用的是三个不存在的端点（真机返 HTTP 500）。按 ctt-server 真实契约重建为单一 `GET /api/v1/leaderboard?dimension=&period=&limit=&offset=` | 已完成 v0.41.0 |
| Leaderboard 维度与周期 | **7 维度 × 各自合法周期 = 24 种榜单**（Total time / Streak / Night owl / Early bird / Growth / Active days / Language）。非法组合在类型层不可构造 —— 请求类型做成判别联合，服务端 `COMMON_003` 发不出去 | 已完成 v0.43.0 – v0.44.1 |
| 语言榜（分区维度） | `GET /leaderboard/languages` 词表全集（842 种）+ `hasMembers` 排序；选择器按 Linguist 分类分组、可滚动；空榜与「不在词表」现在可区分 | 已完成 v0.44.0 – v0.44.1 |
| Achievements 奖杯系统 | 67 枚徽章 / 14 条阶梯，按 **(family, window)** 分组而非 `type`（`TOTAL_SECONDS` 有五条独立阶梯，`tier` 各自从 1 起）。新增周期历史行（`totalUnlocks` / `periodStreak`） | 已完成 v0.41.0 – v0.42.2 |
| 奖杯外圈几何 | 用真实 `getBBox()` 实测：**九幅图全部溢出**外圈（0.82–2.58 单位），六幅偏心达 2 单位。改为按实测数据计算缩放与平移 | 已完成 v0.41.0 |
| 账号删除（Danger zone） | `DELETE /api/v1/users/me`：有密码验密码、无密码**打字确认邮箱**（后端无从验证，属误触防护）；对话框拒绝 Esc/遮罩/关闭按钮；邮箱未知时**禁用入口**（不做空串兜底）。成功后本地清态并跳登录，**绝不调用登出接口**（账号已不存在，只会失败） | 已完成 v0.45.0 |
| 会话缓存泄漏（既有缺陷） | `clearAuth()` 此前从不清理 TanStack 缓存 —— 登出后同标签页换账号，30s `staleTime` 内会读到**上一个账号**的数据。已收口 | 已完成 v0.45.0 |
### 本轮两处排行榜修正（v0.45.3）
- **切榜时列表被骨架顶掉**（用户报告「闪烁一下」）：切到未访问过的维度 → 查询键无缓存 → `isPending` 为真 → 模板把可见列表整体换成骨架。**真机实测序列**：`rows:1` → `skel:20 rows:0 @3ms` → `rows:1 @33ms`。修法 `placeholderData: keepPreviousData`，并在该期间**变暗 + `aria-busy`**（变暗不是装饰：否则读者会在新标签下读到上一个榜的名次）。回归用例**刻意挂起响应**并已**验证可失败**（撤掉修复即变红）。
- **Growth 正负记法不对称**：正 `+1h 30m`（字形）对负 `1h 30m down`（词语）—— 同一轴上两种记法。改为双向用符号 `+1h 30m` / `−1h 30m`（U+2212，与 `+` 等宽，适配 `tabular-nums`）；零值仍不带符号。
### E2E 与工程基线
- **测试基线**：单测 **1431/1431**；E2E **94/94**（chromium）；`type-check` / `lint` / `build` 全绿。
- **E2E 夹具的真实缺陷（已修）**：`mockAuthApis` 未 mock `/auth/oauth/accounts`，该请求打到真服务端返 **401** → 全局处理器 `clearAuth()` → **测试会话被清空**，表现为「无关模块间歇性失败」且失败用例名每次不同。refresh mock 亦漏 `userId`（schema 要求 UUID），使任何整页重载都清会话。两处修复后失败归零。
- **GitHub Actions 已移除**（v0.45.2）：三个 job 均止步于 `pnpm install --frozen-lockfile`、6 秒内失败 —— 是死在校验安装而非测试。`.nvmrc` 保留（本地 Node 版本约定）。
### 遗留与新目标
- [ ] **`backend-contract` 领域基线未对齐当前后端版本**：整域最后通读停在 ctt-server **v0.72.0–v0.73.0**；仅排行榜于 v0.77.0 复核过。其余端点/错误码/载荷形状需逐项重读后更新（已在 `memory-bank/domains/backend-contract/meta.md` 如实标注，不暗示已核对）。— 2026-12-16 核实仍成立：ctt-server 现为 **v0.125.10**（`../ctt-server` HEAD `dc55e8b5`，2026-12-15），后续仅增量补了部分契约；已建 issue **#118**
- [ ] **`dashboard-visualization` 领域**：渲染事实（面板清单 / 布局阈值 / 配色对比度）需重新实测 —— 目前仅以「源码自 2026-09-13 起零改动 + 布局断言仍通过」佐证，未重新测量。— 2026-12-16 核实仍成立且前提已失效：2026-09-18 之后 dashboard 有多次实质改动（手机宽度 2026-10-12、summary 对比 2026-10-13、长期趋势 2026-10-14、日曲线 2026-10-16、移动修复 2026-10-17、i18n 2026-10-22/23、减少动效 2026-10-27、a11y 2026-12-16），渲染事实未重新实测；已建 issue **#120**
- [x] ~~**i18n 接入**~~ ✅ 已完成（2026-10-27 · v0.67.1）：全站迁移收口，914 键对齐、页面无固定英文；机制与坑见 `memory-bank/domains/i18n/`。
- [x] **与后端真实联调**：契约均已对照源码验证，但尚无一次完整的端到端真实环境冒烟记录。— 2026-12-16 核实已完成：P7.3 生产验收（#2 于 2026-12-14 关闭）在真实浏览器跑通 GitHub OAuth 回跳、Passkey 注册/免密登录、TOTP 第二步与恢复码、无 refresh token 落 URL 片段；后续复验关闭 2FA 后直登、captcha 跟随界面语言（2026-12-14T16:33Z）；另有 2026-11-01 `localhost:8080` 真机 TOTP 联调记录（见 §7.3 与 archive）
- [x] **侧边栏入口覆盖度**：Leaderboard 入口已补；后续新增页面需同步确认导航可达性（曾出现「页面已存在但无入口」）。— 2026-12-16 核实：当前所有 `layout: 'app'` 页面均有侧栏入口（`/dashboard`、`/achievements`、`/leaderboard`、`/settings/{profile,security,devices,preferences,api-keys}`）；`AppSidebar.test.ts` 断言 leaderboard 与五个设置入口，`e2e/settings/navigation.spec.ts` 覆盖逐页可达与手机抽屉；新增页面的路由注册/入口检查坑记录在 `memory-bank/domains/achievements/practices.md`
- [ ] **`memory-bank/domains/` 是否需要新增 `leaderboard` 领域**：排行榜已积累可复用判断（7 维度单位语义、分区维度、分数格式化、切榜加载行为），目前散落在 `progress.md` 时间线层，尚未按 AGENTS.md §1.1 归入领域。需确认归属后再建档。— 2026-12-16 核实仍未决定：`memory-bank/domains/` 无 `leaderboard` 目录，知识散落在 backend-contract/achievements/landing-page 领域与 progress；已建 issue **#119**
### P2 收口新增（2026-09-24）

- 感官判断类（手机上大标题大小 · 眉题虚不虚 · 面板跟不跟手 · 亮色怪不怪 · 留白高不高级）→ [`../.omp/qa/visual-qa.md`](../.omp/qa/visual-qa.md) ✓
- 工程遗留：`ghost` 按钮残留两串 `text-shadow` 字面值 ✗（发光）—— 落回令牌需新增一对令牌 ⇒ 只报告未改 ✓

### 工程纪律备忘（本轮总结）
- **版本与提交**：任何代码改动必同步版本号；版本提交独立且晚于代码提交；AI 内容（`memory-bank/`）单独提交、不进 master；非 AI 提交逐个 cherry-pick 进 master，禁止整条分支合并。
- **验证纪律**：UI 改动必须在真实浏览器上验证（本轮有三个缺陷——裸 Zod 报错泄漏、`email: string | null` 的安全阀漏洞、em dash 与「空值占位符」冲突——**类型检查、lint、单测全绿也照样漏**）。
- **测试有效性**：新增回归用例必须验证「能失败」（撤掉修复即变红），否则只是看起来在测。

---
## 依赖升级（2026-09-20 · `vp update -L` 全量）

- **执行**：`vp update -L` ✓ → 15 个包移动：`@vueuse/core 14.4.0 → 15.0.0`（major ✗）· `vite-plus`/`vite` `0.3.1 → 0.3.3` ✓ · `zod ^4.6.5` · `vue-i18n 11.4.12` · `jsdom 30.1.0` · `@lucide/vue 1.47.0` · `@tanstack/vue-query ^5.103.1` · `@types/node ^26.6.2` 等。`pnpm-workspace.yaml` **未被改动** ✓（`verifyDepsBeforeRun: warn` 守卫生效 ✓，2026 年那次被 pnpm 反写的事故没有重演 ✓）。
- **两处回钉（`-L` 之后必做 ✓）**：`typescript` **6.0.3 精确** ✓ —— 实测 7.0.2：`@typescript-eslint/*` 的 peer 为 `>=4.8.4 <6.1.0` ✓，且 **`vue-tsc@3.3.11` 直接崩**（`ERR_PACKAGE_PATH_NOT_EXPORTED` @ `index.js:44` ✓）→ 所以不是"7 被禁止" ✗，而是**当前工具链尚未支持 7** ✓（`vue-tsc` 自己的 peer 只写 `>=5.0.0` ✗ → 范围拦不住，只能装上去实测 ✓）；`vitest` + `@vitest/coverage-v8` **4.1.11 精确** ✓（vite-plus 0.3.3 仍硬钉 ✓）。
- **一处必须的代码适配** ✗：VueUse 15 移除了 `useNow` 的 `interval` 选项 ✗ → `AchievementsView.vue` 改为 `useNow({ scheduler: (cb) => useIntervalFn(cb, 60_000) })` ✓（行为不变：每分钟一跳 ✓）。**单测发现不了它** ✗（该视图整体 mock 了 `useNow` ✓），是 `type-check` 抓到的 ✓。
- **验证**：`pnpm peers check` 无警告 ✓ · `type-check` exit 0 ✓ · `build` exit 0 ✓ · `test:unit` **1443/1443** ✓ · `lint` clean ✓。
- **刻意不做** ✗：不改 `pnpm-workspace.yaml` 的 zod peer 规则 ✓（既有修复 ✓）、不降 zod ✓（14 个文件用 zod 4 独有 API ✓）、本次升级**不改版本号** ✓（用户明确要求 ✓）。