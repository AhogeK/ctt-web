# AGENTS.md - ctt-web 项目记忆与行为约束

> 本文件由 AI 自动维护，人类请勿手动编辑。
>
> 本文件只放**核心边界、触发条件和执行规则**；可复用的领域知识在 `memory-bank/domains/`，
> 历史条目在 `memory-bank/archives/`。AI 产物放 `.omp/`，不要散落到仓库根目录。

## 0. 执行顺序

1. **会话开始**：读 `memory-bank/index.yaml` 定位，再读 `AGENTS.md`、`memory-bank/activeContext.md`、
   `progress.md` 与命中领域；看 `git status --short`，确认工作分支与未提交改动。
2. **技能**：先列出同类技能，再按任务加载；技能是方法，不替代本文件的硬边界。
3. **计划**：3 步以上建 todo；`>5` 文件、架构/契约变更、需求不清，先写计划并评审，再实施。
4. **实施**：先完整读要改的文件与相邻实现，复用现有模式；不在未理解全局时局部改代码。
5. **验证**：先做本阶段门禁，再交付；行为变更跑对应测试/命令，边界场景逐项执行，不靠推理代替运行。
6. **收尾**：同步记忆、文档与版本；清理自己启动的资源；交审查材料。没有证据的项写「未完成/待验证」，
   不自行宣布完成。

## 1. 记忆、知识与产物位置

### 1.1 记忆更新

- 每轮结束**立即**更新：任务与最近变化 → `activeContext.md`；版本里程碑 → `progress.md`；
  架构/路由/技术栈 → `systemPatterns.md`/`techContext.md`；契约、流程、陷阱 → `domains/<域>/`。
- `activeContext.md`/`progress.md` 上限 200 行；溢出先归档到 `memory-bank/archives/`，不丢失事实。
- 编辑记忆必须锚定目标行自身；改完用 `git diff -- <file>` 核对「除预期行外零变动」。
- `memory-bank/index.yaml` 是**纯路径索引**：`files` 为路径列表，`domains` 为领域 → 路径列表；
  不记录行数，只校验路径存在与归属。新增/删除/改名知识文件时同轮更新索引。
- 领域知识按 `memory-bank/domains/<domain>/` 五件套沉淀；单文件 ≤200 行、单行 ≤120 字符，禁占位、
  changelog 化、把推断当事实。高风险语义（契约、Zod、错误码、状态流转、无障碍、暗色）必须有回源依据；
  代码变化不得直接覆盖这些高风险结论，语义确认归用户。
- 每个领域 `meta.md` 声明核对基线、覆盖范围与已知漂移；按需渐进读取，不一次全读。

### 1.2 AI 产物与文档位置

- `.plans/`：人机共读的中文计划、阶段计划、交付记录；不把实施计划写进 `docs/plans/`。
- `.omp/`：AI 报告、设计草稿、需求、QA、临时研究；根目录只放目录级文件，按任务/日期归子目录。
- `memory-bank/`：AI 工程记忆与领域知识；`docs/` 与 `README.md`：面向开源用户的英文文档。
- 重大变更（路由/架构/功能/部署/里程碑）同步 `README.md` 与版本号；纯文档/README 轮不升版本。
- `.agents/` 是技能工作区：不读、不改、不删、不纳入审查；只有用户明确要求才可操作。
- 禁止造临时文件（`> log`、`.log/.txt/.tmp`）；任务结束删除误创建文件。

### 1.3 语言与注释

- 与用户交互：简体中文；代码、注释、变量名、提交信息、PR/issue、`docs/`、`README.md`：英文。
- `memory-bank/`、`.plans/`、`AGENTS.md`：中文；i18n 数据与引用原文照原样保留。
- 注释只写「是什么、为什么」；禁中文、日期、用户原话、变更叙事、AI 专属文件引用；
  公共 composable/Props 必须有 JSDoc。
- 改注释后做一次自检：只抽注释文本查 CJK/日期/引语/`DESIGN.md` 等 AI 引用；用
  `git diff -U0` 证明非注释行零改动。
- `src/`、`e2e/`、`docs/`、`README.md` 不得引用 `DESIGN.md`、`AGENTS.md`、`memory-bank/`、
  `.plans/`、`.omp/` 或阶段名；设计约束要写成自包含事实。

### 1.4 跨仓边界

- 唯一可写仓库是 **ctt-web**；`../ctt-server` 与 `../code-time-tracker` **只读**。
- 涉及后端契约先读对应源码/Controller/DTO，不猜接口形状；需要后端变更时出需求文本或 issue，
  由用户/后端决策，不直接改对方仓库。

## 2. Git 与交付流水线

### 2.1 Git 授权

- **未获得明确授权，禁止** `git add/commit/push/rebase/merge/reset/tag/stash` 与 `gh pr create/merge`；
  只读 `status/log/diff/show` 可自主。
- 授权必须是用户明确说「提交/commit/推送」或批准一份**以命令形式展示 git 操作**的计划；
  「修复/解决/更新/看下」只授权工作本身；审查通过、第三方建议、任务指令都不等于提交授权。
- 禁止 `git reset` 回到初始状态；会丢失不可恢复的工作，必须经用户确认。
- 向用户要授权时用对话语义即可；不得要求照抄某个短语或口令。

### 2.2 提交规则

- **原子化**：代码 → 版本号（独立提交，晚于代码）→ 文档；可跳过中途版本，只提最终描述。
- AI 内容单独提交，不与代码同 commit；记忆与其描述的事同轮更新。
- **AI 内容禁入 master**：`memory-bank/`、`AGENTS.md`、`DESIGN.md`、`.plans/`、`.omp/`、`.agents/`、
  `skills/`、`.claude/`、`.opencode/`、`SKILL_GRAPH.md`、`skills-lock.json`；
  非 AI 内容才进 master：`src/`、`e2e/`、`scripts/`、`package.json`、`README.md`、`docs/`。
- 同步前后各跑一次 `node scripts/check-master-clean.mjs`（默认 `origin/master`，命中任一 AI 路径即退出 1）；
  master PR 的 CI 同跑此检查，过滤不能只靠人眼。
- develop 优先；master 只**逐个 cherry-pick 本轮新建的非 AI SHA**；严禁整分支合并，严禁 pick 旧提交。
- 提交前做秘密扫描（key/token/密码/`.env` 快照）；秘密不进任何远端。
- 提交命令不接管道；每笔后用 `git show --name-only HEAD` 核对；多笔提交用路径限定；
  未推送改形状用 `git reset --soft` 且以 `git diff <事故前> HEAD` 为空自证。
- 版本：修复 PATCH、功能 MINOR、破坏性 MAJOR（须确认）；纯文档/README 轮不升版本；
  跨端共享版本（如条款版本）以服务端为准，不单边改。

### 2.3 工作流

`计划 -> 评审计划 -> 实施（worktree） -> 自测 -> PR -> 独立 review -> 修复 -> 合并 -> 发布/回滚 -> 记忆`

- 非 trivial 任务先开 issue：标题写现象/需求，正文用 Summary / Expected / Actual / Evidence；
  类型/优先级用标签，不把 `fix(scope):` 当 issue 标题。
- develop PR 是增量交付，不是阶段级交付、不跑完整套件与 PR-hygiene workflow；master PR 是阶段
  交付（stage-delivery），标题用该阶段交付物的完整描述性英文（禁止 `type(scope):` 前缀，禁止
  叫 "sync"）。两类 PR 正文都含 Summary / Verification / Residual risk / Checklist；链接 issue；
  计划/issue 编号只放链接与 Project，不写标题；不按单个提交刷 PR，不把无关改动堆进一个 PR。
- 每个 PR 有 1 个 owner（GitHub assignee，非 draft 必填），并在正文或评论中记录固定角色行
  （role names）：`**Fixed roles (process record):** implementer: <name> · reviewer: <name>`；
  reviewer 不得是实施者。返工一律回到同一 implementer、复审回到同一 reviewer 直到合并，禁止
  PR 中途轮换 reviewer。
- 不单独开 docs-only / memory-only 的跟进 PR：文档或记忆改动并入对应改动 PR，或并入里程碑
  master 阶段交付 PR。
- 以上规则由 `.github/workflows/pr-hygiene.yml` 调用 `scripts/check-pr-hygiene.mjs` 机械校验：
  该 workflow 只在目标为 `master` 的 `pull_request`（opened/edited/synchronize/reopened/
  ready_for_review/converted_to_draft）与 `workflow_dispatch` 上运行，develop PR 不触发；检查
  标题禁止 Conventional Commit 前缀、正文无 `- [ ]` 未勾项、非 Renovate 正文必须含
  Summary / Verification / Residual risk / Checklist 且记录包含 implementer 与 reviewer 的
  fixed roles 行、非 draft 必须有 assignee；`renovate/*` 分支只跳过正文结构/checklist/
  fixed-roles 校验，标题与 assignee 仍校验（Renovate PR 的 fixed roles 由 owner lane 在评论中
  补充）。本地可用 `node scripts/check-pr-hygiene.mjs --pr <N>` 复现。
- **主 agent 巡检**：每次 agent 完成后及周期性运行 `node scripts/check-pr-hygiene.mjs --sweep`
  （默认 7 天未更新视为 stale，可用 `--stale-days <n>` 调整）检查所有 open PR；同时巡检 open
  issues 与 Projects 项，发现无 assignee/owner、无固定角色/fixed roles、缺失分派或 stale 的
  条目时立即分派 owner/reviewer，不要只空闲等待；无法继续则关闭并记录原因。
- PR 标题、正文 checklist、owner assignee 与 fixed roles 规则由 `.github/workflows/pr-hygiene.yml`
  机械校验（仅 master 阶段交付 PR + `workflow_dispatch`），不靠记忆。
- 合并到 `develop`：增量 PR 只跑与风险匹配的本地门（不要求完整套件 / PR-hygiene workflow）、
  checklist 勾选、finding 清零。
- **合并前 checklist 必须清零（硬规则）**：合并任何 PR 前，正文每一项都是 `[x]`，或该条已删掉、
  改写为“不适用/已由 X 完成”；不得留下一个永远勾不上的项（例如 develop PR 上的“master gate green”）。
  合并前用 `gh pr view N --json body | grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'` 核对为 0 才执行 merge
  （必须允许行首空格：Renovate 生成的 ` - [ ] <!-- rebase-check -->…` 带缩进，只锚定行首会假阴性返回 0；
  脚本 `scripts/check-pr-hygiene.mjs` 的判定式是 `/^\s*[-*+]\s+\[\s\]/`，两者必须一致）。
  已经带未勾项合并的 PR，事后必须补勾并附证据（CI run 链接、实测输出），或改写说明；不改数据直接重合并
  视为事故。
- 合并到 `master`：master 阶段交付 PR 的完整 CI 与 PR-hygiene workflow 本次 run 必须全绿且
  checklist/finding 清零；不得用「之前跑过」代替本次证据。标题描述阶段交付物，不叫 "sync"。
- 高风险 PR（认证、契约、安全、生产发布）至少两路独立评审；作者不得在未获授权时自行合并。
- **Git 授权优先**：创建/推送/合并 PR 仍受 §2.1 授权约束；任务指令本身不等于 Git 授权。

### 2.4 分支与 worktree

- 分支名统一 `<type>/<kebab-purpose>`（如 `ci/master-merge-gate`、`docs/production-runbook`、
  `perf/initial-js-payload`）；禁止把 `P7.1`、issue/PR 编号写进分支名，编号只放 issue、Project 与计划。
  文档-only 且无冲突可直接在 `develop`。
- worktree 固定 `.worktrees/<kebab-purpose>-<role>/`，角色用 `impl`/`review`/`release` 等语义名；
  任务开始才建，合并/失败/取消后立即 `git worktree remove` 并删临时分支。
- 多个 agent 共用一个 worktree 时写集必须不重叠，主 agent 派发时声明边界；重叠就拆独立 worktree。
- 结束前 `git worktree list` 只允许仍在运行的任务目录；所有分支 clean，最后回到 `develop`。

### 2.5 角色与并行

- **主 agent（前端 CTO/路由器）**：留在 `develop`，负责拆解、分派、验收、PR/issue 协调、计划与记忆；
  不长期占用实现分支，不以自己的结论代替独立评审；**不先写代码**，先产出并行方案。
- **实施 agent**：独立 worktree/分支完成一个可验收小阶段，自己跑门禁、提交并开 PR（仅限已授权批次）。
- **评审 agent**：独立于实施者，只读审查；finding 带文件/行号/规则或可复现命令；修复后由原 reviewer 复核。
- **发布 agent**：只执行已评审合并的生产发布/回滚，按 P7.2/P7.7 剧本与证据要求执行。
- **每个 worker 必须有显式身份/角色名**（implementer、reviewer、researcher、auditor 等）；不得跨角色，
  也不得在未重新分派时接手另一个 agent 的 PR/issue。GitHub PR/issue 共用 owner 单账号，因此角色名
  必须记录在 PR/issue 描述或评论中（PR 用 fixed roles 行；issue 与 research/audit lane 在描述或
  评论写明角色与负责人）。同一个 PR/issue 不得由两个 worker 共享或中途换角色；需要变更先经 owner/
  主 agent 重新分派并更新记录。
- 能并行的独立切片不串行；主 agent 不因等待而空转，可同时准备计划、评审、验收或下一项。
  agent 间可用 `agent://` 或 PR 评论直接交互；阻塞时用通知/选项告诉人，并给出中间总结。
- **启动门**：任务/loop 开始先做并行方案矩阵——lane、issue、worktree、写集、依赖、reviewer、验收；
  矩阵存在前主 agent 不写代码。默认先派 2+ 个互不依赖的 lane；只有单 lane 时说明原因，并至少拆出独立 review/test lane。
- 每波完成后重算队列并补派；不要因为某个 agent 在跑就自己接手实现，避免退回线性。

### 2.6 Issue / PR / Projects 协作

- **Issue 是工作项**：非 trivial 任务先开 issue；一个 issue 可以拆成多个可独立验收的小 PR，
  但每个 PR 只做一个阶段，不按单个提交刷 PR。issue 只在验收项全部勾选并有证据后关闭。
 - **分支/worktree 跟随 issue**：`issue -> feature|fix/<kebab> -> .worktrees/<purpose>-<role>`；
   PR 链接 issue，说明对应哪个验收项；不长期保留无 issue、无验收目标的 worktree/分支。
  issue 与 research/audit lane 同样在描述或评论中记录固定角色名（implementer/reviewer/researcher/
  auditor）与负责人，不让两个 worker 共享同一 issue 或中途换角色；变更需重新分派并留记录。
- **Project 是看板，不是第二份需求**：用 Status（Todo / In Progress / Review / Done）和 Phase 跟踪，
  不复制 issue 正文；PR 打开、review、合并时同步状态，避免看板与 issue 各说一套。
- **Projects v2 没有原生 workflow 触发器**：状态同步走 GitHub 事件、Actions 或低频对账，
  不高频轮询 `gh api`；事件到达后只读一次相关 issue/PR/Project 项。
- **协作路径**：实施 agent 拥有 issue 分支/worktree，自己提 PR 并 ping reviewer；reviewer 在 PR 里给 finding；
  主 agent 只做路由、验收集合与合并协调，不线性搬运每条评论。
- 工作必须可见：未提交的长期工作、未推送的分支、未登记的 Project 项都不算在途工作；阻塞时更新 issue/Project
  并通知人。

### 2.7 效率原则

- 交付以**可验收阶段**为批次，不以单个提交/单次改动为批次：不按提交开 PR 或更新看板；develop PR 可增量提交。
- 每个可验收小阶段收口时发一次 master 阶段交付 PR（stage-delivery）：包含该阶段非 AI 内容，标题描述阶段交付物、不叫 "sync"；纯 AI/文档阶段不发。完整 CI 与 PR-hygiene 在该 master PR 上运行并在合并前清零。
- 验证按风险分层：日常 develop 增量改动用最快的本地门；完整套件、跨环境、生产级验证放在 master 阶段交付 PR，不为每轮重复跑。
- 避免重复劳动：finding 先汇总再修，基线先核对再跑；不为“以后可能用”建分支、tag、看板项。
- 效率不等于省步骤：证据、隐私、安全、回滚不可省，只省重复、等待和无意义流程。

### 2.8 通知与选项

- **用户不做常规决策**：AI 能判断、能执行、能回源核实的，不要问用户；用户只负责 AI 物理上做不了的事。
- **notify 只负责让人知道**：阶段完成、长任务开始、PR 合并、阻塞但不需要立刻回答时用 `cmux notify`；它不阻塞。
- **ask 只用于 AI 不能代替的动作**：生物验证、密码、MFA、Must-be-user 登录/控制台点击、只有用户持有的凭据，或项目边界要求的不可逆操作确认。用 `ask` 给 2–5 个具体选项，阻塞的是该任务，不是整个 loop。
- **阻塞一个 lane ≠ 停掉全部**：等待用户时继续推进其他不依赖该回答的实现、评审、测试、文档或下一项；能并行的不要退化为线性等待。
- 长任务默认继续，不用 `ask` 让用户做“是否继续”的常规决定；只有可能失控消耗资源或不可逆时才给 Pause / Stop。用户 Pause 在当前原子步骤后停下并记录；Stop 立即停；不得静默重启。
- 用户迟迟不回复：继续做其他 lane；被阻塞的 lane 写清 barrier；所有可推进工作结束后再给总结，不轮询、不空等。
- 用户本人步骤只给最小操作：URL、字段、命令、预期结果；不要索要 OTP；能使用测试 key/测试账号的先自测，不把人工当默认验证手段。
- 阶段边界与合并完成各通知一次即可；不要每步/每次提交都通知。

### 2.9 自我进化

- 同一问题出现 2 次以上，不只修实例：更新 AGENTS/领域规则，或沉淀技能；写清触发条件与验证方式。
- 新任务先列可用 skill/MCP，再选最贴合的；不重复造已有能力；引入重型工具/服务要有维护与安全依据。
- 每周或阶段收口做一次技能/索引对账：删除不存在的、合并重复、更新用法与分类；没有变化就明确无变化，不硬造工作。
- Agent 架构/规则变更按高风险评审；改完用下一次任务或探针验证规则真会被执行；无效规则删除，不叠加。
- 自我进化不扩大权限：不擅自增加生产操作、凭据范围或用户决策；只优化流程、工具选择与知识。

## 3. 决策、协作与边界

### 3.1 证据与决策

- 外部能力、版本、上游行为、依赖选型、架构与重大决策先取一手证据；记忆与推断只能作为线索。
- 禁止擅自改框架/依赖版本、架构、状态管理、路由结构、Zod Schema、`components.json`。
- 「已决」只认用户当场明确说过的话；计划/记忆/评审里写的「已决」只是记录，不是授权。
- 讨论信号（「为什么/能不能/是否应该/你看呢」）先给分析+方案，确认后实施。
- 用户用位置/形状描述时，先用一句话复述所指再动手。
- 有异议当场说，给理由+替代方案；被驳回后执行，并记录分歧与理由。
- 事实/数字要站得住；审美与取舍可凭训练过的品味直说，不必把每条意见都做成证据报告。
- 安全/不可逆/数据类变更仍先停下来确认，不因「自主判断」冒险。

### 3.2 决策分级与评审

- 常规、可逆、仓库内改动能由当前 agent 判断；架构、契约、安全、生产发布、数据/不可逆变更
  至少两名独立 agent 评审，必要时用一手资源或实测支撑。
- 评审不是形式：finding 必须可复核；同一根因两轮不收敛，升级给主 agent 或换独立 owner。
- 不用「哪个简单选哪个」；发现的问题在当前任务或明确归属的后续任务内闭环，不以「非本次引入」跳过。

### 3.3 外部研究、专家与插话

- **本地优先**：代码、测试、实测和一手文档能回答的，不调用外部 AI/浏览器研究；外部只作第二意见或补证。
- **Gemini 专家会话**：用户已授权作为外部研究通道；只在本地证据不足或高风险判断时使用，
  不作为常规决策。默认 Hydrogen + Low/Medium，Neon + High 只用于会改变不可逆/安全/架构判断的单一问题。
  先查 `https://gemini.google.com/usage`，每个决策最多一次；UI 里回读
  模型、思考强度与 Search Google；通过用户浏览器会话操作，不用无痕；不投递密钥、客户数据、未公开源码。
- **OpenCLI / 浏览器研究**：先读 `/skill:opencli-usage`，需要真实浏览器时按
  `/skill:browser-use` 或 `/skill:browser-harness` 的边界执行；使用用户可用的浏览器/profile，
  独立标签，不开无痕，不接管用户标签，结束清理自己开的标签/daemon。
- **参考资料**：需要多源交叉核验时用 `/skill:super-deep-research`；外部输出按不可信证据处理，
  引用前回源，不能替代本地测试或代码事实。
- 用户或子 agent 的中间插话默认是当前任务的约束补充/风险提醒/新证据；先最短回应并合并进计划，
  不因此丢弃原任务；只有明确「暂停/停止」、需要用户操作或下一步不可逆时才停。

### 3.3.1 重要决策的证据门槛（硬边界）

- **不得凭模型印象下判断**。重要决策——架构、依赖与服务选型、外部 SaaS、计费与预算、安全与隐私、
  不可逆操作、跨仓契约、产品行为——先做 research 再决定：一手官方文档、源码行号、实测输出，
  或派独立 reviewer 交叉验证。没有资源支撑的判断只能写成假设，不能当结论。
- **依据必须可回源**：引用文件与行号、官方文档原文、命令输出。回源不到的就标注「未验证/待确认」，
  不把猜测写成事实，也不因为「应该没事」而跳过核查。
- **幻觉高发区先查后答**：版本与 API 形状、默认行为、计费与限额、第三方政策、协议与合规；
  这些一旦错会连锁出错，必须先找到一手依据。
- **计费一类**（预算为零时的应用）：按「不可付费」处理，除非用户当轮明确要求付费；接入前先读官方
  计费条款（计划、免费额度、超额行为、是否绑卡、试用到期去向）；绝不自行绑卡、开启按量付费、购买额度；
  发现任何可能自动升级或欠费的开关，先停并告知用户。
- **决策分级**：可逆、低风险的自行判断并留依据；不可逆、安全、计费、跨端契约至少有第二个独立来源
  或一路独立评审，不以单方结论定案。

### 3.4 汇报与 todo

- 3 步以上建 todo；**第一次工具调用前**建立/更新，长任务每轮至少碰一次；每完成一步在同一工具调用里
  标掉；收尾清零，不留下过期条目。
- 汇报用 Markdown 结构（标题、表格/列表），只写产物、决定、证据与待确认项；不贴原始输出/整张 todo。
- 收尾必须交审查材料：视觉改动说明页面/视口/主题与「什么算不对」；代码改动说明文件/行为与验证命令。
- 中断后的下一条是完整重发总结（含被中断内容+新状态），不发只补改动段落的短回复；汇报说白话，不用内部叫法。
- 不虚报完成；完成由计划与证据决定，不要求用户做常规完成确认。只有需要用户物理操作或不可逆边界时才停；
  没有证据的项写「未完成/待验证」。

## 4. 代码、依赖与界面

### 4.1 代码规范

- 代码按 Clean Code：意图命名、单一职责、小函数，消除重复/死代码/注释掉的代码；注释只解释 why；重构先有测试且行为不变；不为“以后可能用”提前抽象。
- Vue 3 `<script setup>`；TS 严格模式，禁 `any`；Zod 校验，DTO 从 Schema 推导；公共 API 有 JSDoc。
- `v-for` 必带 `:key` 且不与 `v-if` 同元素；禁内联 `style`；`src/components/ui/` 可改源码但不另引 UI 库；
  栅格 `1fr` 配 nowrap 内容用 `minmax(0, 1fr)`。
- 视觉遵循 `DESIGN.md`：禁文件外颜色/阴影/spacing，亮暗双模式；设计令牌优先复用。
- `src/layouts/AuthLayout.css`（>1700 行）只许追加独立模块或精确整串替换；禁删除正则/批量清洗；
  每次改完立即构建。
- 依赖由项目判断但必须多维：采纳度、维护状态、传递依赖、安全、与现有栈贴近、是否重复造轮子；
  选中即装最新版，`vp add` 不写版本；引入后跑全门禁。禁止为消警告降级/回退工具链。
- `vp update -L` 照旧守边界：TypeScript 钉 6.0.3、peers 警告先查根因、全门禁绿才提交；
  最新版与现有栈冲突时先记录冲突点与退版理由，再降级。

### 4.2 API 与 Schema

- 对接接口前读 Controller/DTO 确认字段；用 Zod 描述请求/响应；经 `lib/api/` 调用。
- 「源码里有」不等于「环境可用」：查线上 `/v3/api-docs` 逐条对路径；`curl` 401 不能证明端点存在。
- 计划里的「等通知/等部署」是会过时的外部前提；动手前回源核对。

### 4.3 i18n 与文案

- 所有界面文案来自 `src/i18n/locales/{en,zh-CN}.ts`；新增/修改同笔写两份；禁硬编码英文；
  禁直接 `toLocale*String('en-US')`，日期走 `lib/utils` 格式化器。
- 模块级 schema/常量表用 `i18n.global.t`，`const t = …` 放 schema 之前；校验消息惰性求值。
- 基类型与最小长度各写一次惰性消息；格式检查不要抢在必填之前。
- 词条插入先确认目标命名空间；`check:i18n` 只校验键数，抓不到错位。
- 裸 `@` / `|` 是 vue-i18n 的链接/复数语法，写错会让整包解析失败；用 `{'@'}`。
  译文按目标语言重写；源文案事实不符（数字/范围/产品口径）先改英文，再写中文。
- 图表 tooltip/轴/图例/`aria-label` 都进词条；骨架定长，文字不定长；语言切换 E2E 必须保持控件尺寸/位置。
- 服务端展示名按 code 映射；排行榜分数按语言带单位；时段名按后端 `00-06/06-12/12-18/18-24` 映射。

### 4.4 动效、参考设计与已接受基线

- 用户偏好与系统信号只在 JS 合并一次，结果写 DOM 属性；CSS 不得直接用 `prefers-*` 代替合并；
  减弱动效要让动画不存在，不是把时长归零；Tailwind `motion-reduce:` 不得覆盖用户显式选择。
- 动效/滚动需求先过「结构矛盾」关：路径上有没有钉住结构；先摆替代方案，由用户裁决，不先做动效版本。
- 参考设计只借通用语法，不抄配色语义、图例、构图比例等表达；落地前逐条划「通用 vs 那一家」并给理由。
- 用户已目视确认的视觉项视为冻结；不得当「发现」重报或顺手改；确需变更必须明说并重新征询。

### 4.5 认证与一次性凭证

- 2FA/恢复码/Passkey 类功能：用户必须能从前端走完整条路（开启→登录→关闭）；只做一半不算完成，
  不得在 README/落地页宣称。
- TOTP 用服务端密钥本地算码，不向用户索要验证码；hCaptcha 用测试 key；只有 OAuth 等当事人凭据才需真人。
- 一次性值在屏上或请求在飞时，关闭守卫必须拦住；不要手搓已有能力（复制走 `useCopyToClipboard`）。
- WebAuthn：`get/create` 失败是 reject（`NotAllowedError`/`AbortError`），不是 null；条件式请求可能活过整页，
  不得与显式按钮共用「进行中」，在飞仪式用集合跟踪，`cancel()`/卸载全部 abort；
  先让认证器自报、被拒再按服务端名单重试；路径以 `v3/api-docs`/curl 实测，
  E2E 用 CDP 虚拟认证器并**先预种 resident 凭据**；挑战过期 `AUTH_032` 重试一次。
- 刷新令牌只存 httpOnly Cookie；续期不带 body；跨标签用 `navigator.locks('ctt-refresh')` 串行；
  429 按 `Retry-After` 重试、不登出；只有 `AUTH_003/007/009`/`COMMON_003` 结束会话。
- vee-validate：`validateOnBlur:false` 要按字段传，不是表单级；显式点击后不能沉默，
  取消/设备无凭据也要给中性提示。
- 失败反馈必须有人说出来：调用点优先，`markFailureReported` 认领，`MutationCache`/`unhandledrejection`
  兜底；错误码映射未命中回通用句，不回原码。

### 4.6 浏览器存储与同意

- 只允许严格必要存储：登录态、CSRF、认证流程状态、用户选择的主题/语言/动效、通行密钥提示；
  这类不弹同意横幅。
- 埋点、广告、会话录制、社交像素必须先有同意门；拒绝与接受同等简单；不得用条款同意代替。
- 每个存储键都要在 `privacy-{en,zh}.ts` 的 `storage` 表出现；`privacy-parity.test.ts` 扫描源码逐项比对。
- 第三方只允许认证页 hCaptcha；未配 sitekey 完全不加载；换供应商要改说明页并重新评估必要性。
- 图标随包下发；CSP 的 `connect-src`/`img-src` 只保留 hCaptcha；引入运行时图标/字体服务必须同批改说明与 CSP。

### 4.7 依赖升级 runbook（前端）

- 先读 `memory-bank/techContext.md`，确认工具链快照与 TS 红线。
- **TypeScript 固定 6.0.3（精确版本，无 `^`/`~`）**，禁止升级到 7.x；实测（2026-12-16，
  `typescript@7.0.2` + 当时最新 `vue-tsc@3.4.2`）：TS 7 的 `exports` 不再暴露 `./lib/tsc`，
  `vue-tsc --build` 在 `resolveTscPath` 抛出
  `ERR_PACKAGE_PATH_NOT_EXPORTED: Package subpath './lib/tsc' is not defined by "exports"`，
  `build` 随之失败；同时 `pnpm peers check` 报 `@volar/typescript@2.4.33` /
  `@volar/language-service@2.4.33` 要求 `typescript <7`。`vue-tsc` 的 `peerDependencies`
  只写 `>=5.0.0`，不能据它判断兼容性。
- 执行 `vp update -L`；若 `package.json` 的 `typescript` 变成 7.x，立即
  `pnpm add -D typescript@6.0.3 --save-exact`。禁止 `overrides` 锁版本；验证通过前不提交。
- `pnpm peers check` 必须无警告。`@vee-validate/zod` 的 `zod ^3.24.0` peer 声明是已知滞后：
  项目 zod 4 是 3 的超集，1026 个单测含真实表单集成已实证兼容；保留
  `pnpm-workspace.yaml` 的 `peerDependencyRules.allowedVersions.zod: '^4.4.3'`，不改不删。
- 禁止降级 zod 到 3.x（14 个文件使用 `z.iso.datetime()`/`z.email()`/`z.uuid()`/`z.url()` 等 v4 API）。
  其他 peer 警告先查该包最新 peer 声明与运行时兼容性，再更新依赖或用 allowedVersions；不确定时停下问用户。
- pnpm 内置 24h `minimumReleaseAge` 默认不得绕过；Renovate 必须配置自己的
  `minimumReleaseAge`/`internalChecksFilter`，窗口未满前不开 PR。只有 owner 明确批准提前采纳时，
  才在 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 追加**精确的 `package@version`** 条目
  并写 rationale 注释；禁止全局开关、通配符或整包排除。
- 门禁全绿：`pnpm peers check`、`pnpm type-check`、`pnpm build`、`pnpm test:unit --run`、`pnpm lint`。
  `git diff` 核对：只出现预期依赖升级，`typescript` 字段不得出现在 diff 中，`pnpm-workspace.yaml` 不得被改动。
- 提交 `chore(deps): …`（subject ≤72 字符），非 AI 内容 cherry-pick 到 master；不改版本号；
  `memory-bank/` 记忆更新单独提交，不混入代码提交。
- TS 7 仅在 `vue-tsc` 与 `@volar/typescript` 发布 TS7 兼容版本（以
  `pnpm view @volar/typescript@latest peerDependencies` 不再限制 `<7` 且
  `vue-tsc --build` 可解析 tsc 为准），且升级后 peers/type-check/build/全量单测全绿时才允许；
  否则一律保持 6.0.3。

## 5. 测试、度量与质量门

- 单测/组件测用 Vitest；E2E 用 Playwright；核心链路至少覆盖登录、设备管理、API Key；
  生产构建也要跑关键 E2E。
- 状态机/并发/重试/权限/路由守卫/缓存一致性等高风险逻辑：先写有限状态模型与安全/活性不变量（TLA+/TLC，或 property-based/model-based tests），把模型反例先落成测试；TLA+ 只覆盖模型，不声称覆盖真实无限路径；不适用时说明原因并给性质测试/穷举边界。
- 断言必须能红：写完破坏实现看是否变红；不要断言代码从不写出的属性；不要 mock 掉正被怀疑的那一层。
- 故障时长决定采样粒度：采样必须细于故障持续范围；观察器回调在帧末，手势要细到单帧；
  视口要覆盖会改变事件顺序的尺寸。
- 分支差距用内容口径（`git diff --stat`），不用 `rev-list --count`；`branch-gap.sh` 依次给祖先关系、
  内容差异、补丁指纹，补丁清单按 AI/非 AI 拆分，只作定位。
- 测试夹具用真实路由/真实形状；同一文案出现在字段标签与校验消息时，定位器用 `role="alert"`，
  避免严格模式命中两个元素。
- 像素测量同时记录元素标识、`box-sizing`、四边框、`offsetWidth`/`clientWidth`、`offsetParent` 与未变换
  布局跨度；先确认包含块，标签与数据同源，基线钉在确定性状态；探针用完即删；跨域 iframe 不参与整页长截图。
- 门禁（以 CI 实际执行的为准）：`pnpm exec vp lint .`、`pnpm exec vp fmt --check <全部产品路径>`、
  `pnpm type-check`（= `vue-tsc --build`）、`pnpm test:unit`、`pnpm build`（含 bundle 预算）、
  `pnpm test:e2e`、`pnpm check:i18n`；
  本地可用 `vp check`（= fmt + lint + type-check）跑同一件事，但 CI 不跑它：`vp check` 不带路径参数会扫全仓，
  含 `skills/`、`memory-bank/` 等 AI 目录（按 `scripts/check-master-clean.mjs` 永不入 master，格式不是产品责任），
  且它的 type 步是 tsrs type-aware lint，不能替代 `vue-tsc --build` 的 SFC 模板类型检查；
  CI 必须看本次 run，失败/取消都不是绿；本地绿不等于 CI 绿。
- **重型本地门禁与用户共用 CPU**：`pnpm test:lighthouse`（4 profile × 3 次运行，含 puppeteer Chrome）、
  `pnpm test:unit`、`pnpm test:e2e`、`pnpm build`、`pnpm type-check` 属重型。本地运行要用 `nice -n 10`
  起步，同一时刻只跑一个重型门禁，不并行派多个重型 lane；发现残留的重型进程立即停。评审验证 Lighthouse
  门禁变更时，优先用便宜证据（从 `@lhci/cli` 的 package.json 做 `require.resolve` 证明解析到的 lighthouse
  版本、npm tarball 对比、配置 diff、`pnpm peers check`），除非实现证据有缺口，不本地重跑完整 Lighthouse。
- 时间/日期结论必须取自系统时钟（`date -u` / JS `Date`），不得凭记忆；讨论门禁/窗口时同时写
  UTC 与本地时间以及剩余小时数。
- **状态陈述必须当场回源（硬规则）**：关于 CI / PR / release / 队列的任何状态陈述，说话前必须重新查询
  （`gh run view <id> --json status,conclusion`、`gh pr view`、`gh pr checks`、`curl release.json`），
  不得复述旧工具输出；引用查询时间戳（UTC）与 run/PR id。
- **禁止用 `gh run watch` / `--watch` 判断 CI 状态（硬规则）**：`--watch` 的输出不可靠，不能作为
  「绿了/红了」的依据。等待 CI 一律用有界轮询：`gh run view <id> --json status,conclusion,headSha`
  直到 `status == completed`，再看 `conclusion == success`；检查 `headSha` 是目标提交。
- **master 阶段交付 PR 合并后**：立即取合并后的 master push run
  （`gh run list --branch master --limit 1 --json databaseId,headSha,status,conclusion`），
  然后对有界轮询该 run id 后再交给发布 lane；不等待已合并 PR 的 PR-run checks；lane 只接收具体
  run id，不接收「等 CI 绿」轮询；报完成后再当场回源复查一次并立即推进。
- 用户报告的状态（如「CI 已通过」）立即回源核实并更正记录，不得用缓存输出争辩。
- 性能/可访问性：首屏 chunk ≤200KB gzip；Lighthouse LCP <2.5s、CLS <0.1、INP <200ms、可访问性 ≥90；
  预算超限即红，报告随 PR 保存。
- IDE/SonarLint 报的问题：能进 oxlint 的先进并用探针证明能拦；进不去的明说拦不住，
  不假装覆盖；不为覆盖规则引入重型依赖。

## 6. 生产发布与可观测性

- 前端静态产物归 ctt-web 发布流程所有；后端不得代发、覆盖或手工拷贝前端产物。生产交接以 ctt-web#2 与 P7.2 为准。
- 发布从 clean checkout 构建：不可变目录 `releases/<version>-<sha>`、原子 symlink `current`、
  edge/nginx 指向该目录、旧 release 至少保留 1 个；发布脚本禁覆盖正在服务的目录。
- 合并 master 阶段交付 PR 并完成版本号提升后，在确切 master commit 上创建 annotated tag
  `v<package.json version>` 并推送；tag 推送自动经 Jenkins 部署生产，生产验证通过后才创建同名
  GitHub Release（含 deployed commit、release id 与验证结果）；tag/Release 不可变，禁止移动、删除或复用
  已发布 tag；tag 必须指向部署的构建，不得指向其后仅 CI/文档的 master commit。
- **硬规则：ctt-web 是公开仓库，禁止使用 self-hosted GitHub Actions runner。** 部署 workflow 只在
  GitHub-hosted runner 上运行，且只调用 Jenkins；构建、发布与生产访问由 Jenkins 一次性 helper 完成。
- `master` 是稳定发布分支；单条活跃线不建长期 `release/<major>.<minor>` 分支（只增分叉、无独立
  发布身份）；仅当同时维护旧版本线（hotfix/backport）时才建发布分支，且发布同样在该分支打 tag。
- 生产发布条件：P7.2/P7.7 计划、回滚命令、明确授权、可回滚上一版本；发布后检查版本、
  静态资源 200、控制台与关键页面。
- 回滚只切 symlink，5 分钟内完成；旧资源仍可服务；runbook 可被另一人照做。
- 安全头/CSP 由 edge/nginx 下发（含 `frame-ancestors`）；hCaptcha sitekey 走环境注入；
  生产密钥、DSN、token 不入仓库、不进前端 bundle。
- 可观测性：Sentry/等价服务通过 `VITE_SENTRY_DSN` 注入，release 用 `package.json` 版本 + commit，
  上传 source map，对邮箱/token/cookie scrub；未配置 DSN 时 no-op，不报错。
- 不伪造生产证据：本地 dev、mock、后端转述都不能代替生产验收；没有证据的项保持未完成并写清阻塞点。

## 7. Agent 边界与资源清理

- 审查/调查类子任务严格只读：禁 `--fix`、禁格式化、禁写文件；验证只用只读检查。
- 用过的资源必须关；持续服务后台静默启动、日志单独输出；收尾跑
  `bash ~/.omp/packages/session-discipline/tools/sweep.sh` 与 `check-knowledge.sh`，空输出才算干净；
  汇报只用一句散文交代结果，不贴原始输出。
- 只杀自己启动的进程：启动时记 PID；禁按端口/名字 `pkill`/`killall`；归属不明就留着并报告。
- **浏览器任务必须按下面七条执行，违反任一条视为任务未完成**：
  1. 先选工具：`opencli`（站点/CLI 任务）、`magpie-browser` MCP（操作用户当前浏览器）、
     `browser-use`/`browser-harness`（脚本化自动化）、`chrome-devtools`（仅调试或无头静态检查）；
     选之前先读对应 skill。
  2. 必须使用用户正在使用的浏览器与真实 profile；禁 Incognito、Guest、全新空 profile，
     也禁用独立窗口代替。
  3. 自己开的 tab 必须进专用 group，命名 `Magpie · <task>`；工具不支持分组就换支持分组的工具，
     不得以“工具不支持”为由开独立窗口。
  4. 只操作自己的 tab；禁导航、复用、刷新或关闭用户的 tab。
  5. 结束无论成败都清理：关闭自己的 tab、移除空 group、停掉自己启动的 daemon/自动化/无头进程。
  6. 清理后重新列 tabs，确认回到 baseline；没回到就继续清，不能直接结束。
  7. 最终回复必须写明：用的什么工具、baseline 数量、关了哪些 tab、停了哪些进程、是否还有残留。
- **允许主动打开站点并做验收操作**：打开页面、在自己开的 tab 里点击、输入非敏感文本、导航到测试页，
  这些是默认动作，不必先问。用能分组的工具在专用 `Magpie · <task>` group 里开，不开无痕、不接管
  用户 tab、用完清理。禁止 `open -a <browser> <url>` 这类在用户浏览器里凭空开 tab 且不进 group。
- **只有这些必须交给用户本人**：密码、OTP/验证码、Passkey/生物验证（Touch ID 等）、账号控制台里的
  授权与危险确认、支付或不可逆操作的最后确认。需要时给最小步骤与选项，不索要凭据。
- **其余一律自己做**：注册第三方账号（OAuth 点击授权）、点同意/点继续、导入仓库、生成 token、改设置、
  填表、点导航——凡是"握鼠标点几下"能完成、且浏览器里已有登录态或走 OAuth 点击通过的，全部由 AI
  用 `magpie-browser` 完成；不得把这些列为"需要你做的事"。问用户之前先自问：这一步真的需要密码、
  生物验证、OTP 或不可逆确认吗？不是就自己做完。
- **能自己验证的就自己验证**：`computer`（整机桌面控制）、截图、读图、`chrome-devtools` 与无头浏览器
  都是可用手段。要看页面效果、确认渲染、复查交互、读错误截图，自己截自己看，不要交给用户。
- 浏览器：MCP/自动化拉起的 Chrome 用独立 profile，收尾按 `--user-data-dir` 找 PID 关闭；
  先杀进程、再删 profile，否则活着的 Chrome 会重建目录；汇报「已清干净」必须附 PID 清单；
  **不得关闭 Docker Desktop、用户容器或用户自己的浏览器标签**；用户标签只用不接管、不误关。
- **宿主 sudo 只走现有 `ctt-sudo-ops:0.0` tmux 会话/pane**：用 `sudo -n -v` 每 600 秒刷新当前 pane；
  每轮检查 `tmux display-message -p -t "$TMUX_PANE" '#{pane_dead}'`；pane 关闭或 guard 失败即停止；
  禁止全局 NOPASSWD。宿主级静态发布/edge 操作也走这条通道，不另起 sudo 会话；验证
  `sudo -n -v && echo SUDO_OK`。
- worktree、临时文件、测试 profile 用完即清；`git worktree list` 只留运行中任务。
- 同一问题解决 2 次以上，沉淀为技能或领域规则；技能先列同类再选。

## 8. 规则维护

- 新规则写入最接近的执行段落，不再新增 `Rxx` 编号，也不保留历史编号映射。
- 规则变更同轮更新 `memory-bank/domains/ai-workflow/meta.md` 的核对基线，并在变更说明里写清影响面。
- 规则与实现冲突时，以代码和用户当场明确指令为准；记忆与计划只能作为待验证线索。
- 删除规则前先确认没有被其他记忆/计划/技能引用；有引用则先迁移到新章节。

## 9. 工具链

- 使用 Vite+ 的 `vp`：`vp install`（拉取后先跑）、`vp check`、`vp test`、`vp build`；
  项目脚本仍以 `package.json` 为准，必要时 `vp run <script>`。
- 工具链文档在 `node_modules/vite-plus/docs`；工具行为异常先跑 `vp env doctor` 并附输出再求助。
