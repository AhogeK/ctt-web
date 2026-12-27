# 2026-12-27 release references trim

Trimmed from `memory-bank/domains/release/references.md` (publish log, 0.80.7–0.80.11)
to make room for the Sentry sourcemap secret-gap record.

## Publish log (archived originals)

- **`0.80.7-1c20684eb8f5`** (2026-12-17) — stage-delivery PR #144 (`1c20684`): retry-safe
  tag-triggered release pipeline; version 0.80.7; entry `/assets/index-CMEX0dZw.js`, `indexSha256
  cfb22be9…029013`. Fourteen releases on disk; rollback predecessor `0.80.5-1de137848f84`; first
  tag-triggered production deploy; production verification PASS. The release job failed to create
  the GitHub Release without repo context (#145), so `v0.80.7` Release was created manually.
- **`0.80.9-197cb0430310`** (2026-12-17T19:08:59.338Z) — stage-delivery PR #155 (`197cb04`)
  delivering PR #154 and the 0.80.8 product tree (#146/#151 localized date picker, #145/#148
  publish Release fix, #147/#149 first-visit locale tests, #150 vue ecosystem updates): Jenkins
  `docker build`/helper on `--network host` for the MTU 1400/1500 mismatch (#153); version 0.80.9;
  entry `/assets/index-DLvfceph.js`, `indexSha256 96ab4858…438407`. Fifteen releases on disk;
  rollback predecessor `0.80.7-1c20684eb8f5`; production verification PASS. First tag-triggered
  deploy whose GitHub Release was created automatically (`v0.80.9`).
- **`0.80.10-c433f0b9d4a1`** (2026-12-18T17:42:24.392Z) — stage-delivery PR #165 (`c433f0b9`)
  delivering #156–#161, #163 pnpm 12.30.1, #164 `@sentry/*` 11.28.0, `8ef20bb` pnpm docs and
  `08062b4` §3.8; version 0.80.10; entry `/assets/index-BxCVMBwW.js`, `indexSha256 86872558…546e14`.
  Sixteen releases on disk; rollback predecessor `0.80.9-197cb0430310`; production verification PASS.
  First publish attempt failed on SSH egress IP change (`183.152.142.171` → `115.209.175.7`); only
  `from=` in `authorized_keys` was updated (key unchanged, backup `authorized_keys.bak-1797615632`),
  rerun succeeded (Jenkins build #11, publish run 50351188349 attempt 2). `ipify` answered
  212.87.194.248 (another path, not the terminal fact). Annotated tag `v0.80.10` and GitHub Release
  `v0.80.10` (not draft/prerelease). **Known fragility:** `from=` remains a single dynamic IP.
- **`0.80.11-8bc6da566c7b`** (2026-12-19T23:05:38.763Z) — stage-delivery PR #171 (`8bc6da5`)
  delivering #162/#166/#167; version 0.80.11; entry `/assets/index-DWtISw3e.js`, `indexSha256
  5bbb6c95…2b610d`. Seventeen releases on disk; rollback predecessor `0.80.10-c433f0b9d4a1`;
  production verification PASS. First publish attempt failed after Jenkins container rebuild by
  `docker_start.sh` (lost `--group-add` → `docker.sock` permission denied; eth0 MTU back to 1500);
  temporary `setfacl -m g:1000:rw /var/run/docker.sock` + `nsenter` MTU 1400, then
  `gh run rerun 50550962381 --failed` succeeded (Jenkins build #13). No Docker/container restart.
  Startup script `/home/ahogek/jenkins/docker_start.sh` hardened 2026-12-20 (backup
  `.bak-20261220-070909`): dynamic `--group-add` (gid 999) + idempotent MTU-1400 helper. The running
  container keeps old params until next rebuild, so ACL/MTU remain manually set for now.
