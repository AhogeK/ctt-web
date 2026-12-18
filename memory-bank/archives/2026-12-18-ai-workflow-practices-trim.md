# ai-workflow practices trim — 2026-12-18

Verbatim text removed from `memory-bank/domains/ai-workflow/practices.md` on 2026-12-18 to keep it
within the 200-line limit while the 2026-12-18 lessons were added (the gate list that lied, the
checklist count false negative, the two Renovate PR traps). The rules stay in `practices.md`; only the
detail moved here.

## Proving a CSS change is broken: the SFC style sub-request

A stylesheet reached through `<style src>` has **two** URLs: the bare file (`/src/x.css`) and the
sub-request Vite builds for the component (`…?t=1&vue&type=style&index=0&src=true&lang.css`).
**PostCSS only runs on the second** — the bare file and the `.vue` both 200 while the page dies.

```bash
curl -s -o err.html -w '%{http_code}' \
  'http://localhost:5173/src/<path>.css?t=1&vue&type=style&index=0&src=true&lang.css'
grep -oE '"message":"[^"]{0,120}' err.html   # → "X.vue:524:25: Missed semicolon" (real line!)
```

The body carries the PostCSS error with file:line:col; browser-side,
`performance.getEntriesByType('resource').filter(e => e.responseStatus >= 400)` lists the failing URL
after the fact. A 500 here lands the route on the error boundary, so a CSS syntax error masquerades as
a render bug. Trap it already charged: regex-replacing a multi-line declaration swallowed the **next**
declaration into the last value.
