#!/usr/bin/env node
/**
 * check-privacy-parity — keeps the privacy notice honest about browser storage.
 *
 * The notice (`src/features/legal/content/privacy-{en,zh}.ts`) is hand-written prose in two
 * languages that claims to list everything this site stores. Three things can go wrong, and this
 * check fails on each:
 *
 *  1. A key the source writes is missing from a table — the notice understates what is stored.
 *  2. A `localStorage`/`sessionStorage` row has no writer in the source — the notice promises
 *     something the site no longer does. Cookie rows are exempt: the server sets those, so the
 *     frontend never writes them.
 *  3. The two languages drift — a reader of one language gets a different story.
 *
 * The unit test (`src/features/legal/content/__tests__/privacy-parity.test.ts`) enforces the same
 * invariants inside Vitest; this script is the plain-`node` entry point for CI and for a quick run
 * from the repo root. Both share `./privacy-keys.ts`, so the extraction heuristics cannot drift.
 *
 * Usage: `node scripts/check-privacy-parity.mjs` (exit code 1 on any violation).
 * Node 22.18+ — the range `vite-plus` requires — both strips the imported TypeScript and provides
 * `module.registerHooks`.
 */
import { readdir, readFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { splitListedName, storageKeysWritten, unbackedStorageKeys } from './privacy-keys.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(root, 'src')
const CONTENT = join(SRC, 'features', 'legal', 'content')

/**
 * The notice modules read `import.meta.env.VITE_OPERATOR_CONTACT`, which Vite replaces at build
 * time. Node has no `import.meta.env`, so this synchronous hook rewrites that one expression before
 * the module is evaluated. Nothing else in the file is touched — the tables are read as written.
 */
registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context)
    if (url.endsWith('.ts') && result.source) {
      result.source = String(result.source).replaceAll('import.meta.env', '(globalThis.__VITE_ENV__ ??= {})')
    }
    return result
  },
})

/** Every source file the build compiles, as text. */
async function collectSources(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      await collectSources(full, out)
      continue
    }
    if (!/\.(ts|vue)$/.test(entry.name)) continue
    out.push({ path: relative(root, full), text: await readFile(full, 'utf8') })
  }
  return out
}

function sameList(a, b) {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

function describe(items) {
  return items.map((item) => `"${item.name}" (${item.kind})`).join(', ') || '(none)'
}

const loadNotice = async (name) => (await import(pathToFileURL(join(CONTENT, name)).href)).privacyContent
const [en, zh] = await Promise.all([loadNotice('privacy-en.ts'), loadNotice('privacy-zh.ts')])

const problems = []

if (
  !sameList(
    en.storage.map((item) => item.name),
    zh.storage.map((item) => item.name),
  )
) {
  problems.push(`storage tables differ:\n    en: ${describe(en.storage)}\n    zh: ${describe(zh.storage)}`)
}
if (
  !sameList(
    en.storage.map((item) => item.essential),
    zh.storage.map((item) => item.essential),
  )
) {
  problems.push('the two languages disagree on which storage entries need consent')
}

const written = storageKeysWritten(await collectSources(SRC))
const listedIn = (content) => new Set(content.storage.flatMap((item) => splitListedName(item.name)))

// Guard against a scan that read nothing: it would make the next check trivially true.
if (written.size <= 5)
  problems.push(`the source scan found only ${written.size} storage keys — the extractor is broken`)

for (const key of written) {
  if (!listedIn(en).has(key)) problems.push(`"${key}" is written by the source but missing from privacy-en.ts`)
  if (!listedIn(zh).has(key)) problems.push(`"${key}" is written by the source but missing from privacy-zh.ts`)
}

// A row's `kind` is not trusted: a browser-storage entry mislabelled `cookie` would exempt itself.
// Only the fixed server-cookie list in `privacy-keys.ts` excuses a name with no frontend writer.
const unbacked = new Set([...unbackedStorageKeys(en.storage, written), ...unbackedStorageKeys(zh.storage, written)])
for (const key of unbacked) {
  problems.push(`"${key}" is listed in the notice but no source file writes it, and it is not a server-set cookie`)
}

if (problems.length > 0) {
  console.error(`check-privacy-parity: ${problems.length} problem(s)`)
  for (const problem of problems) console.error(`  ✗ ${problem}`)
  process.exit(1)
}

console.log(
  `check-privacy-parity: clean (${written.size} keys written, ${en.storage.length} rows in each table, ${listedIn(en).size} names listed)`,
)
