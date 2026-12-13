#!/usr/bin/env node
/**
 * Fails when the JavaScript the production build makes the browser fetch before the app mounts
 * exceeds its budget.
 *
 * That set starts with `dist/index.html`: the classic pre-paint script, the module entry, and every
 * `modulepreload` link. It also includes the non-default locale catalogue `initI18n` awaits before
 * mount — a dynamic import no preload link names, but one a visitor on that locale waits for.
 * Lazy route chunks are not counted: they are the result of splitting, not a cost paid on the
 * first paint.
 */
import { gzipSync } from 'node:zlib'
import { readdir, readFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Initial JavaScript, gzipped. Raise it only with a measured reason. */
const BUDGET_KB = 200

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = join(root, 'dist')

let indexHtml
try {
  indexHtml = await readFile(join(distDir, 'index.html'), 'utf8')
} catch {
  console.error(`Cannot read ${join(distDir, 'index.html')} — run \`pnpm build-only\` first.`)
  process.exit(1)
}

/** Every local script the document pulls in up front, in document order. */
const scripts = [...indexHtml.matchAll(/<script[^>]*\ssrc="([^"]+\.js)"/gi)].map((match) => match[1])
/** Every module the document preloads alongside the entry, independent of attribute order. */
const preloads = [...indexHtml.matchAll(/<link\b[^>]*>/gi)]
  .map((match) => match[0])
  .filter((tag) => /\srel="modulepreload"/i.test(tag))
  .map((tag) => /\shref="([^"]+\.js)"/i.exec(tag)?.[1])
  .filter((file) => file !== undefined)
const initialFiles = [...new Set([...scripts, ...preloads])].map((file) => file.replace(/^\.?\//, ''))

if (initialFiles.length === 0) {
  console.error('No scripts found in dist/index.html — did the build emit an entry?')
  process.exit(1)
}

/**
 * Catalogue stems `initI18n` loads on demand. `main.ts` awaits the visitor's catalogue before it
 * mounts, so that chunk belongs to the first-paint payload even though no preload link names it.
 * The stems come from the loader map in `src/i18n/index.ts`, not from a fixed `zh-CN` name, so a
 * renamed locale keeps being counted. A loader shape this script no longer understands is an error:
 * silently treating the catalogue as not awaited would undercount the gate.
 */
const awaitedStems = await (async () => {
  let source
  try {
    source = await readFile(join(root, 'src/i18n/index.ts'), 'utf8')
  } catch {
    console.error(
      'Cannot read src/i18n/index.ts to find the awaited locale catalogues. ' +
        'If the i18n entry moved, update scripts/check-bundle-budget.mjs.',
    )
    process.exit(1)
  }
  const stems = [...source.matchAll(/import\(\s*['"`]\.\/locales\/([^'"`]+)['"`]\s*\)/g)].map((match) => match[1])
  if (stems.length === 0) {
    console.error(
      "No dynamic locale catalogue found in src/i18n/index.ts (expected `import('./locales/<code>')`). " +
        'The loader changed: update scripts/check-bundle-budget.mjs so the awaited catalogue is counted.',
    )
    process.exit(1)
  }
  return [...new Set(stems)]
})()

const assetsDir = join(distDir, 'assets')
let assetNames
try {
  assetNames = await readdir(assetsDir)
} catch {
  console.error(`Cannot read ${assetsDir} — run \`pnpm build-only\` first.`)
  process.exit(1)
}

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/**
 * Attribute each chunk to its longest matching stem. Stems can prefix one another — `zh` and
 * `zh-CN` both match `zh-CN-*.js` — and the specific catalogue is the longer one. Counting the
 * chunk under both would double its bytes; two equally long owners are ambiguous, so fail closed.
 */
const ownerByFile = new Map()
for (const stem of awaitedStems) {
  const pattern = new RegExp(`^${escapeRegExp(stem)}-[^/]+\\.js$`)
  for (const file of assetNames) {
    if (!pattern.test(file)) continue
    const stems = ownerByFile.get(file) ?? []
    stems.push(stem)
    ownerByFile.set(file, stems)
  }
}

const ownersByFile = new Map()
for (const [file, stems] of ownerByFile) {
  const longest = Math.max(...stems.map((stem) => stem.length))
  const owners = stems.filter((stem) => stem.length === longest)
  if (owners.length > 1) {
    console.error(
      `dist/assets/${file} matches the locale catalogues ${owners.join(' and ')} equally. ` +
        'scripts/check-bundle-budget.mjs cannot attribute the chunk; update the script.',
    )
    process.exit(1)
  }
  ownersByFile.set(file, owners[0])
}

const ownedStems = new Set(ownersByFile.values())
for (const stem of awaitedStems) {
  if (!ownedStems.has(stem)) {
    console.error(
      `The entry awaits the "${stem}" locale catalogue, but dist/assets has no "${stem}-*.js" chunk. ` +
        'The build dropped it or renamed the chunk: update src/i18n or scripts/check-bundle-budget.mjs so the gate counts it.',
    )
    process.exit(1)
  }
}

const localeFiles = [...ownersByFile.keys()].map((file) => `assets/${file}`)

const files = [
  ...initialFiles.map((file) => ({ file, awaited: false })),
  ...localeFiles.filter((file) => !initialFiles.includes(file)).map((file) => ({ file, awaited: true })),
]

const rows = []
let total = 0
let entrySource = ''
for (const { file, awaited } of files) {
  let bytes
  try {
    bytes = await readFile(join(distDir, file))
  } catch {
    console.error(`${file} was expected, but the build did not emit it.`)
    process.exit(1)
  }
  if (!awaited) entrySource += bytes.toString('utf8')
  const gzip = gzipSync(bytes, { level: 9 }).length
  total += gzip
  rows.push({ file, raw: bytes.length, gzip, awaited })
}

// The chunk must be something the entry actually imports on demand. A file that merely looks like a
// locale catalogue (a stale build, a rename the entry no longer references) is not first-paint cost.
const dynamicImports = [...entrySource.matchAll(/import\(\s*["'`]([^"'`]+)["'`]\s*\)/g)].map((match) => match[1])
for (const row of rows.filter((row) => row.awaited)) {
  const basename = row.file.replace('assets/', '')
  if (!dynamicImports.some((specifier) => specifier.endsWith(basename))) {
    console.error(
      `${row.file} exists, but the entry does not dynamically import it. ` +
        'The catalogue is no longer awaited before mount: update scripts/check-bundle-budget.mjs.',
    )
    process.exit(1)
  }
}

rows.sort((a, b) => b.gzip - a.gzip)
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`

console.log(`Initial JavaScript, gzipped (budget ${BUDGET_KB} kB, ${rows.length} files):`)
for (const row of rows) {
  const reason = row.awaited ? '  (awaited locale catalogue)' : ''
  console.log(`  ${kb(row.gzip).padStart(9)}  ${kb(row.raw).padStart(9)} raw  ${row.file}${reason}`)
}
console.log(`  ${kb(total).padStart(9)}  ${'total'.padStart(9)}`)

if (total > BUDGET_KB * 1024) {
  console.error(`\nOver budget by ${kb(total - BUDGET_KB * 1024)}.`)
  process.exit(1)
}

console.log(`\nWithin budget by ${kb(BUDGET_KB * 1024 - total)}.`)
