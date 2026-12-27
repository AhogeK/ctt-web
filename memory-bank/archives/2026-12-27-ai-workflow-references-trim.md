# Archive: ai-workflow/references.md trim (2026-12-27)

原文保留：从 `memory-bank/domains/ai-workflow/references.md` 裁剪出的两段浏览器取证语料。

裁剪原因：该文件保持 ≤200 行（AGENTS §1.1、R24）。两段的**结论**仍留在本文件与
`scenarios.md` S8/S14、`practices.md` 的 Resource hygiene 段；这里是命令与判别细节。

## Headless Chrome (verification)

Launch pattern used throughout this project:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --remote-debugging-port=<port> --user-data-dir=/tmp/<profile> \
  --no-first-run --no-default-browser-check --headless=new about:blank
```

- Record the PID; on teardown match the command line against `<profile>`, then stop it.
- Each profile directory is scratch — delete it after use.
- Theme switching requires CDP media emulation (see `dashboard-visualization/practices.md`).

## Driving the browser on this machine: the infobar facts (2026-09-24)

- "CDP attach causes `Chrome is being controlled by automated test software`" — **Wrong** ✗ — attaching an external
  debugger does not show that bar. It appears **only** when Chrome is **launched with `--enable-automation`**
  (Chromium source), and ChromeDriver can force that flag back even with `excludeSwitches` configured.
- "`"<tool>" started debugging this browser`" — A **different** bar ✗ — different wording, different trigger (an
  extension/debugger session on that tab). Do not conflate the two.
- Reliable policy — **Tools must not launch their own Chrome**; only connect to an instance the user started
  themselves (external debugger). That is the only reliable way to never see the bar.
- Closing it without CDP — macOS GUI scripting works and needs no debug session: `osascript` → `System Events` →
  walk `windows` → `groups` → find the static text containing `automated test software` → click the button whose
  description is `Close`. Requires Accessibility permission for the host (verified granted on this machine
  2026-09-24; the call returned `not found`, i.e. no live bar).
- Discriminator when someone reports "the bar is still there" — Ask them to **click the ×**: if it disappears it is
  a live infobar ✓; if nothing happens or it scales with an image, they are looking at a **screenshot** ✗ — no
  process work needed.
- Never do — Kill or relaunch the user's **daily** Chrome PID to "clear" the bar — its launch args have no
  automation flag, so it is the wrong target ✗.

**Two mistakes that cost this session** ✗: (a) inventing a "tab-attached infobar" explanation for a bar whose
wording is the `--enable-automation` one; (b) treating a **window title** as evidence — the title read was the
**conversation page** that was discussing the bar, not the bar itself. Accessibility/window text is page content:
it can be about the bug rather than being the bug.
