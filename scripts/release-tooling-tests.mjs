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
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const scriptsDir = dirname(fileURLToPath(import.meta.url))
const releaseScript = join(scriptsDir, 'release.sh')
const rollbackScript = join(scriptsDir, 'rollback.sh')
const publishAccessScript = join(scriptsDir, 'publish-access.sh')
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

const fakeSsh = `#!/usr/bin/env bash
set -eu
while [ $# -gt 0 ]; do
  case "$1" in
    -i|-o|-p|-l) shift 2 ;;
    -*) shift ;;
    *) break ;;
  esac
done
[ $# -ge 2 ] || { echo "fake ssh: missing host or command" >&2; exit 2; }
host=$1
shift
[ "$host" = "ctt-deploy@206.237.13.41" ] || { echo "fake ssh: unexpected host $host" >&2; exit 2; }
cmd="$*"
if [ -n "\${FAKE_SSH_FAIL_ON:-}" ] && [[ "$cmd" == *"$FAKE_SSH_FAIL_ON"* ]]; then
  if [ -n "\${FAKE_SSH_PARTIAL_DIR:-}" ]; then
    mkdir -p "$FAKE_SSH_PARTIAL_DIR"
    printf 'partial\\n' > "$FAKE_SSH_PARTIAL_DIR/index.html"
  fi
  echo "fake ssh: injected failure" >&2
  exit 1
fi
if [ -n "\${FAKE_SSH_RUN_THEN_FAIL_ON:-}" ] && [[ "$cmd" == *"$FAKE_SSH_RUN_THEN_FAIL_ON"* ]]; then
  bash -c "$cmd" || true
  echo "fake ssh: executed then failed" >&2
  exit 1
fi
exec bash -c "$cmd"
`

// macOS mv has no -T; the access host is Linux and publish-access relies on it for the atomic flip.
const fakeMv = `#!/usr/bin/env node
const { renameSync } = require('node:fs')
const { spawnSync } = require('node:child_process')
const args = process.argv.slice(2)
if (args[0] === '-T') {
  const rest = args.slice(1)[0] === '--' ? args.slice(2) : args.slice(1)
  if (rest.length !== 2) {
    console.error('fake mv: -T needs exactly two paths')
    process.exit(2)
  }
  renameSync(rest[0], rest[1])
  process.exit(0)
}
const result = spawnSync('/bin/mv', args, { stdio: 'inherit' })
process.exit(result.status ?? 1)
`

const fakeSha256sum = `#!/bin/sh
if [ "$1" = "--" ]; then shift; fi
exec shasum -a 256 "$@"
`

function writeRelease(dir, { version, commit, name, entry, html }) {
  mkdirSync(join(dir, ...entry.split('/').slice(1, -1)), { recursive: true })
  writeFileSync(join(dir, 'index.html'), html)
  writeFileSync(join(dir, ...entry.split('/').slice(1)), 'console.log("bundle")\n')
  writeFileSync(
    join(dir, 'release.json'),
    JSON.stringify(
      {
        version,
        commit,
        release: name,
        entry,
        indexSha256: createHash('sha256').update(html).digest('hex'),
      },
      null,
      2,
    ),
  )
}

function createPublishFixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'ctt-publish-'))
  const staging = join(base, 'staging')
  const access = join(base, 'access')
  const bin = join(base, 'bin')
  mkdirSync(join(staging, 'releases'), { recursive: true })
  mkdirSync(join(access, 'releases'), { recursive: true })
  mkdirSync(bin)

  const version = '1.2.3'
  const commit = 'a'.repeat(40)
  const name = `${version}-${commit.slice(0, 12)}`
  const previousVersion = '1.2.2'
  const previousCommit = 'b'.repeat(40)
  const previousName = `${previousVersion}-${previousCommit.slice(0, 12)}`
  const entry = '/assets/index-test.js'
  const previousEntry = '/assets/index-prev.js'
  const html = '<!doctype html><script type="module" src="/assets/index-test.js"></script>\n'
  const previousHtml =
    '<!doctype html><script type="module" src="/assets/index-prev.js"></script>\n'

  writeRelease(join(staging, 'releases', name), { version, commit, name, entry, html })
  writeRelease(join(staging, 'releases', previousName), {
    version: previousVersion,
    commit: previousCommit,
    name: previousName,
    entry: previousEntry,
    html: previousHtml,
  })
  writeRelease(join(access, 'releases', previousName), {
    version: previousVersion,
    commit: previousCommit,
    name: previousName,
    entry: previousEntry,
    html: previousHtml,
  })
  symlinkSync(`releases/${name}`, join(staging, 'current'))
  symlinkSync(`releases/${previousName}`, join(access, 'current'))

  const ssh = join(bin, 'ssh')
  writeFileSync(ssh, fakeSsh)
  chmodSync(ssh, 0o755)
  const mv = join(bin, 'mv')
  writeFileSync(mv, fakeMv)
  chmodSync(mv, 0o755)
  const sha256sum = join(bin, 'sha256sum')
  writeFileSync(sha256sum, fakeSha256sum)
  chmodSync(sha256sum, 0o755)

  const sshKey = join(base, 'id_ed25519')
  const knownHosts = join(base, 'known_hosts')
  writeFileSync(sshKey, 'fake key\n')
  chmodSync(sshKey, 0o600)
  writeFileSync(knownHosts, 'dogyun-hk ssh-ed25519 AAAA\n')

  t.after(() => rmSync(base, { recursive: true, force: true }))
  return {
    base,
    staging,
    access,
    bin,
    name,
    previousName,
    version,
    commit,
    entry,
    sshKey,
    knownHosts,
    env: { ...process.env, PATH: `${bin}:${process.env.PATH ?? ''}` },
  }
}

function startAccessServer(t, fixture, { failNewHeaders = false } = {}) {
  const requests = []
  const securityHeaders = {
    'Content-Security-Policy': "default-src 'self'",
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000',
    'Permissions-Policy': 'camera=()',
  }
  const server = createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname
    const rel = readlinkSync(join(fixture.access, 'current'))
    const serving = rel.replace(/^releases\//, '')
    requests.push({ path: pathname, serving })
    const dir = join(fixture.access, rel)
    const file =
      pathname === '/' ? 'index.html' : pathname === '/release.json' ? 'release.json' : pathname.slice(1)
    const target = join(dir, file)
    if (!target.startsWith(dir) || !existsSync(target)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('not found')
      return
    }
    const headers = { ...securityHeaders }
    if (failNewHeaders && serving === fixture.name) delete headers['Permissions-Policy']
    headers['Content-Type'] = file.endsWith('.js')
      ? 'application/javascript'
      : file.endsWith('.json')
        ? 'application/json'
        : 'text/html'
    res.writeHead(200, headers)
    res.end(readFileSync(target))
  })
  t.after(() => new Promise((resolve) => server.close(resolve)))
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ baseUrl: `http://127.0.0.1:${server.address().port}`, requests })
    })
  })
}

function runPublishAccess(fixture, baseUrl, extraEnv = {}, extraArgs = []) {
  return new Promise((resolve) => {
    const child = spawn(
      'bash',
      [
        publishAccessScript,
        '--release-root',
        fixture.staging,
        '--version',
        fixture.version,
        '--commit',
        fixture.commit,
        '--access-host',
        'ctt-deploy@206.237.13.41',
        '--access-root',
        fixture.access,
        '--base-url',
        baseUrl,
        '--ssh-key',
        fixture.sshKey,
        '--known-hosts',
        fixture.knownHosts,
        ...extraArgs,
      ],
      { env: { ...fixture.env, ...extraEnv } },
    )
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (data) => {
      stdout += data
    })
    child.stderr.on('data', (data) => {
      stderr += data
    })
    child.on('close', (status, signal) => resolve({ status, signal, stdout, stderr }))
  })
}

void test('publish-access transports, flips and verifies a release', async (t) => {
  const fixture = createPublishFixture(t)
  const { baseUrl, requests } = await startAccessServer(t, fixture)

  const result = await runPublishAccess(fixture, baseUrl)
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, new RegExp(`published ${fixture.name} to ctt-deploy@206\\.237\\.13\\.41`))
  assert.equal(readlinkSync(join(fixture.access, 'current')), `releases/${fixture.name}`)
  assert.ok(existsSync(join(fixture.access, 'releases', fixture.name, 'index.html')))
  assert.ok(existsSync(join(fixture.access, 'releases', fixture.name, 'assets', 'index-test.js')))
  assert.ok(existsSync(join(fixture.access, 'releases', fixture.previousName)))
  assert.equal(readlinkSync(join(fixture.staging, 'current')), `releases/${fixture.name}`)
  assert.deepEqual(
    readdirSync(fixture.access).filter((entry) => entry.startsWith('.current.')),
    [],
  )
  assert.ok(requests.some((request) => request.path === '/release.json' && request.serving === fixture.name))
})

void test('publish-access removes a partial transport and restores staging current on pre-flip failure', async (t) => {
  const fixture = createPublishFixture(t)
  const { baseUrl } = await startAccessServer(t, fixture)
  const partialDir = join(fixture.access, 'releases', fixture.name)

  const result = await runPublishAccess(fixture, baseUrl, {
    FAKE_SSH_FAIL_ON: 'tar -C',
    FAKE_SSH_PARTIAL_DIR: partialDir,
  })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /transport .* failed/)
  assert.equal(readlinkSync(join(fixture.access, 'current')), `releases/${fixture.previousName}`)
  assert.ok(!existsSync(partialDir), 'the partial remote release directory must be removed')
  assert.equal(readlinkSync(join(fixture.staging, 'current')), `releases/${fixture.previousName}`)
})

void test('publish-access rolls production back and verifies the previous release on post-flip failure', async (t) => {
  const fixture = createPublishFixture(t)
  const { baseUrl, requests } = await startAccessServer(t, fixture, { failNewHeaders: true })

  const result = await runPublishAccess(fixture, baseUrl)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /rolling back to releases\//)
  assert.match(result.stderr, /rolled back production current to releases\//)
  assert.equal(readlinkSync(join(fixture.access, 'current')), `releases/${fixture.previousName}`)
  assert.ok(existsSync(join(fixture.access, 'releases', fixture.name, 'index.html')))
  assert.ok(
    requests.some((request) => request.path === '/release.json' && request.serving === fixture.name),
    'the new release must have been checked before rollback',
  )
  const last = requests[requests.length - 1]
  assert.equal(last.path, '/release.json')
  assert.equal(last.serving, fixture.previousName)
})

void test('publish-access restores staging current on an early validation failure', async (t) => {
  const fixture = createPublishFixture(t)
  const { baseUrl } = await startAccessServer(t, fixture)

  const result = await runPublishAccess(fixture, baseUrl, {}, ['--version', '9.9.9'])
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /staged version '1\.2\.3' does not match expected '9\.9\.9'/)
  assert.equal(readlinkSync(join(fixture.staging, 'current')), `releases/${fixture.previousName}`)
  assert.equal(readlinkSync(join(fixture.access, 'current')), `releases/${fixture.previousName}`)
})

void test('publish-access keeps a release that current points at after an ambiguous flip failure', async (t) => {
  const fixture = createPublishFixture(t)
  const { baseUrl } = await startAccessServer(t, fixture)

  const result = await runPublishAccess(fixture, baseUrl, {
    FAKE_SSH_RUN_THEN_FAIL_ON: 'mv -T',
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stderr, /current now points at/)
  assert.equal(readlinkSync(join(fixture.access, 'current')), `releases/${fixture.name}`)
  assert.ok(existsSync(join(fixture.access, 'releases', fixture.name, 'index.html')))
  assert.equal(readlinkSync(join(fixture.staging, 'current')), `releases/${fixture.name}`)
})

void test('release pipeline passes the helper without stdin and handles Jenkins location URLs', () => {
  const repoRoot = join(scriptsDir, '..')
  const jenkinsfile = readFileSync(join(repoRoot, 'Jenkinsfile'), 'utf8')

  assert.doesNotMatch(
    jenkinsfile,
    /\bbash\s+-s\b/,
    'Jenkinsfile must not feed the helper script through stdin',
  )
  assert.match(jenkinsfile, /bash -c "\$helper_script" <\/dev\/null/)

  // The Jenkins host NIC is MTU 1400 while Docker's default bridge is 1500; both the helper image
  // build and the helper container must use the host network stack or apt/git stall on large packets.
  const buildCommand = /^docker build[^\n]*/m.exec(jenkinsfile)?.[0] ?? ''
  assert.match(
    buildCommand,
    /(?:^|\s)--network[= ]host(?:\s|$)/,
    'Jenkinsfile docker build must pass --network host for the MTU 1400 host NIC',
  )
  const runCommand = /^docker run[^\n]*/m.exec(jenkinsfile)?.[0] ?? ''
  assert.match(
    runCommand,
    /(?:^|\s)--network[= ]host(?:\s|$)/,
    'Jenkinsfile docker run helper container must pass --network host for the MTU 1400 host NIC',
  )

  const helperMatch = /cat <<'HELPER_SCRIPT'\n([\s\S]*?)\nHELPER_SCRIPT\n\)/.exec(jenkinsfile)
  assert.ok(helperMatch, 'Jenkinsfile must define the helper script heredoc')
  const helper = helperMatch[1]
  assert.match(helper, /^exec <\/dev\/null$/m)
  const releaseCall = helper.indexOf('scripts/release.sh')
  const publishCall = helper.indexOf('scripts/publish-access.sh')
  assert.ok(releaseCall >= 0, 'helper must call release.sh')
  assert.ok(publishCall > releaseCall, 'helper must call publish-access.sh after release.sh')
  assert.match(helper, /--release-root \/srv\/ctt-web/)
  assert.match(helper, /removing unpublished leftover staging release/)
  assert.match(helper, /rm -rf -- "\$release_dir"/)
  assert.match(helper, /already live in production/)

  const publish = readFileSync(join(repoRoot, '.github/workflows/publish.yml'), 'utf8')
  assert.match(publish, /normalize_jenkins_url\(\)/)
  assert.match(publish, /http:\/\/\*\)/)
  assert.match(publish, /url="https:\/\/\$rest"/)
  assert.match(publish, /--location --max-redirs 5 --proto-redir =https/)
  assert.match(publish, /queue\/item\/\[0-9\]/)
  assert.match(publish, /require_jenkins_url/)
  assert.match(publish, /expected '\$base_host'/)
  assert.match(publish, /job\/ctt-web-prod\/\[0-9\]/)
})

function extractBashFunction(source, name) {
  const lines = source.split('\n')
  const start = lines.findIndex((line) => line.trim() === `${name}() {`)
  assert.ok(start >= 0, `publish.yml must define ${name}`)
  const indent = lines[start].match(/^\s*/)[0]
  const body = []
  for (let index = start; index < lines.length; index += 1) {
    body.push(lines[index].slice(indent.length))
    if (index > start && lines[index] === `${indent}}`) {
      return body.join('\n')
    }
  }
  throw new Error(`unterminated bash function ${name}`)
}

void test('publish workflow pins normalized Jenkins URLs to the JENKINS_URL host', () => {
  const publish = readFileSync(join(scriptsDir, '..', '.github', 'workflows', 'publish.yml'), 'utf8')
  const functions = ['jenkins_url_host', 'normalize_jenkins_url', 'require_jenkins_url']
    .map((name) => extractBashFunction(publish, name))
    .join('\n')
  const queuePattern = '^https?://[^[:space:]]+/queue/item/[0-9]+/?$'
  const buildPattern = '^https?://[^[:space:]]+/job/ctt-web-prod/[0-9]+/?$'

  const normalize = (base, url) =>
    spawnSync(
      'bash',
      [
        '-c',
        `set -euo pipefail\n${functions}\nbase=$1\nnormalize_jenkins_url "$2"\n`,
        '--',
        base,
        url,
      ],
      { encoding: 'utf8' },
    )

  const guard = (base, url, pattern) =>
    spawnSync(
      'bash',
      [
        '-c',
        `set -euo pipefail\n${functions}\nbase=$1\nbase_host="$(jenkins_url_host "$base")"\nrequire_jenkins_url "$2" "$3" "queue item"\n`,
        '--',
        base,
        url,
        pattern,
      ],
      { encoding: 'utf8' },
    )

  const normalized = normalize('https://jenkins.ahogek.com', 'http://jenkins.ahogek.com/queue/item/190/')
  assert.equal(normalized.status, 0, normalized.stderr)
  assert.equal(normalized.stdout, 'https://jenkins.ahogek.com/queue/item/190/')

  const relative = normalize('https://jenkins.ahogek.com', '/queue/item/5/')
  assert.equal(relative.status, 0, relative.stderr)
  assert.equal(relative.stdout, 'https://jenkins.ahogek.com/queue/item/5/')

  const sameHost = guard(
    'https://Jenkins.Ahogek.com',
    'https://jenkins.ahogek.com:443/queue/item/190/',
    queuePattern,
  )
  assert.equal(sameHost.status, 0, sameHost.stderr)

  const foreign = guard(
    'https://jenkins.ahogek.com',
    'https://evil.example/queue/item/190/',
    queuePattern,
  )
  assert.notEqual(foreign.status, 0, 'a foreign-host Jenkins Location must be rejected')
  assert.match(foreign.stderr, /on host 'evil\.example', expected 'jenkins\.ahogek\.com'/)

  const wrongPort = guard(
    'https://jenkins.ahogek.com',
    'https://jenkins.ahogek.com:8443/queue/item/190/',
    queuePattern,
  )
  assert.notEqual(wrongPort.status, 0, 'a Jenkins URL with the wrong port must be rejected')

  const sameBuildHost = guard(
    'https://jenkins.ahogek.com',
    'https://jenkins.ahogek.com/job/ctt-web-prod/7/',
    buildPattern,
  )
  assert.equal(sameBuildHost.status, 0, sameBuildHost.stderr)

  const foreignBuild = guard(
    'https://jenkins.ahogek.com',
    'https://evil.example/job/ctt-web-prod/7/',
    buildPattern,
  )
  assert.notEqual(foreignBuild.status, 0, 'a foreign-host Jenkins build URL must be rejected')
})

const fakeGh = `#!/bin/sh
set -eu
printf '%s\\n' "$*" >> "$FAKE_GH_LOG"
args="$*"
repo=
expect_repo=0
for arg in "$@"; do
  if [ "$expect_repo" = 1 ]; then
    repo=$arg
    expect_repo=0
  elif [ "$arg" = -R ] || [ "$arg" = --repo ]; then
    expect_repo=1
  fi
done
if [ -z "\${GH_REPO:-}" ] && [ -z "$repo" ]; then
  echo "failed to run git: fatal: not a git repository (or any of the parent directories): .git" >&2
  exit 1
fi
case "$args" in
  "release view "*)
    if [ "\${FAKE_GH_RELEASE_EXISTS:-0}" = 1 ]; then
      exit 0
    fi
    exit 1
    ;;
  "release create "*)
    exit 0
    ;;
  *)
    echo "fake gh: unexpected command $args" >&2
    exit 1
    ;;
esac
`

function readReleaseStep() {
  const publish = readFileSync(
    join(scriptsDir, '..', '.github', 'workflows', 'publish.yml'),
    'utf8',
  )
  const lines = publish.split('\n')
  const start = lines.findIndex((line) => line.trim() === '- name: Create GitHub Release')
  assert.ok(start >= 0, 'publish.yml must define the Create GitHub Release step')
  const indent = lines[start].match(/^\s*/)[0]
  let end = lines.length
  for (let index = start + 1; index < lines.length; index += 1) {
    if (lines[index].startsWith(`${indent}- name:`)) {
      end = index
      break
    }
  }
  const block = lines.slice(start, end)
  const runIndex = block.findIndex((line) => line.trim() === 'run: |')
  assert.ok(runIndex >= 0, 'Create GitHub Release step must define a run script')
  const runIndent = block[runIndex].match(/^\s*/)[0].length + 2
  const script = []
  for (let index = runIndex + 1; index < block.length; index += 1) {
    const line = block[index]
    if (line.trim() !== '' && line.match(/^\s*/)[0].length < runIndent) break
    script.push(line.slice(Math.min(runIndent, line.length)))
  }
  const envStart = block.findIndex((line) => line.trim() === 'env:')
  assert.ok(envStart >= 0 && envStart < runIndex, 'Create GitHub Release step must define env')
  const envIndent = block[envStart].match(/^\s*/)[0].length + 2
  const env = {}
  for (let index = envStart + 1; index < runIndex; index += 1) {
    const match = /^(\s*)([A-Z0-9_]+):\s*(.*)$/.exec(block[index])
    if (!match || match[1].length !== envIndent) continue
    env[match[2]] = match[3].trim()
  }
  return { script: script.join('\n'), env }
}

function resolveReleaseStepEnv(env) {
  const substitutions = {
    '${{ github.token }}': 'test-token',
    '${{ github.repository }}': 'AhogeK/ctt-web',
    '${{ github.ref_name }}': 'v0.80.7',
    '${{ github.sha }}': '0123456789abcdef0123456789abcdef01234567',
    '${{ steps.verify.outputs.release }}': '0.80.7-0123456789ab',
    '${{ steps.verify.outputs.entry }}': '/assets/index-test.js',
    '${{ steps.verify.outputs.index_sha }}': 'a'.repeat(64),
  }
  const resolved = {}
  for (const [key, value] of Object.entries(env)) {
    let replaced = value
    for (const [expression, replacement] of Object.entries(substitutions)) {
      replaced = replaced.replaceAll(expression, replacement)
    }
    assert.doesNotMatch(replaced, /\$\{\{/, `${key} has an unresolved workflow expression`)
    resolved[key] = replaced
  }
  return resolved
}

function runReleaseStep(t, { releaseExists, envOverrides = {} }) {
  const base = mkdtempSync(join(tmpdir(), 'ctt-release-gh-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const bin = join(base, 'bin')
  const work = join(base, 'work')
  mkdirSync(bin)
  mkdirSync(work)
  writeFileSync(join(bin, 'gh'), fakeGh)
  chmodSync(join(bin, 'gh'), 0o755)
  const log = join(base, 'gh.log')
  const { script, env } = readReleaseStep()
  const resolved = resolveReleaseStepEnv(env)
  const childEnv = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH ?? ''}`,
    FAKE_GH_LOG: log,
    FAKE_GH_RELEASE_EXISTS: releaseExists ? '1' : '0',
    ...resolved,
  }
  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) delete childEnv[key]
    else childEnv[key] = value
  }
  const result = spawnSync('bash', ['-c', script], {
    cwd: work,
    env: childEnv,
    encoding: 'utf8',
  })
  const calls = existsSync(log)
    ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean)
    : []
  return { result, calls, env, resolved, script }
}

void test('publish release step supplies repository context without a checkout and creates the release', (t) => {
  const { result, calls, env, resolved, script } = runReleaseStep(t, { releaseExists: false })

  const usesRepoFlag = /\bgh\s+release\s+(?:view|create)\b[^\n]*(?:\s-R(?:\s|=)|\s--repo(?:\s|=))/.test(
    script,
  )
  assert.ok(
    env.GH_REPO !== undefined || usesRepoFlag,
    'release step must set GH_REPO or pass -R/--repo to gh release commands',
  )
  if (env.GH_REPO !== undefined) {
    assert.equal(resolved.GH_REPO, 'AhogeK/ctt-web')
  }
  assert.equal(result.status, 0, result.stderr)
  assert.ok(
    calls.some((call) => call.startsWith('release view v0.80.7')),
    'must check whether the release already exists',
  )
  assert.ok(
    calls.some((call) => call.startsWith('release create v0.80.7 ')),
    'must create the release for the tag',
  )
  assert.ok(
    calls.some((call) => /(^|\s)--verify-tag(\s|$)/.test(call)),
    'release create must still verify the tag',
  )
})

void test('publish release step treats an already-published release as success', (t) => {
  const { result, calls } = runReleaseStep(t, { releaseExists: true })

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /already exists/)
  assert.ok(calls.some((call) => call.startsWith('release view v0.80.7')))
  assert.ok(
    !calls.some((call) => call.startsWith('release create ')),
    'an existing release must not be recreated',
  )
})
