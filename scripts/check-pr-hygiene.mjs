#!/usr/bin/env node
/**
 * check-pr-hygiene — mechanical enforcement of the pull request rules.
 *
 * Rules:
 *  1. The title is a descriptive English sentence, not a Conventional Commit prefix
 *     (`feat(scope): ...`, `chore(deps): ...`, `docs(master): ...`).
 *  2. The body has no unchecked task list items (`- [ ]`). Non-Renovate pull requests also need
 *     the four sections: Summary, Verification, Residual risk, Checklist.
 *  3. Every non-draft pull request has at least one assignee (its owner) and records fixed
 *     implementer and reviewer agents (role names) in its body or a comment:
 *     `**Fixed roles (process record):** implementer: <name> · reviewer: <name>`. Rework returns to
 *     the same implementer and re-review to the same reviewer until merge; reviewers never rotate.
 *
 * Renovate pull requests (head branch starting with `renovate/`) skip the body structure,
 * checklist and fixed-roles checks; their title and assignee rules still apply.
 *
 * `--sweep` checks every open pull request and also flags ones that have not been updated for more
 * than `STALE_PR_DAYS` days, so the main agent can dispatch owners and reviewers for orphaned work.
 *
 * Input: the `pull_request` payload at `GITHUB_EVENT_PATH`, or `gh pr view` for `--pr <number>` or
 * the pull request of the current branch.
 *
 * Usage: `node scripts/check-pr-hygiene.mjs [--pr <number> | --sweep [--stale-days <n>]]`
 * Exit codes: 0 compliant, 1 rule violation or unreadable pull request.
 */
import { execFileSync } from 'node:child_process'
import { accessSync, constants, readFileSync, realpathSync } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Conventional Commit types; commit messages use them, pull request titles must not. */
const CONVENTIONAL_PREFIX = /^(?:feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(?:\([^)]*\))?!?:\s*/i

/** An open Markdown task item at the start of a line. */
const UNCHECKED_CHECKLIST_LINE = /^\s*[-*+]\s+\[\s\]/

/** A process-record line naming both fixed roles, e.g. `Fixed roles: implementer: X · reviewer: Y`. */
const FIXED_ROLES_LINE =
  /^\s*(?:[-*+]\s*)?(?:\[[ xX]\]\s*)?(?:\*\*)?Fixed\s+roles(?:\s*\(process record\))?(?:\*\*)?\s*[:：]/i
const IMPLEMENTER_FIELD = /\bimplementer\b\s*[:：]\s*\S+/i
const REVIEWER_FIELD = /\breviewer\b\s*[:：]\s*\S+/i

const RENOVATE_HEAD_PREFIX = 'renovate/'

const DAY_MS = 24 * 60 * 60 * 1000

/** Open pull requests older than this many days without an update are reported by `--sweep`. */
export const STALE_PR_DAYS = 7

/** Body sections required on non-Renovate pull requests, in any heading level or order. */
export const REQUIRED_SECTIONS = Object.freeze(['Summary', 'Verification', 'Residual risk', 'Checklist'])

function headRefOf(pr) {
  return pr.headRefName ?? pr.head?.ref ?? ''
}

function bodyOf(pr) {
  return typeof pr.body === 'string' ? pr.body : ''
}

function isDraftOf(pr) {
  return Boolean(pr.draft ?? pr.isDraft ?? false)
}

function assigneeCountOf(pr) {
  if (!Array.isArray(pr.assignees)) return 0
  return pr.assignees.filter((assignee) => {
    if (typeof assignee === 'string') return assignee.trim().length > 0
    return Boolean(assignee?.login)
  }).length
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Replace fenced code blocks with empty lines so examples cannot satisfy or trip checks. */
function stripFencedCode(body) {
  const kept = []
  let insideFence = false
  for (const line of body.split('\n')) {
    if (/^\s*(?:```|~~~)/.test(line)) {
      insideFence = !insideFence
      kept.push('')
      continue
    }
    kept.push(insideFence ? '' : line)
  }
  return kept.join('\n')
}

function missingSections(body) {
  const text = stripFencedCode(body)
  return REQUIRED_SECTIONS.filter((section) => !new RegExp(`^#{1,6}\\s+${escapeRegExp(section)}\\b`, 'im').test(text))
}

function uncheckedChecklistLines(body) {
  return stripFencedCode(body)
    .split('\n')
    .filter((line) => UNCHECKED_CHECKLIST_LINE.test(line))
}

function isRenovatePr(pr) {
  return headRefOf(pr).startsWith(RENOVATE_HEAD_PREFIX)
}

function fixedRolesRecorded(pr) {
  const texts = [bodyOf(pr)]
  if (Array.isArray(pr.comments)) {
    for (const comment of pr.comments) {
      if (typeof comment === 'string') texts.push(comment)
      else if (typeof comment?.body === 'string') texts.push(comment.body)
    }
  }
  return texts.some((text) =>
    stripFencedCode(text)
      .split('\n')
      .some((line) => FIXED_ROLES_LINE.test(line) && IMPLEMENTER_FIELD.test(line) && REVIEWER_FIELD.test(line)),
  )
}

/**
 * Evaluate a pull request payload shaped like the GitHub event or `gh pr view --json` output.
 *
 * @param pr - normalized or raw pull request object
 * @param options - `now` overrides the clock for deterministic tests
 * @returns human-readable rule violations; empty when the pull request is compliant
 */
export function checkPrHygiene(pr, options = {}) {
  const findings = []
  const title = typeof pr.title === 'string' ? pr.title.trim() : ''
  const body = bodyOf(pr)
  const renovate = isRenovatePr(pr)
  const draft = isDraftOf(pr)

  if (title.length === 0) {
    findings.push('title is empty; use a descriptive English sentence')
  } else {
    const prefix = title.match(CONVENTIONAL_PREFIX)
    if (prefix) {
      findings.push(
        `title starts with a Conventional Commit prefix ("${prefix[0].trim()}"), which belongs to commits; use a descriptive English sentence`,
      )
    }
  }

  if (!renovate) {
    const missing = missingSections(body)
    if (missing.length > 0) {
      findings.push(`body is missing required section(s): ${missing.join(', ')}`)
    }
    const unchecked = uncheckedChecklistLines(body)
    if (unchecked.length > 0) {
      findings.push(
        `body contains ${unchecked.length} unchecked checklist item(s) ("- [ ]"); tick each item with "[x]" or rewrite/remove ones that do not apply`,
      )
    }
    if (!draft && !fixedRolesRecorded(pr)) {
      findings.push(
        'no fixed roles recorded; add a line such as "**Fixed roles (process record):** implementer: <name> · reviewer: <name>" to the body or a comment',
      )
    }
  }

  if (!draft && assigneeCountOf(pr) === 0) {
    findings.push('pull request has no assignee (owner); every non-draft pull request needs one')
  }

  const staleAfterMs = (options.staleDays ?? STALE_PR_DAYS) * DAY_MS
  if (options.now !== undefined && typeof pr.updatedAt === 'string') {
    const updatedAt = Date.parse(pr.updatedAt)
    if (Number.isFinite(updatedAt) && options.now - updatedAt > staleAfterMs) {
      const days = Math.floor((options.now - updatedAt) / DAY_MS)
      findings.push(`pull request has not been updated for ${days} day(s); confirm its status and owner`)
    }
  }

  return findings
}

/**
 * Check every open pull request and attach stale findings. Used by `--sweep` so the main agent can
 * find unowned, unrecorded or dormant pull requests in one pass.
 *
 * @param prs - pull request objects from `gh pr list --json ...`
 * @param options - `now` (epoch ms) and `staleDays`
 * @returns entries `{ pr, findings }` for each pull request
 */
export function sweepOpenPrs(prs, options = {}) {
  const now = options.now ?? Date.now()
  const staleDays = options.staleDays ?? STALE_PR_DAYS
  return prs.map((pr) => ({ pr, findings: checkPrHygiene(pr, { now, staleDays }) }))
}

function validatePrNumber(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error(`--pr expects a positive pull request number, got ${JSON.stringify(value)}`)
  }
  return value
}

function parseArgs(argv) {
  let prNumber
  let sweep = false
  let staleDays = STALE_PR_DAYS
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]
    if (arg === '--pr') {
      const value = argv[++index]
      if (value === undefined) throw new Error('--pr requires a pull request number')
      prNumber = validatePrNumber(value)
      continue
    }
    if (arg.startsWith('--pr=')) {
      prNumber = validatePrNumber(arg.slice('--pr='.length))
      continue
    }
    if (arg === '--sweep') {
      sweep = true
      continue
    }
    if (arg === '--stale-days') {
      const value = argv[++index]
      if (value === undefined) throw new Error('--stale-days requires a positive integer')
      staleDays = validateStaleDays(value)
      continue
    }
    if (arg.startsWith('--stale-days=')) {
      staleDays = validateStaleDays(arg.slice('--stale-days='.length))
      continue
    }
    throw new Error(`unknown argument: ${arg}`)
  }
  if (sweep && prNumber !== undefined) throw new Error('--sweep and --pr cannot be combined')
  return { prNumber, sweep, staleDays }
}

function validateStaleDays(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error(`--stale-days expects a positive integer, got ${JSON.stringify(value)}`)
  }
  return Number(value)
}

function readEventPullRequest() {
  const eventPath = process.env.GITHUB_EVENT_PATH
  if (!eventPath) return null
  const payload = JSON.parse(readFileSync(eventPath, 'utf8'))
  return payload?.pull_request ?? null
}

function isExecutable(file) {
  try {
    accessSync(file, constants.X_OK)
    return true
  } catch {
    return false
  }
}

/**
 * Resolve the `gh` CLI to an absolute executable path before spawning it. Passing a bare command
 * name would let a writable PATH directory shadow `gh`; searching the PATH once and spawning the
 * resolved absolute path keeps the resolution explicit and testable (GH_BIN overrides it).
 */
function resolveGhBinary() {
  const override = process.env.GH_BIN
  if (override) {
    if (!isAbsolute(override)) throw new Error('GH_BIN must be an absolute path')
    if (!isExecutable(override)) throw new Error(`GH_BIN is not executable: ${override}`)
    return override
  }
  const executable = process.platform === 'win32' ? 'gh.exe' : 'gh'
  for (const dir of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
    const candidate = join(dir, executable)
    if (isAbsolute(candidate) && isExecutable(candidate)) return candidate
  }
  throw new Error('gh CLI not found; install gh, add it to PATH, or set GH_BIN to an absolute path')
}

function ghJson(args) {
  const output = execFileSync(resolveGhBinary(), args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return JSON.parse(output)
}

function fetchPullRequestFromGh(prNumber) {
  const args = ['pr', 'view']
  if (prNumber !== undefined) args.push(prNumber)
  args.push('--json', 'title,body,isDraft,headRefName,assignees,url,comments')
  return ghJson(args)
}

function fetchCommentsFromGh(prNumber) {
  const pr = ghJson(['pr', 'view', prNumber, '--json', 'comments'])
  return Array.isArray(pr.comments) ? pr.comments : []
}

function fetchOpenPullRequestsFromGh() {
  return ghJson([
    'pr',
    'list',
    '--state',
    'open',
    '--limit',
    '200',
    '--json',
    'number,title,body,isDraft,headRefName,assignees,url,updatedAt,comments',
  ])
}

function labelOf(pr) {
  if (pr.url) return pr.url
  if (pr.html_url) return pr.html_url
  if (pr.number !== undefined) return `pull request #${pr.number}`
  return 'pull request'
}

function reportSweep(sweep, staleDays) {
  const failing = sweep.filter((entry) => entry.findings.length > 0)
  if (failing.length === 0) {
    console.log(`check-pr-hygiene: all ${sweep.length} open pull request(s) are compliant and fresh`)
    return
  }
  console.error(`check-pr-hygiene: ${failing.length} of ${sweep.length} open pull request(s) need attention:`)
  console.error(`  (a pull request with no update for more than ${staleDays} day(s) is reported as stale)`)
  for (const { pr, findings } of failing) {
    console.error(`- ${labelOf(pr)}`)
    for (const finding of findings) console.error(`    - ${finding}`)
  }
  console.error('See AGENTS.md section 2.3 and docs/dev-handbook.md section 4.6.')
}

function main() {
  let args
  try {
    args = parseArgs(process.argv.slice(2))
  } catch (error) {
    console.error(`check-pr-hygiene: ${error.message}`)
    process.exitCode = 1
    return
  }

  if (args.sweep) {
    let prs
    try {
      prs = fetchOpenPullRequestsFromGh()
    } catch (error) {
      const detail = error.stderr?.toString().trim() || error.message
      console.error(`check-pr-hygiene: cannot list open pull requests: ${detail}`)
      console.error('Run `gh auth login` or set GH_TOKEN, then retry `--sweep`.')
      process.exitCode = 1
      return
    }
    const sweep = sweepOpenPrs(prs, { staleDays: args.staleDays })
    reportSweep(sweep, args.staleDays)
    if (sweep.some((entry) => entry.findings.length > 0)) process.exitCode = 1
    return
  }

  let pr
  try {
    pr = args.prNumber === undefined ? readEventPullRequest() : null
    const canReadComments =
      pr && !Array.isArray(pr.comments) && pr.number !== undefined && (process.env.GH_TOKEN || process.env.GITHUB_TOKEN)
    if (canReadComments) {
      try {
        pr = { ...pr, comments: fetchCommentsFromGh(String(pr.number)) }
      } catch {
        // The event payload always carries the body; comments are a best-effort extra channel.
      }
    }
    if (!pr) pr = fetchPullRequestFromGh(args.prNumber)
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message
    console.error(`check-pr-hygiene: cannot read pull request data: ${detail}`)
    console.error('Pass `--pr <number>` or provide a GITHUB_EVENT_PATH payload with pull_request.')
    process.exitCode = 1
    return
  }

  const findings = checkPrHygiene(pr)
  const label = labelOf(pr)
  if (findings.length === 0) {
    console.log(`check-pr-hygiene: ${label} is compliant`)
    return
  }

  console.error(`check-pr-hygiene: ${label} failed ${findings.length} rule(s):`)
  for (const finding of findings) console.error(`  - ${finding}`)
  console.error('See AGENTS.md section 2.3 and docs/dev-handbook.md section 4.6.')
  process.exitCode = 1
}

// Node leaves an absolute `argv[1]` verbatim, so a path through a symlink never equals the module
// URL. Compare real paths: otherwise the guard skips `main()` and exits 0 without checking a pull
// request.
if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main()
