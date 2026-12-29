# 2026-12-29 techContext trim

裁剪自 `memory-bank/techContext.md`，为 #202/#203 依赖核实结论腾出空间
（AGENTS §1.1、R24：知识文件上限 200 行）。下面是逐字原文。

版本真值仍在 `techContext.md` 的 Core Stack / Snapshot 与 `pnpm-lock.yaml`，本归档只是保底副本。

  - **Four Renovate bumps merged 2026-12-18** — #156 `@lucide/vue` 1.94.0 (icon surface unchanged),
    #157 `lighthouse` 13.9.0 (gate now 13.9.0 via #162), #158 `@tanstack/vue-query` 5.108.8, #159
    `vue-tsc` 3.4.3 (`@volar/*` 2.4.34, TS7 peer still unmet); #163 pnpm 12.30.1, #164 `@sentry/*` 11.28.0.

  - **Deploy SSH egress pin（2026-12-18/12-22 两次）** — build host 出口 IP 两次变更，`from=` 已放宽到
    两个观测 `/16` 池 `183.152.0.0/16,115.209.0.0/16`；第三个 `/16` 仍会失败，无堡垒机
    （备份文件名、恢复命令见 `domains/release/practices.md` §11）。
