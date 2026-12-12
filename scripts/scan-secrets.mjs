#!/usr/bin/env node
/**
 * scan-secrets — fails the build when a credential could ship.
 *
 * Two inputs:
 *  - every file Git tracks (a key committed here is in the history for good);
 *  - every file under `dist/`, when a build has produced one (a key that only reaches the bundle is
 *    still a key served to every visitor).
 *
 * The rules are shape-based: well-known token formats, private-key headers, credentials embedded in
 * URLs, secret-looking `VITE_*` values, and tracked environment files. A `VITE_*` value is inlined
 * into the client bundle at build time, so it is public by definition — which is exactly why a real
 * DSN, token or password must never be put there.
 *
 * Allowlisted fixtures are deliberate and narrow; see ALLOWED_ENV_FILES and ALLOWED_LITERALS below.
 * The repository's test fixtures — the RFC 4648 TOTP secret `JBSWY3DPEHPK3PXP` and
 * `SecurePass1!` — match no rule (a base32 TOTP seed and a password literal are not credential
 * shapes an attacker can use), so they need no entry. Adding one would only widen the blind spot.
 *
 * Usage: `node scripts/scan-secrets.mjs` (exit code 1 on any finding).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(root, 'dist')

/**
 * Environment files that are tracked on purpose.
 *
 * Both hold only a same-origin API base path, which the browser can read from the bundle anyway.
 * Keeping them listed means the shape rules still run over their contents: adding a real key to
 * either file fails, which is the case this scan exists to catch.
 */
const ALLOWED_ENV_FILES = { '.env': true, '.env.production': true }

/** An `.env.*` template carries names, never values, and is safe to commit. */
const ENV_TEMPLATE = /(?:^|\/)\.env\.(?:example|sample|template)$/

/**
 * Literal exceptions: `[rule id, exact match, why it is safe]`.
 *
 * Empty today. Every entry is a hole in the scan; add one only for a documented, non-usable sample
 * (for example a vendor's published example key) and say where it comes from.
 */
const ALLOWED_LITERALS = []

/** Values that are obviously documentation, not credentials. */
const PLACEHOLDER =
  /^(?:|changeme|change-me|example|sample|test|token|secret|password|passwd|your[-_ ].*|<.*>|\$\{.*\}|\*+)$/i

const RULES = [
  {
    id: 'aws-access-key-id',
    // The prefixes AWS documents for access key IDs: long-term, temporary, and the role variants.
    pattern: /\b(?:AKIA|ASIA|ABIA|ACCA|AGPA|AIDA|AIPA|ANPA|ANVA|AROA)[A-Z0-9]{16}\b/g,
  },
  {
    id: 'aws-secret-access-key',
    pattern: /\baws_?(?:secret_?access_?key|secret|session_?token)\b\s*[:=]\s*['"]?[A-Za-z0-9/+=]{32,}/gi,
    reject: (value) => PLACEHOLDER.test(value),
  },
  {
    id: 'gcp-api-key',
    pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g,
  },
  {
    id: 'github-token',
    pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g,
  },
  {
    id: 'github-fine-grained-token',
    pattern: /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g,
  },
  {
    id: 'private-key',
    pattern: /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/g,
  },
  {
    id: 'sentry-dsn',
    // A Sentry DSN is not secret, but it identifies the project and is billed per event; the issue
    // asks for a VITE_* DSN in a bundle to be a finding, not a footnote.
    pattern: /https?:\/\/[0-9a-f]{16,}@[^\s/'"`<>]+\.ingest\.[^\s/'"`<>]+\/\d+/g,
    display: (match) => match.replace(/^https?:\/\/[0-9a-f]{16,}@/, 'https://…@'),
  },
  {
    id: 'url-credentials',
    // `scheme://user:password@host` — database URLs and callback URLs with a secret in the middle.
    pattern: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/'"`<>{}:@]+:([^\s/'"`<>{}@]{8,})@/gi,
    reject: (value) => PLACEHOLDER.test(value),
    display: (match) => match.replace(/:\/\/([^/?#@:]+):[^@]+@/, '://$1:…@'),
  },
  {
    id: 'vite-secret',
    // A `VITE_*` name that promises a credential, assigned anything that does not read as a
    // placeholder. `VITE_API_BASE_URL=/api` is a path, not a match.
    pattern: /\bVITE_[A-Z0-9_]*(?:DSN|SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY)[A-Z0-9_]*\s*=\s*['"]?([^\s'"#]+)/g,
    reject: (value) => PLACEHOLDER.test(value),
    display: (match) => `${match.replace(/=.*$/, '')}=…`,
  },
]

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length
}

function isAllowedLiteral(rule, match) {
  return ALLOWED_LITERALS.some(([allowedRule, literal]) => allowedRule === rule && literal === match)
}

/** Tracked paths, repository-relative. */
function trackedFiles() {
  const out = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'buffer' })
  return out.toString('utf8').split('\0').filter(Boolean)
}

/** Regular files under `dist`, when a build has run. */
function distFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) distFiles(full, out)
    else out.push(relative(root, full))
  }
  return out
}

function readText(path) {
  const full = join(root, path)
  // A path can be tracked and absent from the working tree (`git rm` staged only); there is nothing
  // to read, and the index is not the artifact that ships.
  if (!existsSync(full)) return null
  // `.claude/skills/*` are tracked symlinks to `.agents/skills/*`; the target is already in the
  // list, and following the link would read a directory.
  if (lstatSync(full).isSymbolicLink()) return null
  const bytes = readFileSync(full)
  // A NUL byte in the first block means binary (font, image, archive); credential shapes are text.
  if (bytes.subarray(0, 8192).includes(0)) return null
  return bytes.toString('utf8')
}

const findings = []
const scanned = []
const tracked = trackedFiles()
const files = [...tracked, ...(existsSync(DIST) ? distFiles(DIST) : [])]

for (const path of files) {
  if (path === 'pnpm-lock.yaml') {
    // The lockfile is 250 KB of registry metadata; its integrity hashes cannot be credentials.
    // Skipping it also keeps a deliberate `git grep` over the rest of the tree cheap.
    continue
  }

  const base = path.split('/').pop() ?? path
  if (base.startsWith('.env') && !ENV_TEMPLATE.test(`/${path}`) && !ALLOWED_ENV_FILES[base]) {
    findings.push({
      path,
      line: 1,
      rule: 'tracked-env-file',
      match: path,
    })
  }

  const text = readText(path)
  if (text === null) continue
  scanned.push(path)

  for (const rule of RULES) {
    rule.pattern.lastIndex = 0
    let match
    while ((match = rule.pattern.exec(text))) {
      const literal = match[0]
      if (isAllowedLiteral(rule.id, literal)) continue
      if (rule.reject?.(match[1] ?? literal)) continue
      // Never echo the secret back into a build log: rules with a `display` already redact it, and
      // the rest are truncated. The location is enough to find and rotate the value.
      const shown = rule.display
        ? rule.display(literal)
        : literal.length > 24
          ? `${literal.slice(0, 12)}…${literal.slice(-4)}`
          : literal
      findings.push({ path, line: lineOf(text, match.index), rule: rule.id, match: shown })
    }
  }
}

if (findings.length > 0) {
  console.error(`scan-secrets: ${findings.length} finding(s)`)
  for (const finding of findings) {
    console.error(`  ✗ ${finding.path}:${finding.line} [${finding.rule}] ${finding.match}`)
  }
  console.error('Remove the credential, rotate it, and keep the value out of the bundle.')
  process.exit(1)
}

const distState = existsSync(DIST)
  ? `dist scanned (${files.length - tracked.length} files)`
  : 'dist absent — build output not scanned'
console.log(`scan-secrets: clean (${scanned.length} files scanned, ${distState})`)
