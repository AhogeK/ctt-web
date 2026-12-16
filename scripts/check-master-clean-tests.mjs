/**
 * Exercises scripts/check-master-clean.mjs against throwaway repositories: a clean tree passes, a
 * tree carrying any agent-only path fails and names it, and an unreadable ref fails as an error
 * rather than as a pass. The runner is node:test, wired into `test:unit`.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-master-clean.mjs')

const AGENT_ONLY_PATHS = [
  'memory-bank',
  'AGENTS.md',
  'DESIGN.md',
  '.plans',
  '.omp',
  '.agents',
  'skills',
  '.claude',
  '.opencode',
  'SKILL_GRAPH.md',
  'skills-lock.json',
]

function git(repo, ...args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
}

/** A repository whose current commit has one file per agent-only path plus product code. */
function createRepo(t, { agentPaths = [] } = {}) {
  const repo = mkdtempSync(join(tmpdir(), 'ctt-master-clean-'))
  execFileSync('git', ['init', '-q', repo])
  git(repo, 'config', 'user.email', 'master-clean-test@example.invalid')
  git(repo, 'config', 'user.name', 'Master Clean Test')

  mkdirSync(join(repo, 'src'))
  writeFileSync(join(repo, 'src', 'main.ts'), 'export {}\n')
  mkdirSync(join(repo, 'docs'))
  writeFileSync(join(repo, 'docs', 'release.md'), '# Release\n')

  for (const path of agentPaths) {
    const target = join(repo, path)
    if (path.endsWith('.md') || path.endsWith('.json')) {
      writeFileSync(target, '{}\n')
    } else {
      mkdirSync(target, { recursive: true })
      writeFileSync(join(target, 'README.md'), '# Agent content\n')
    }
  }

  git(repo, 'add', '-A')
  git(repo, 'commit', '-q', '-m', 'fixture')

  t.after(() => rmSync(repo, { recursive: true, force: true }))
  return repo
}

function run(repo, ref) {
  return spawnSync(process.execPath, ref === undefined ? [script] : [script, ref], { cwd: repo, encoding: 'utf8' })
}

void test('a tree with product code only exits 0', (t) => {
  const repo = createRepo(t)
  const result = run(repo, 'HEAD')
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /carries product code only/)
})

void test('every agent-only path is named and exits 1', (t) => {
  const repo = createRepo(t, { agentPaths: AGENT_ONLY_PATHS })
  const result = run(repo, 'HEAD')
  assert.equal(result.status, 1)
  for (const path of AGENT_ONLY_PATHS) assert.match(result.stderr, new RegExp(`- ${path.replace('.', '\\.')}$`, 'm'))
})

void test('a partial leak still fails', (t) => {
  const repo = createRepo(t, { agentPaths: ['AGENTS.md', '.opencode'] })
  const result = run(repo, 'HEAD')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /- AGENTS\.md$/m)
  assert.match(result.stderr, /- \.opencode$/m)
  assert.doesNotMatch(result.stderr, /- skills$/m)
})

void test('the default ref is origin/master', (t) => {
  const repo = createRepo(t, { agentPaths: ['.claude'] })
  git(repo, 'update-ref', 'refs/remotes/origin/master', git(repo, 'rev-parse', 'HEAD'))
  const result = run(repo)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /origin\/master carries agent-only paths/)
  assert.match(result.stderr, /- \.claude$/m)
})

void test('an absolute path through a symlink still runs the check', (t) => {
  const repo = createRepo(t, { agentPaths: ['skills'] })
  const linkRoot = mkdtempSync(join(tmpdir(), 'ctt-master-clean-link-'))
  t.after(() => rmSync(linkRoot, { recursive: true, force: true }))

  const linkedRepo = join(linkRoot, 'repo')
  symlinkSync(dirname(dirname(script)), linkedRepo, 'dir')

  const result = spawnSync(process.execPath, [join(linkedRepo, 'scripts', 'check-master-clean.mjs'), 'HEAD'], {
    cwd: repo,
    encoding: 'utf8',
  })
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /- skills$/m)
})

void test('an unreadable ref exits 2 instead of passing', (t) => {
  const repo = createRepo(t)
  const result = run(repo, 'origin/does-not-exist')
  assert.equal(result.status, 2, result.stderr)
  assert.match(result.stderr, /cannot read the tree of "origin\/does-not-exist"/)
})

void test('a ref starting with a dash is rejected instead of being parsed as a git option', (t) => {
  const repo = createRepo(t)
  const result = run(repo, '--help')
  assert.equal(result.status, 2, result.stderr)
  assert.match(result.stderr, /cannot read the tree of "--help": refusing a ref that starts with "-"/)
  assert.doesNotMatch(result.stdout, /carries product code only/)
})

void test('refs with git tree-ish or shell-like syntax are rejected before git runs', (t) => {
  const repo = createRepo(t)
  const unsafeRefs = ['HEAD:src/main.ts', 'HEAD~1', 'HEAD^', 'refs/heads/a b', 'HEAD;id', 'a..b', 'refs/@{1}']
  for (const ref of unsafeRefs) {
    const result = run(repo, ref)
    assert.equal(result.status, 2, `${ref}: ${result.stderr}`)
    assert.match(result.stderr, /cannot read the tree of .*: refusing a ref with unsafe characters or shape/)
    assert.doesNotMatch(result.stdout, /carries product code only/)
  }
})

void test('a ref ending in slash, dot or .lock is rejected', (t) => {
  const repo = createRepo(t)
  for (const ref of ['origin/', 'HEAD.', 'HEAD.lock', 'origin//master']) {
    const result = run(repo, ref)
    assert.equal(result.status, 2, `${ref}: ${result.stderr}`)
    assert.match(result.stderr, /refusing a ref with unsafe characters or shape/)
  }
})
