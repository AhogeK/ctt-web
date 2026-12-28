# 2026-12-28 release practices trim

裁剪自 `memory-bank/domains/release/practices.md`，为「发布记录表的补齐节奏」这条规则腾出空间
（AGENTS §1.1、R24：知识文件上限 200 行）。下面是逐字原文。

这些条目在别处仍有落点：主机与路径 → `references.md`；版本与门禁 → `techContext.md`；事故的现行做法
→ `practices.md` §10（启动脚本已固化 docker.sock 组权限与 MTU 1400）。本归档只是保底副本。

## §2 nginx vhost

- Pre-cutover backup — `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775`.

## §6 Traps paid for

- **Assuming a staging root from the runbook** — the real one is `/srv/ctt-web`;
  `/srv/ctt-web-staging` never existed on the build host. `docs/release.md` now names the real path
  in every command, and the memory baseline records it once.
- **Assuming a build-host checkout and an `ssh` route** — neither exists. `rsync`/`ssh` from the
  build host to `dogyun-hk` cannot work; clone `origin/master` at the target commit (run
  `check-master-clean.mjs` before building) and stream the release directory with `tar` from a
  workstation that reaches both hosts.

## §7 Error reporting (Sentry)

- The SDK is opt-in: `VITE_SENTRY_DSN` is read at build time; with no DSN there is no SDK chunk and no
  request. Release identity is `<package version>+<short sha>`; source maps upload only on a master push
  with all three upload secrets (`SENTRY_AUTH_TOKEN`/`SENTRY_ORG`/`SENTRY_PROJECT`); a missing one
  silently skips upload; see `references.md`. Verified on 0.80.18 (CI 52125499753). PR builds skip.

## §10 Jenkins host network and MTU

- **Rebuild also resets `docker.sock` access (0.80.11 incident, 2026-12-19).** At 05:23 CST the
  Jenkins container was rebuilt by `docker_start.sh`, which did not pass `--group-add <host docker
  gid>`; inside, jenkins uid 1000 got `permission denied` on `/var/run/docker.sock`, and `eth0` came
  back at MTU 1500. Temporary recovery (no Docker/container restart): `setfacl -m g:1000:rw
  /var/run/docker.sock` plus `nsenter -t <jenkins pid> -n ip link set dev eth0 mtu 1400`, then rerun
  the failed publish run (build #13 SUCCESS).

## §11 Deploy SSH egress pin (`authorized_keys` `from=`)

- **#162 merged 2026-12-19T22:04:47Z** (`e322c60`): `@lhci/cli` 0.18.0 makes the Lighthouse gate
  actually run lighthouse 13.9.0 (CI LHR: TBT max 79ms, LCP 1.48s, CLS 0.006, a11y 92). #166
  Playwright 1.66.1 (Chromium rev 1260, e2e 224 passed), #167 vue 3.5.48/vue-router 5.7.6 (landing
  e2e 40 passed). #169 vue-query 5.108.9 and #170 vite-plus 1.11.1 merged develop after 0.80.11,
  then reached master via stage-delivery PR #172 and shipped in `0.80.12-9fff17017e7f`.
