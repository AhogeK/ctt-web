#!/usr/bin/env node
/**
 * check-master-clean — the published branch carries product code only.
 *
 * Agent tooling lives on `develop`: memory, rules, plans, reports, skill graphs and the per-agent
 * configuration directories. `master` is what users get, so any of those paths appearing in its tree
 * means a sync or cherry-pick skipped the filter. This check names the offender instead of letting
 * the next reader discover it.
 *
 * Only the root of the tree is compared: these paths are top-level by definition, and a nested
 * `docs/skills/` is ordinary documentation, not agent content.
 *
 * Usage: `node scripts/check-master-clean.mjs [<git-ref>]` (default `origin/master`).
 * Exit codes: 0 clean, 1 agent-only paths present (they are printed), 2 the ref could not be read.
 * The ref must already exist locally — CI checks out the commit it wants, so `HEAD` is enough there.
 */
import { execFileSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Top-level paths that belong to the agent workflow, never to the published branch. */
export const AGENT_ONLY_PATHS = Object.freeze([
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
])

/**
 * Characters a ref passed on the command line may contain. Only the forms this guard needs are
 * accepted — branch/tag names and commit-ish spellings such as `HEAD`, `origin/master` or a hex
 * object id — so arbitrary tree-ish syntax (`HEAD:path`, `HEAD~1`) and option-like values never
 * reach git.
 */
const SAFE_REF_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/

/**
 * Reject a ref that is not a plain branch/tag/commit name.
 *
 * `execFileSync` invokes git without a shell, so the risk is git option or tree-ish syntax rather
 * than shell injection. Returning the checked ref keeps call sites explicit about validation.
 */
export function validateRef(ref) {
  if (ref.startsWith('-')) {
    throw new Error(`refusing a ref that starts with "-": ${ref}`)
  }
  if (
    !SAFE_REF_PATTERN.test(ref) ||
    ref.includes('..') ||
    ref.includes('//') ||
    ref.includes('@{') ||
    ref.endsWith('/') ||
    ref.endsWith('.') ||
    ref.endsWith('.lock')
  ) {
    throw new Error(`refusing a ref with unsafe characters or shape: ${JSON.stringify(ref)}`)
  }
  return ref
}

/** Root entries of `ref`, as `git ls-tree` reports them, in the repository containing `cwd`. */
export function listRootEntries(ref, cwd = process.cwd()) {
  validateRef(ref)
  const output = execFileSync('git', ['-C', cwd, 'ls-tree', '--name-only', '--full-tree', ref], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return output.split('\n').filter(Boolean)
}

/** Agent-only paths present at the root of `ref`, in declaration order. */
export function findAgentOnlyPaths(ref, cwd = process.cwd()) {
  const entries = new Set(listRootEntries(ref, cwd))
  return AGENT_ONLY_PATHS.filter((path) => entries.has(path))
}

function main() {
  const ref = process.argv[2] ?? 'origin/master'
  let found
  try {
    found = findAgentOnlyPaths(ref)
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message
    console.error(`check-master-clean: cannot read the tree of "${ref}": ${detail}`)
    console.error('Fetch the ref first, or pass one that exists in this checkout.')
    process.exitCode = 2
    return
  }

  if (found.length === 0) {
    console.log(`check-master-clean: ${ref} carries product code only`)
    return
  }

  console.error(`check-master-clean: ${ref} carries agent-only paths:`)
  for (const path of found) console.error(`  - ${path}`)
  console.error('Agent content belongs on develop; filter it out of the sync before publishing.')
  process.exitCode = 1
}

// Node leaves an absolute `argv[1]` verbatim, so a path through a symlink never equals the module
// URL. Compare real paths: otherwise the guard skips `main()` and exits 0 without reading a tree.
if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main()
