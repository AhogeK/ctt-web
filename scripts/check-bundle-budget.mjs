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
 * Catalogues `main.ts` awaits before mount. English is bundled into the entry, but a visitor whose
 * preference resolves to Chinese waits for the `zh-CN` chunk `initI18n` imports, even though
 * `dist/index.html` never names it.
 */
const assetsDir = join(distDir, 'assets')
let localeFiles
try {
  localeFiles = (await readdir(assetsDir))
    .filter((file) => /^(?:en|zh-CN)-[^/]+\.js$/.test(file))
    .map((file) => `assets/${file}`)
} catch {
  console.error(`Cannot read ${assetsDir} — run \`pnpm build-only\` first.`)
  process.exit(1)
}

const files = [
  ...initialFiles.map((file) => ({ file, awaited: false })),
  ...localeFiles.filter((file) => !initialFiles.includes(file)).map((file) => ({ file, awaited: true })),
]

const rows = []
let total = 0
for (const { file, awaited } of files) {
  let bytes
  try {
    bytes = await readFile(join(distDir, file))
  } catch {
    console.error(`${file} was expected, but the build did not emit it.`)
    process.exit(1)
  }
  const gzip = gzipSync(bytes, { level: 9 }).length
  total += gzip
  rows.push({ file, raw: bytes.length, gzip, awaited })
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
