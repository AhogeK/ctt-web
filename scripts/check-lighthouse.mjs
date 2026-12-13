#!/usr/bin/env node
/**
 * Runs the Lighthouse gate: every profile in `lighthouserc.cjs` (two viewports × two colour
 * schemes), then the assertions.
 *
 * LHCI 0.17 takes one settings object per `collect` invocation, so the profiles run as separate
 * collections into the same `.lighthouseci/` directory, and one `assert` pass checks them together.
 * `--additive` keeps earlier profiles' runs; the directory is cleared once, up front.
 *
 * Build first — the server serves `dist/`:
 *
 *     pnpm build-only
 *     pnpm test:lighthouse
 */
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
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

function run(args, env = {}) {
  const result = spawnSync(process.execPath, [lhci, ...args], {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

if (!existsSync(join(root, 'dist/index.html'))) {
  console.error('No dist/index.html — run `pnpm build-only` before the Lighthouse gate.')
  process.exit(1)
}

rmSync(resultsDir, { recursive: true, force: true })

for (const profile of config.profiles) {
  process.stdout.write(`\nCollecting ${profile.name} (${profile.viewport}, ${profile.scheme})\n`)
  run(['collect', `--config=${configPath}`, '--additive'], { LH_PROFILE: profile.name })
}

/**
 * Print what was collected, in collection order, so the numbers can be quoted — including when the
 * assertions below fail, which is exactly when they are needed.
 */
const lhrs = readdirSync(resultsDir)
  .filter((file) => /^lhr-.*\.json$/.test(file))
  .map((file) => JSON.parse(readFileSync(join(resultsDir, file), 'utf8')))
  .sort((a, b) => a.fetchTime.localeCompare(b.fetchTime))

/** Path an LHR was requested at or finally displayed at, without the fixture server's origin. */
const pathOf = (url) => new URL(url).pathname
const auditedPath = (lhr) => pathOf(lhr.requestedUrl)
const displayedPath = (lhr) => pathOf(lhr.finalDisplayedUrl)

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`
process.stdout.write('\nMeasured (LCP / CLS / TBT / accessibility score):\n')
for (const [index, lhr] of lhrs.entries()) {
  const profile = config.profiles[Math.floor(index / config.urls.length)]
  const audit = (id) => lhr.audits[id]?.numericValue
  const score = lhr.categories.accessibility?.score
  const requested = auditedPath(lhr)
  const landed = displayedPath(lhr)
  // The landing path is part of the row on purpose: a score that passes on `/auth/login` says
  // nothing about the guarded page that was supposed to render there.
  const path =
    requested === landed ? `audited ${requested}` : `audited ${requested} → landed ${landed}`
  process.stdout.write(
    `  ${(profile?.name ?? 'unknown').padEnd(13)}  ${path}\n` +
      `    LCP ${seconds(audit('largest-contentful-paint') ?? 0)}  CLS ${(audit('cumulative-layout-shift') ?? 0).toFixed(3)}` +
      `  TBT ${Math.round(audit('total-blocking-time') ?? 0)} ms  a11y ${Math.round((score ?? 0) * 100)}\n`,
  )
}

/*
 * A redirected audit is not a passing audit.
 *
 * When the seeded session goes stale (or a route guard starts bouncing signed-out visitors), the
 * guarded pages land on `/auth/login`, whose numbers sail under every threshold — the gate would
 * report a healthy dashboard while nothing rendered it. The requested path is what the gate promises
 * to cover, so any mismatch fails closed.
 */
const redirected = lhrs.filter((lhr) => auditedPath(lhr) !== displayedPath(lhr))
if (redirected.length > 0) {
  console.error('\nA page did not stay on the audited path — the session seed or a route guard is broken:')
  for (const lhr of redirected) {
    console.error(`  requested ${auditedPath(lhr)} → landed ${displayedPath(lhr)}`)
  }
  process.exit(1)
}

run(['assert', `--config=${configPath}`])
