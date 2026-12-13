#!/usr/bin/env node
/**
 * Exercises scripts/release.sh and scripts/rollback.sh against a throwaway deployment root.
 *
 * Each test gets its own git checkout, its own release root, and a fake `pnpm` on PATH, so the
 * scripts run their real control flow — clean-tree check, HEAD check, staging rename, symlink flip,
 * retention, rollback — without a network install or a production build. The runner is node:test and
 * is wired into `test:unit`; it is not a second test framework.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const scriptsDir = dirname(fileURLToPath(import.meta.url))
const releaseScript = join(scriptsDir, 'release.sh')
const rollbackScript = join(scriptsDir, 'rollback.sh')
const helpers = join(scriptsDir, 'lib', 'releases.sh')

const fakePnpm = `#!/bin/sh
set -eu
printf '%s\\n' "$*" >> "$FAKE_PNPM_LOG"
case "$1" in
  install) ;;
  build)
    mkdir -p dist/assets
    printf '<!doctype html><script type="module" src="/assets/index-test.js"></script>\\n' > dist/index.html
    printf 'console.log("test bundle")\\n' > dist/assets/index-test.js
    ;;
  check:bundle) ;;
  *)
    echo "fake pnpm: unexpected command $1" >&2
    exit 1
    ;;
esac
`

function git(repo, ...args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
}

function createFixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'ctt-release-'))
  const repo = join(base, 'checkout')
  const deploy = join(base, 'deploy')
  const bin = join(base, 'bin')
  mkdirSync(repo)
  mkdirSync(deploy)
  mkdirSync(bin)

  execFileSync('git', ['init', '-q', repo])
  git(repo, 'config', 'user.email', 'release-test@example.invalid')
  git(repo, 'config', 'user.name', 'Release Test')
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ name: 'ctt-web', version: '1.0.0' }, null, 2))
  writeFileSync(join(repo, '.gitignore'), 'dist\n')
  git(repo, 'add', '-A')
  git(repo, 'commit', '-q', '-m', 'initial')

  const pnpm = join(bin, 'pnpm')
  writeFileSync(pnpm, fakePnpm)
  chmodSync(pnpm, 0o755)

  const log = join(base, 'pnpm.log')
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH ?? ''}`, FAKE_PNPM_LOG: log }
  t.after(() => rmSync(base, { recursive: true, force: true }))
  return { base, repo, deploy, bin, log, env }
}

function commitVersion(fixture, version, message) {
  writeFileSync(
    join(fixture.repo, 'package.json'),
    JSON.stringify({ name: 'ctt-web', version }, null, 2),
  )
  git(fixture.repo, 'add', '-A')
  git(fixture.repo, 'commit', '-q', '-m', message)
  return git(fixture.repo, 'rev-parse', 'HEAD')
}

function run(script, args, env = process.env, options = {}) {
  return spawnSync('bash', [script, ...args], { encoding: 'utf8', env, ...options })
}

function releaseArgs(fixture, extra = []) {
  return ['--repo', fixture.repo, '--root', fixture.deploy, ...extra, 'HEAD']
}

function current(fixture) {
  return readlinkSync(join(fixture.deploy, 'current'))
}

function releaseDirs(fixture) {
  return readdirSync(join(fixture.deploy, 'releases'))
    .filter((name) => !name.startsWith('.'))
    .sort()
}

void test('release publishes a complete release and flips current; rollback flips back without rebuilding', (t) => {
  const fixture = createFixture(t)

  const first = run(releaseScript, releaseArgs(fixture), fixture.env)
  assert.equal(first.status, 0, first.stderr)
  const firstRelease = current(fixture)
  assert.match(firstRelease, /^releases\/1\.0\.0-[0-9a-f]{12}$/)
  assert.ok(existsSync(join(fixture.deploy, firstRelease, 'index.html')))
  assert.ok(existsSync(join(fixture.deploy, firstRelease, 'release.json')))
  assert.deepEqual(readdirSync(fixture.deploy).filter((name) => name.startsWith('.')), [])
  assert.match(first.stdout, /^version: 1\.0\.0$/m)
  assert.match(first.stdout, /^readlink current: releases\//m)
  assert.match(first.stdout, /^entry: \/assets\/index-test\.js$/m)

  commitVersion(fixture, '1.0.1', 'second release')
  const second = run(releaseScript, releaseArgs(fixture), fixture.env)
  assert.equal(second.status, 0, second.stderr)
  const secondRelease = current(fixture)
  assert.notEqual(secondRelease, firstRelease)
  assert.ok(existsSync(join(fixture.deploy, firstRelease)), 'previous release must survive')
  assert.deepEqual(readdirSync(fixture.deploy).filter((name) => name.startsWith('.')), [])

  const beforeRollback = releaseDirs(fixture).map((name) => {
    const dir = join(fixture.deploy, 'releases', name)
    return [name, statSync(dir).mtimeMs]
  })
  const gateRuns = existsSync(fixture.log) ? readFileSync(fixture.log, 'utf8').length : 0
  const rollback = run(rollbackScript, ['--root', fixture.deploy, firstRelease.replace(/^releases\//, '')], fixture.env)
  assert.equal(existsSync(fixture.log) ? readFileSync(fixture.log, 'utf8').length : 0, gateRuns, 'rollback must not run pnpm')
  assert.equal(rollback.status, 0, rollback.stderr)
  assert.equal(current(fixture), firstRelease)
  assert.match(rollback.stdout, /^version: 1\.0\.0$/m)
  assert.match(rollback.stdout, /^readlink current: releases\/1\.0\.0-/m)
  assert.deepEqual(
    releaseDirs(fixture).map((name) => [
      name,
      statSync(join(fixture.deploy, 'releases', name)).mtimeMs,
    ]),
    beforeRollback,
    'rollback must not rebuild or touch release directories',
  )

  const previous = run(rollbackScript, ['--root', fixture.deploy, '--previous'], fixture.env)
  assert.equal(previous.status, 0, previous.stderr)
  assert.equal(current(fixture), secondRelease)
  assert.match(previous.stdout, /^version: 1\.0\.1$/m)
})

void test('relative --repo and --root resolve from the invocation directory', (t) => {
  const fixture = createFixture(t)

  const result = run(
    releaseScript,
    ['--repo', 'checkout', '--root', 'deploy', 'HEAD'],
    fixture.env,
    { cwd: fixture.base },
  )
  assert.equal(result.status, 0, result.stderr)
  assert.match(current(fixture), /^releases\/1\.0\.0-[0-9a-f]{12}$/)
  const release = join(fixture.deploy, current(fixture))
  assert.ok(existsSync(join(release, 'index.html')))
  assert.ok(existsSync(join(release, 'release.json')))
})

void test('a second release refuses while the deployment lock exists', (t) => {
  const fixture = createFixture(t)
  mkdirSync(join(fixture.deploy, '.release.lock'))

  const result = run(releaseScript, releaseArgs(fixture), fixture.env)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /another release is in progress/)
  assert.ok(!existsSync(join(fixture.deploy, 'current')))
  assert.ok(!existsSync(fixture.log), 'gates must not run while the lock exists')
  assert.ok(existsSync(join(fixture.deploy, '.release.lock')), 'a foreign lock must be preserved')
})

void test('rollback refuses while the deployment lock exists', (t) => {
  const fixture = createFixture(t)
  assert.equal(run(releaseScript, releaseArgs(fixture), fixture.env).status, 0)
  commitVersion(fixture, '1.0.1', 'second release')
  assert.equal(run(releaseScript, releaseArgs(fixture), fixture.env).status, 0)
  const before = current(fixture)
  mkdirSync(join(fixture.deploy, '.release.lock'))

  const result = run(rollbackScript, ['--root', fixture.deploy, '--previous'], fixture.env)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /another release is in progress/)
  assert.equal(current(fixture), before)
  assert.ok(existsSync(join(fixture.deploy, '.release.lock')), 'a foreign lock must be preserved')
})

void test('rollback refuses "." and ".." instead of escaping releases/', (t) => {
  const fixture = createFixture(t)
  assert.equal(run(releaseScript, releaseArgs(fixture), fixture.env).status, 0)
  const before = current(fixture)
  // The parent of releases/ is the deployment root. An index.html there would satisfy the old
  // completeness check and let `..` point current at the root itself.
  writeFileSync(join(fixture.deploy, 'index.html'), '<!doctype html>\n')

  for (const name of ['..', '.']) {
    const result = run(rollbackScript, ['--root', fixture.deploy, name], fixture.env)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /release name must be a directory name under/)
    assert.equal(current(fixture), before)
  }
})

void test('--keep 1 removes older releases but never the served one', (t) => {
  const fixture = createFixture(t)
  assert.equal(run(releaseScript, releaseArgs(fixture), fixture.env).status, 0)
  const first = current(fixture)

  commitVersion(fixture, '1.0.1', 'second release')
  const second = run(releaseScript, releaseArgs(fixture, ['--keep', '1']), fixture.env)
  assert.equal(second.status, 0, second.stderr)
  assert.equal(releaseDirs(fixture).length, 1)
  assert.equal(current(fixture), `releases/${releaseDirs(fixture)[0]}`)
  assert.ok(existsSync(join(fixture.deploy, current(fixture), 'index.html')))
  assert.ok(!existsSync(join(fixture.deploy, first)), 'the superseded release should be pruned')
  assert.deepEqual(readdirSync(fixture.deploy).filter((name) => name.startsWith('.')), [])
})

void test('retention never deletes the release current points at, even outside the keep window', (t) => {
  const base = mkdtempSync(join(tmpdir(), 'ctt-release-prune-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const releases = join(base, 'releases')
  mkdirSync(releases)
  const names = ['0.0.1-111111111111', '0.0.2-222222222222', '0.0.3-333333333333']
  for (const name of names) mkdirSync(join(releases, name))
  symlinkSync(`releases/${names[0]}`, join(base, 'current'))

  const now = Date.now() / 1000
  utimesSync(join(releases, names[0]), now - 3000, now - 3000)
  utimesSync(join(releases, names[1]), now - 2000, now - 2000)
  utimesSync(join(releases, names[2]), now - 1000, now - 1000)

  const pruned = spawnSync(
    'bash',
    ['-c', 'source "$1" && release_prune "$2" 1', '--', helpers, base],
    { encoding: 'utf8' },
  )
  assert.equal(pruned.status, 0, pruned.stderr)
  assert.ok(existsSync(join(releases, names[0])), 'served release must survive')
  assert.ok(existsSync(join(releases, names[2])), 'newest release is inside the keep window')
  assert.ok(!existsSync(join(releases, names[1])), 'unserved release outside the window is pruned')
  assert.equal(readlinkSync(join(base, 'current')), `releases/${names[0]}`)
})

void test('a dirty checkout is refused before any gate runs', (t) => {
  const fixture = createFixture(t)
  writeFileSync(join(fixture.repo, 'uncommitted.txt'), 'not committed\n')

  const result = run(releaseScript, releaseArgs(fixture), fixture.env)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /working tree at .* is dirty/)
  assert.ok(!existsSync(join(fixture.deploy, 'current')))
  assert.ok(!existsSync(fixture.log), 'no gate may run for a dirty checkout')
})

void test('a HEAD that is not the requested commit is refused', (t) => {
  const fixture = createFixture(t)
  const first = git(fixture.repo, 'rev-parse', 'HEAD')
  commitVersion(fixture, '1.0.1', 'second commit')

  const result = run(
    releaseScript,
    ['--repo', fixture.repo, '--root', fixture.deploy, first],
    fixture.env,
  )
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /HEAD \([0-9a-f]+\) is not the requested ref/)
  assert.ok(!existsSync(join(fixture.deploy, 'current')))
})

const usageFlag = /--[a-z][a-z-]*/g

void test('rollback usage advertises only options the parser accepts', () => {
  const help = run(rollbackScript, ['--help'])
  assert.equal(help.status, 0, help.stderr)
  const flags = [...new Set(help.stdout.match(usageFlag) ?? [])]
  assert.ok(flags.includes('--root'), help.stdout)
  assert.ok(flags.includes('--previous'), help.stdout)

  for (const flag of flags) {
    // An accepted option either consumes the following `--help` as its value or reaches it as the
    // next option, and every path stops before touching a deployment root. A rejected option hits
    // the parser's `--*` branch, so "unknown option" is exactly the usage/parser disagreement.
    const probe = run(rollbackScript, [flag, '--help'])
    assert.doesNotMatch(
      probe.stderr,
      /unknown option/,
      `${flag} is advertised in --help but rejected by the parser`,
    )
  }
})

void test('rollback rejects the release-only --repo flag without touching current', (t) => {
  const fixture = createFixture(t)
  assert.equal(run(releaseScript, releaseArgs(fixture), fixture.env).status, 0)
  commitVersion(fixture, '1.0.1', 'second release')
  assert.equal(run(releaseScript, releaseArgs(fixture), fixture.env).status, 0)
  const before = current(fixture)

  const result = run(
    rollbackScript,
    ['--repo', fixture.repo, '--root', fixture.deploy, '--previous'],
    fixture.env,
  )
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /unknown option: --repo/)
  assert.equal(current(fixture), before)
})

void test('rollback to a missing release exits non-zero with a clear message', (t) => {
  const fixture = createFixture(t)
  assert.equal(run(releaseScript, releaseArgs(fixture), fixture.env).status, 0)
  const before = current(fixture)

  const result = run(rollbackScript, ['--root', fixture.deploy, '9.9.9-deadbeef1234'], fixture.env)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /release '9\.9\.9-deadbeef1234' does not exist/)
  assert.equal(current(fixture), before)
})
