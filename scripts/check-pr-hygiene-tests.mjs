/**
 * Exercises scripts/check-pr-hygiene.mjs: bad Conventional Commit titles, unchecked checklist
 * items, missing body sections and missing assignees fail with actionable messages; compliant pull
 * requests pass; Renovate branches skip only the body/checklist rules; and the CLI reads the event
 * payload or falls back to `gh pr view`. The runner is node:test, wired into `test:unit`.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { checkPrHygiene, REQUIRED_SECTIONS, STALE_PR_DAYS, sweepOpenPrs } from './check-pr-hygiene.mjs'

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-pr-hygiene.mjs')

const compliantBody = `## Summary
- Add the pull request hygiene guard.

## Verification
- pnpm test:unit

## Residual risk
- Low: the guard only reads pull request metadata.

## Checklist
- [x] Lint passes
- [x] Tests pass
- [x] **Fixed roles (process record):** implementer: HardPelican · reviewer: docs-review
`

function compliantPr(overrides = {}) {
  return {
    title: 'Add automated pull request hygiene guard to CI',
    body: compliantBody,
    draft: false,
    head: { ref: 'ci/pr-hygiene-guard' },
    assignees: [{ login: 'octocat' }],
    html_url: 'https://github.com/AhogeK/ctt-web/pull/1',
    ...overrides,
  }
}

function runCli(args, env = {}) {
  const baseEnv = { ...process.env, ...env }
  for (const key of ['GITHUB_EVENT_PATH', 'GH_TOKEN', 'GITHUB_TOKEN']) {
    if (!(key in env)) delete baseEnv[key]
  }
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: baseEnv })
}

void test('a compliant pull request passes', () => {
  assert.deepEqual(checkPrHygiene(compliantPr()), [])
})

void test('a conventional commit prefix in the title fails', () => {
  const findings = checkPrHygiene(compliantPr({ title: 'chore(deps): bump vite-plus to 0.2.8' }))
  assert.equal(findings.length, 1)
  assert.match(findings[0], /Conventional Commit prefix/)
  assert.match(findings[0], /chore\(deps\):/)
})

void test('a scoped docs title prefix fails', () => {
  const findings = checkPrHygiene(compliantPr({ title: 'docs(master): sync release notes' }))
  assert.match(findings.join('\n'), /Conventional Commit prefix/)
})

void test('an unchecked checklist item fails', () => {
  const body = compliantBody.replace('- [x] Tests pass', '- [ ] Tests pass')
  const findings = checkPrHygiene(compliantPr({ body }))
  assert.equal(findings.length, 1)
  assert.match(findings[0], /1 unchecked checklist item/)
})

void test('an asterisk task item left unchecked fails', () => {
  const body = compliantBody.replace('- [x] Tests pass', '* [ ] Tests pass')
  assert.match(checkPrHygiene(compliantPr({ body })).join('\n'), /unchecked checklist item/)
})

void test('an unchecked box inside a fenced code block is ignored', () => {
  const body = `${compliantBody}\n\`\`\`markdown\n- [ ] example only\n\`\`\`\n`
  assert.deepEqual(checkPrHygiene(compliantPr({ body })), [])
})

void test('every required body section is enforced', () => {
  for (const section of REQUIRED_SECTIONS) {
    const body = compliantBody.replace(new RegExp(`^## ${section}$`, 'm'), `## Other ${section}`)
    const findings = checkPrHygiene(compliantPr({ body }))
    assert.equal(findings.length, 1, section)
    assert.match(findings[0], new RegExp(`missing required section\\(s\\): ${section}`))
  }
})

void test('a non-draft pull request without an assignee fails', () => {
  const findings = checkPrHygiene(compliantPr({ assignees: [] }))
  assert.equal(findings.length, 1)
  assert.match(findings[0], /no assignee \(owner\)/)
})

const fixedRolesLine = '- [x] **Fixed roles (process record):** implementer: HardPelican · reviewer: docs-review\n'

void test('a non-draft pull request without fixed roles fails', () => {
  const body = compliantBody.replace(fixedRolesLine, '')
  const findings = checkPrHygiene(compliantPr({ body }))
  assert.equal(findings.length, 1)
  assert.match(findings[0], /no fixed roles recorded/)
})

void test('a fixed roles line without both implementer and reviewer fails', () => {
  const body = compliantBody.replace(fixedRolesLine, '- **Fixed roles (process record):** implementer: HardPelican\n')
  const findings = checkPrHygiene(compliantPr({ body }))
  assert.equal(findings.length, 1)
  assert.match(findings[0], /no fixed roles recorded/)
})

void test('fixed roles recorded in a comment satisfy the rule', () => {
  const body = compliantBody.replace(fixedRolesLine, '')
  const pr = compliantPr({
    body,
    comments: [{ body: '**Fixed roles (process record):** implementer: HardPelican · reviewer: docs-review' }],
  })
  assert.deepEqual(checkPrHygiene(pr), [])
})

void test('a sweep reports stale and unowned pull requests', () => {
  const now = Date.parse('2026-12-16T12:00:00.000Z')
  const staleDays = STALE_PR_DAYS
  const fresh = { ...compliantPr(), updatedAt: '2026-12-16T10:00:00.000Z' }
  const stale = {
    ...compliantPr({ url: 'https://github.com/AhogeK/ctt-web/pull/2', assignees: [] }),
    updatedAt: '2026-12-01T10:00:00.000Z',
  }
  const results = sweepOpenPrs([fresh, stale], { now, staleDays })
  assert.deepEqual(results[0].findings, [])
  assert.equal(results[1].findings.length, 2)
  assert.match(results[1].findings.join('\n'), /no assignee \(owner\)/)
  assert.match(results[1].findings.join('\n'), /not been updated for 15 day\(s\)/)
})

void test('a draft pull request without an assignee passes', () => {
  assert.deepEqual(checkPrHygiene(compliantPr({ draft: true, assignees: [] })), [])
})

void test('a Renovate branch skips body and checklist rules but keeps title and assignee rules', () => {
  const renovatePr = compliantPr({
    head: { ref: 'renovate/vite-plus-0.2.x' },
    body: '### Why\n\nDependency update.\n\n- [ ] manually verified',
  })
  assert.deepEqual(checkPrHygiene(renovatePr), [])

  const badTitle = checkPrHygiene({ ...renovatePr, title: 'chore(deps): update vite-plus' })
  assert.match(badTitle.join('\n'), /Conventional Commit prefix/)

  const noAssignee = checkPrHygiene({ ...renovatePr, assignees: [] })
  assert.match(noAssignee.join('\n'), /no assignee \(owner\)/)
})

void test('CLI reads the pull request payload from GITHUB_EVENT_PATH', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ctt-pr-hygiene-event-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))

  const passingEvent = join(dir, 'passing.json')
  writeFileSync(passingEvent, JSON.stringify({ pull_request: compliantPr() }))
  const passing = runCli([], { GITHUB_EVENT_PATH: passingEvent })
  assert.equal(passing.status, 0, passing.stderr)
  assert.match(passing.stdout, /is compliant/)

  const failingEvent = join(dir, 'failing.json')
  writeFileSync(
    failingEvent,
    JSON.stringify({
      pull_request: compliantPr({
        title: 'chore(deps): bump dependencies',
        body: compliantBody.replace('- [x] Tests pass', '- [ ] Tests pass'),
        assignees: [],
      }),
    }),
  )
  const failing = runCli([], { GITHUB_EVENT_PATH: failingEvent })
  assert.equal(failing.status, 1)
  assert.match(failing.stderr, /Conventional Commit prefix/)
  assert.match(failing.stderr, /1 unchecked checklist item/)
  assert.match(failing.stderr, /no assignee \(owner\)/)
})

void test('CLI --sweep reports open pull requests that need attention', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ctt-pr-hygiene-sweep-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))

  const bin = join(dir, 'bin')
  mkdirSync(bin)
  const payload = join(dir, 'prs.json')
  writeFileSync(
    payload,
    JSON.stringify([
      {
        number: 7,
        title: 'Add automated pull request hygiene guard to CI',
        body: compliantBody,
        isDraft: false,
        headRefName: 'ci/pr-hygiene-guard',
        assignees: [],
        url: 'https://github.com/AhogeK/ctt-web/pull/7',
        updatedAt: new Date().toISOString(),
        comments: [],
      },
    ]),
  )
  const gh = join(bin, 'gh')
  writeFileSync(gh, `#!/bin/sh\ncat "$FAKE_GH_JSON"\n`)
  chmodSync(gh, 0o755)

  const result = runCli(['--sweep'], {
    PATH: `${bin}:${process.env.PATH ?? ''}`,
    FAKE_GH_JSON: payload,
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /1 of 1 open pull request\(s\) need attention/)
  assert.match(result.stderr, /no assignee \(owner\)/)
})

void test('CLI --pr reads the pull request through gh pr view', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ctt-pr-hygiene-gh-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))

  const bin = join(dir, 'bin')
  mkdirSync(bin)
  const log = join(dir, 'gh.log')
  const payload = join(dir, 'pr.json')
  writeFileSync(
    payload,
    JSON.stringify({ ...compliantPr(), isDraft: false, headRefName: 'ci/pr-hygiene-guard', comments: [] }),
  )
  const gh = join(bin, 'gh')
  writeFileSync(gh, `#!/bin/sh\nset -eu\nprintf '%s\\n' "$*" > "$FAKE_GH_LOG"\ncat "$FAKE_GH_JSON"\n`)
  chmodSync(gh, 0o755)

  const result = runCli(['--pr', '42'], {
    PATH: `${bin}:${process.env.PATH ?? ''}`,
    FAKE_GH_LOG: log,
    FAKE_GH_JSON: payload,
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /is compliant/)
  const args = spawnSync('cat', [log], { encoding: 'utf8' }).stdout.trim()
  assert.match(args, /^pr view 42 --json title,body,isDraft,headRefName,assignees,url,comments$/)
})

void test('CLI falls back to gh pr view for the current branch when no event payload exists', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'ctt-pr-hygiene-gh-current-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))

  const bin = join(dir, 'bin')
  mkdirSync(bin)
  const payload = join(dir, 'pr.json')
  const fixture = compliantPr()
  writeFileSync(
    payload,
    JSON.stringify({
      title: fixture.title,
      body: fixture.body,
      isDraft: true,
      headRefName: fixture.head.ref,
      assignees: [],
      url: fixture.html_url,
    }),
  )
  const gh = join(bin, 'gh')
  writeFileSync(gh, `#!/bin/sh\ncat "$FAKE_GH_JSON"\n`)
  chmodSync(gh, 0o755)

  const emptyEvent = join(dir, 'event.json')
  writeFileSync(emptyEvent, JSON.stringify({ action: 'workflow_dispatch' }))
  const result = runCli([], {
    GITHUB_EVENT_PATH: emptyEvent,
    PATH: `${bin}:${process.env.PATH ?? ''}`,
    FAKE_GH_JSON: payload,
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /is compliant/)
})

void test('CLI rejects a non-numeric --pr value', () => {
  const result = runCli(['--pr', '../1'])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /positive pull request number/)
})
