#!/usr/bin/env node
/**
 * check-privacy-parity — keeps the privacy notice honest about browser storage.
 *
 * The notice (`src/features/legal/content/privacy-{en,zh}.ts`) is hand-written prose in two
 * languages that claims to list everything this site stores. Three things can go wrong, and this
 * check fails on each:
 *
 *  1. A key the source writes is missing from a table — the notice understates what is stored.
 *  2. A listed key has no writer in the source — the notice promises something the site no longer
 *     does. Only the fixed server-set cookie list is exempt.
 *  3. The two languages drift — a reader of one language gets a different story.
 *
 * The unit test (`src/features/legal/content/__tests__/privacy-parity.test.ts`) enforces the same
 * invariants inside Vitest; this script is the plain-`node` entry point for CI and for a quick run
 * from the repo root. Both share `./privacy-keys.mjs`, so the extraction heuristics cannot drift.
 *
 * Everything here is plain ESM plus the TypeScript compiler API, which is already a devDependency:
 * no `.ts` entry point, no type stripping, no loader hook. The notice files are parsed rather than
 * imported, because importing them would need the Vite-only `import.meta.env`.
 *
 * Usage: `node scripts/check-privacy-parity.mjs` (exit code 1 on any violation).
 */
import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { splitListedName, storageKeysWritten, unbackedStorageKeys } from './privacy-keys.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(root, 'src')
const CONTENT = join(SRC, 'features', 'legal', 'content')

/** The text of a string literal or a template with no substitutions; `undefined` for anything else. */
function literalText(node) {
  if (!node) return undefined
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    return literalText(node.expression)
  }
  return undefined
}

/**
 * Read one notice's `storage` table with the compiler API.
 *
 * The table is plain object literals, so parsing it is equivalent to importing it for this purpose
 * and does not evaluate the module's `import.meta.env.VITE_OPERATOR_CONTACT`.
 */
async function readStorageTable(file) {
  const text = await readFile(file, 'utf8')
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

  let storage
  const findStorage = (node) => {
    if (storage) return
    if (
      ts.isPropertyAssignment(node) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) &&
      node.name.text === 'storage' &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      storage = node.initializer
      return
    }
    ts.forEachChild(node, findStorage)
  }
  findStorage(source)
  if (!storage) throw new Error(`no storage table found in ${relative(root, file)}`)

  const rows = storage.elements.map((element) => {
    if (!ts.isObjectLiteralExpression(element)) return undefined
    const row = {}
    for (const property of element.properties) {
      if (!ts.isPropertyAssignment(property)) continue
      const name = ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) ? property.name.text : undefined
      if (name === 'name') row.name = literalText(property.initializer)
      if (name === 'kind') row.kind = literalText(property.initializer)
      if (name === 'essential') {
        const kind = property.initializer.kind
        row.essential =
          kind === ts.SyntaxKind.TrueKeyword ? true : kind === ts.SyntaxKind.FalseKeyword ? false : undefined
      }
    }
    return row.name !== undefined && row.kind !== undefined && row.essential !== undefined ? row : undefined
  })

  const valid = rows.filter(Boolean)
  // A partially read table would make every comparison below optimistic.
  if (valid.length !== storage.elements.length || valid.length <= 5) {
    throw new Error(
      `could not read the storage table in ${relative(root, file)} (${valid.length}/${storage.elements.length} rows)`,
    )
  }
  return valid
}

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

let en
let zh
try {
  ;[en, zh] = await Promise.all([
    readStorageTable(join(CONTENT, 'privacy-en.ts')),
    readStorageTable(join(CONTENT, 'privacy-zh.ts')),
  ])
} catch (error) {
  console.error(`check-privacy-parity: ${error.message}`)
  process.exit(1)
}

const problems = []

if (
  !sameList(
    en.map((item) => item.name),
    zh.map((item) => item.name),
  )
) {
  problems.push(`storage tables differ:\n    en: ${describe(en)}\n    zh: ${describe(zh)}`)
}
if (
  !sameList(
    en.map((item) => item.essential),
    zh.map((item) => item.essential),
  )
) {
  problems.push('the two languages disagree on which storage entries need consent')
}

const written = storageKeysWritten(await collectSources(SRC))
const listedIn = (items) => new Set(items.flatMap((item) => splitListedName(item.name)))

// Guard against a scan that read nothing: it would make the next check trivially true.
if (written.size <= 5)
  problems.push(`the source scan found only ${written.size} storage keys — the extractor is broken`)

for (const key of written) {
  if (!listedIn(en).has(key)) problems.push(`"${key}" is written by the source but missing from privacy-en.ts`)
  if (!listedIn(zh).has(key)) problems.push(`"${key}" is written by the source but missing from privacy-zh.ts`)
}

// A row's `kind` is not trusted: a browser-storage entry mislabelled `cookie` would exempt itself.
// Only the fixed server-cookie list in `privacy-keys.mjs` excuses a name with no frontend writer.
const unbacked = new Set([...unbackedStorageKeys(en, written), ...unbackedStorageKeys(zh, written)])
for (const key of unbacked) {
  problems.push(`"${key}" is listed in the notice but no source file writes it, and it is not a server-set cookie`)
}

if (problems.length > 0) {
  console.error(`check-privacy-parity: ${problems.length} problem(s)`)
  for (const problem of problems) console.error(`  ✗ ${problem}`)
  process.exit(1)
}

console.log(
  `check-privacy-parity: clean (${written.size} keys written, ${en.length} rows in each table, ${listedIn(en).size} names listed)`,
)
