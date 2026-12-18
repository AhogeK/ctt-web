# 2026-12-18 ai-workflow practices trim — edit/lint probing notes

Moved verbatim from `memory-bank/domains/ai-workflow/practices.md` to make room for the
2026-12-18 hook-single-path and CPU-discipline rules. Pointers remain in `practices.md`.

## When an edit tool corrupts a file

Symptom: the file stops parsing, duplicate blocks appear, or a boundary line is echoed twice. The
usual origin is **shell/Python string replacement**, which reports success while writing
valid-looking nonsense (a `[, EMAIL]` sparse array; `{…}` rewritten as `[…]`).

1. Stop patching. Re-read the whole file.
2. Damaged beyond a single hunk → **rewrite the file in one `write`** with the complete intent.
3. Re-run the full verification — a silent structural change is what tests are for.
4. For template-heavy files, prefer one whole-file write over many hunks in the first place.

## Proving a lint rule is actually enabled

`vp lint` runs with `--fix`, so a newly added rule can appear to do nothing: it silently rewrites the
file instead of reporting. Two checks, in this order:

1. **Read-only path proves it is registered** — `vp lint <path>` on a deliberately violating file
   must print the rule by name and exit 1 (a misnamed rule is accepted silently, so no output means
   the name or plugin is wrong).
2. **Fix path proves it is wired into the normal flow** — after `vp lint`, the file is corrected.

Both were needed for `vitest/prefer-to-have-length`: `--fix` reported nothing at all, which looked like "the rule
is not working" until the assertion turned out to be already rewritten.
