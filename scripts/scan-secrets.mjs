#!/usr/bin/env node
/**
 * scan-secrets — fails the build when a credential could ship.
 *
 * Two inputs:
 *  - every file Git tracks (a key committed here is in the history for good);
 *  - every file under `dist/`, which must exist: a run that silently scans no bundle would be green
 *    having checked half the surface. Pass `--without-dist` for a deliberate pre-build run.
 *
 * The rules are shape-based: well-known token formats (AWS, GCP, GitHub, Stripe), private-key
 * headers, credentials embedded in URLs, secret-looking `VITE_*` values, and tracked environment
 * files. A `VITE_*` value is inlined into the client bundle at build time, so it is public by
 * definition — which is exactly why a real DSN, token or password must never be put there.
 *
 * Files are decoded as Latin-1 so every byte maps to one character: the ASCII token rules then see
 * printable credentials inside a binary file (font, image, archive) instead of skipping it.
 *
 * Allowlisted fixtures are deliberate and narrow; see ALLOWED_ENV_FILES and ALLOWED_LITERALS below.
 * A deployment's own Sentry DSN is the one value allowed from `dist/`: it is a public client key
 * that must be in the bundle by design. The allowlist matches that exact environment value only.
 * The repository's test fixtures — the RFC 4648 TOTP secret `JBSWY3DPEHPK3PXP` and
 * `SecurePass1!` — match no rule (a base32 TOTP seed and a password literal are not credential
 * shapes an attacker can use), so they need no entry. Adding one would only widen the blind spot.
 *
 * Usage: `node scripts/scan-secrets.mjs [--without-dist]` (exit code 1 on any finding).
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
  /^(?:changeme|change-me|example|sample|test|token|secret|password|passwd|your[-_ ].*|<.*>|\$\{.*\}|\*+)?$/i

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
    id: 'stripe-secret-key',
    // Secret (`sk`) and restricted (`rk`) keys, test and live. A publishable `pk_` key is public by
    // design and is not a finding.
    pattern: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{20,}\b/g,
  },
  {
    id: 'stripe-webhook-secret',
    // `whsec_` signs webhook deliveries; the server verifies with it, and leaking it forges events.
    pattern: /\bwhsec_[A-Za-z0-9]{20,}\b/g,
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
    // No length bound: a short password is still a credential. Placeholders are rejected instead.
    pattern: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/'"`<>{}:@]+:([^\s/'"`<>{}@]+)@/gi,
    reject: (value) => PLACEHOLDER.test(value),
    display: (match) => match.replace(/:\/\/([^/?#@:]+):[^@]+@/, '://$1:…@'),
  },
  {
    id: 'vite-secret',
    // A `VITE_*` name that promises a credential, assigned anything that does not read as a
    // placeholder. `VITE_API_BASE_URL=/api` is a path, not a match.
    pattern: /\bVITE_[A-Z0-9_]*(?:DSN|SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY)[A-Z0-9_]*\s*=\s*['"]?([^\s'"#]+)/g,
    reject: (value) => PLACEHOLDER.test(value),
    display: (match) => `${match.replace(/=[^\n]*/, '')}=…`,
  },
]

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length
}

function isAllowedLiteral(rule, match) {
  return ALLOWED_LITERALS.some(([allowedRule, literal]) => allowedRule === rule && literal === match)
}

/**
 * The DSN a deployment injected is public and has to ship in `dist/`. A different DSN, or the same
 * value anywhere outside `dist/`, is still a finding: the allowlist is one exact value in one place,
 * not a relaxation of the project-identifying rule.
 */
const configuredDsn = process.env.VITE_SENTRY_DSN?.trim()

function isAllowedConfiguredDsn(rule, literal, path) {
  return rule === 'sentry-dsn' && configuredDsn && literal === configuredDsn && path.split('/')[0] === 'dist'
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

function readScanText(path) {
  const full = join(root, path)
  // A path can be tracked and absent from the working tree (`git rm` staged only); there is nothing
  // to read, and the index is not the artifact that ships.
  if (!existsSync(full)) return null
  // `.claude/skills/*` are tracked symlinks to `.agents/skills/*`; the target is already in the
  // list, and following the link would read a directory.
  if (lstatSync(full).isSymbolicLink()) return null
  // Latin-1, not UTF-8: one character per byte, so a token hidden in a binary still matches. A NUL
  // byte no longer causes the file to be skipped.
  return readFileSync(full).toString('latin1')
}

const args = process.argv.slice(2)
const unknownArgs = args.filter((arg) => arg !== '--without-dist')
if (unknownArgs.length > 0) {
  console.error(`scan-secrets: unknown argument(s): ${unknownArgs.join(' ')}`)
  console.error('Usage: node scripts/scan-secrets.mjs [--without-dist]')
  process.exit(2)
}

const withoutDist = args.includes('--without-dist')
const hasDist = existsSync(DIST)
if (!hasDist && !withoutDist) {
  console.error('scan-secrets: dist/ is absent, so the bundle would not be scanned.')
  console.error('Run `pnpm build-only` first, or pass --without-dist for a deliberate pre-build run.')
  process.exit(1)
}
const distScanned = hasDist && !withoutDist

const findings = []
const scanned = []
const tracked = trackedFiles()
const files = [...tracked, ...(distScanned ? distFiles(DIST) : [])]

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

  const text = readScanText(path)
  if (text === null) continue
  scanned.push(path)

  for (const rule of RULES) {
    rule.pattern.lastIndex = 0
    let match
    while ((match = rule.pattern.exec(text))) {
      const literal = match[0]
      if (isAllowedLiteral(rule.id, literal)) continue
      if (isAllowedConfiguredDsn(rule.id, literal, path)) continue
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

const distState = distScanned
  ? `dist scanned (${files.length - tracked.length} files)`
  : hasDist
    ? 'dist skipped (--without-dist)'
    : 'dist absent (--without-dist)'
console.log(`scan-secrets: clean (${scanned.length} files scanned, ${distState})`)
