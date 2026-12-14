#!/usr/bin/env node
/**
 * Runs the Lighthouse gate: every profile in `lighthouserc.cjs` (two viewports × two colour
 * schemes), then the assertions.
 *
 * LHCI 0.17 takes one settings object per `collect` invocation, so the profiles run as separate
 * collections into the same `.lighthouseci/` directory. Each profile's runs then move into
 * `.lighthouseci/<profile>/` and are asserted there, because `lhci assert` aggregates runs by final
 * URL only: with three runs per URL, four profiles' LHRs of `/` in one directory would share a
 * single median, and the desktop profiles would outvote the mobile ones. See `lighthouserc.cjs` for
 * why TBT asserts on the median and everything else on the worst run.
 *
 * The directory is cleared once, up front.
 *
 * Build first — the server serves `dist/`:
 *
 *     pnpm build-only
 *     pnpm test:lighthouse
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const config = require(join(root, 'lighthouserc.cjs'))
const lhci = require.resolve('@lhci/cli/src/cli.js')
const configPath = 'lighthouserc.cjs'
const resultsDir = join(root, '.lighthouseci')
/** One run writes `lhr-<id>.json` and `lhr-<id>.html`; both belong to the same profile. */
const REPORT_FILE = /^lhr-.*\.(?:json|html)$/
const LHR_FILE = /^lhr-.*\.json$/

/** Runs one LHCI command and returns its exit status; the caller decides whether that is fatal. */
function run(args, env = {}) {
  const result = spawnSync(process.execPath, [lhci, ...args], {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })
  return result.status ?? 1
}

/** Names of the report files currently in `.lighthouseci/`, before any split. */
function collectedFiles() {
  return existsSync(resultsDir) ? readdirSync(resultsDir).filter((file) => REPORT_FILE.test(file)) : []
}

if (!existsSync(join(root, 'dist/index.html'))) {
  console.error('No dist/index.html — run `pnpm build-only` before the Lighthouse gate.')
  process.exit(1)
}

rmSync(resultsDir, { recursive: true, force: true })

/** The LHRs each profile produced, oldest run first, plus the directory they were moved into. */
const collected = []

for (const profile of config.profiles) {
  const before = new Set(collectedFiles())
  process.stdout.write(`\nCollecting ${profile.name} (${profile.viewport}, ${profile.scheme})\n`)
  const status = run(['collect', `--config=${configPath}`, '--additive'], { LH_PROFILE: profile.name })
  if (status !== 0) process.exit(status)

  // New files only: LHCI names every run's report `lhr-<id>.json` / `.html`, so this also works
  // when a previous profile's files are still present. The HTML moves with the JSON, so each
  // profile directory is a complete report set and the uploaded artifact has one layout.
  const files = collectedFiles().filter((file) => !before.has(file))
  const dir = join(resultsDir, profile.name)
  mkdirSync(dir, { recursive: true })
  for (const file of files) renameSync(join(resultsDir, file), join(dir, file))

  collected.push({
    profile,
    dir,
    lhrs: files
      .filter((file) => LHR_FILE.test(file))
      .map((file) => JSON.parse(readFileSync(join(dir, file), 'utf8')))
      .sort((a, b) => a.fetchTime.localeCompare(b.fetchTime)),
  })
}

/** Path an LHR was requested at or finally displayed at, without the fixture server's origin. */
const pathOf = (url) => new URL(url).pathname
const auditedPath = (lhr) => pathOf(lhr.requestedUrl)
const displayedPath = (lhr) => pathOf(lhr.finalDisplayedUrl)

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`
const audit = (lhr, id) => lhr.audits[id]?.numericValue ?? 0
const accessibilityScore = (lhr) => (lhr.categories.accessibility?.score ?? 0) * 100

/** Same rule as LHCI's `median`: the middle value, averaging the two middles on an even count. */
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor((sorted.length - 1) / 2)
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle] + sorted[middle + 1]) / 2
}

/**
 * Print what was collected, one line per run and one `gate` line per profile and URL — the numbers
 * the assertions will decide on, computed the way the assertions compute them. Printed even when
 * they fail, which is exactly when they are needed.
 */
process.stdout.write('\nMeasured (LCP / CLS / TBT / accessibility score):\n')
for (const { profile, lhrs } of collected) {
  for (const url of config.urls) {
    const requested = pathOf(url)
    const runs = lhrs.filter((lhr) => auditedPath(lhr) === requested)
    if (runs.length === 0) continue

    const landed = displayedPath(runs[0])
    const path = landed === requested ? `audited ${requested}` : `audited ${requested} → landed ${landed}`
    process.stdout.write(`  ${profile.name.padEnd(13)}  ${path}\n`)

    for (const lhr of runs) {
      process.stdout.write(
        `    LCP ${seconds(audit(lhr, 'largest-contentful-paint'))}  CLS ${audit(lhr, 'cumulative-layout-shift').toFixed(3)}` +
          `  TBT ${Math.round(audit(lhr, 'total-blocking-time'))} ms  a11y ${Math.round(accessibilityScore(lhr))}\n`,
      )
    }

    // TBT asserts on the median of these runs; everything else on the worst one.
    const lcp = runs.map((lhr) => audit(lhr, 'largest-contentful-paint'))
    const cls = runs.map((lhr) => audit(lhr, 'cumulative-layout-shift'))
    const tbt = runs.map((lhr) => audit(lhr, 'total-blocking-time'))
    const a11y = runs.map(accessibilityScore)
    process.stdout.write(
      `    gate: TBT median ${Math.round(median(tbt))} ms · LCP max ${seconds(Math.max(...lcp))}` +
        ` · CLS max ${Math.max(...cls).toFixed(3)} · a11y min ${Math.round(Math.min(...a11y))}\n`,
    )
  }
}

/*
 * A redirected audit is not a passing audit.
 *
 * When the seeded session goes stale (or a route guard starts bouncing signed-out visitors), the
 * guarded pages land on `/auth/login`, whose numbers sail under every threshold — the gate would
 * report a healthy dashboard while nothing rendered it. The requested path is what the gate promises
 * to cover, so any mismatch fails closed.
 */
const redirected = collected.flatMap(({ lhrs }) => lhrs).filter((lhr) => auditedPath(lhr) !== displayedPath(lhr))
if (redirected.length > 0) {
  console.error('\nA page did not stay on the audited path — the session seed or a route guard is broken:')
  for (const lhr of redirected) {
    console.error(`  requested ${auditedPath(lhr)} → landed ${displayedPath(lhr)}`)
  }
  process.exit(1)
}

let failed = false
for (const { profile, dir } of collected) {
  process.stdout.write(`\nAsserting ${profile.name}\n`)
  if (run(['assert', `--config=${configPath}`, `--lhr=${dir}`]) !== 0) failed = true
}
if (failed) process.exit(1)
