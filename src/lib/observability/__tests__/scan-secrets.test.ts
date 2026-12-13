import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'

const SCANNER = join(process.cwd(), 'scripts/scan-secrets.mjs')
const CONFIGURED = 'https://0123456789abcdef' + '@' + 'o123456.ingest.sentry.io/42'
const OTHER = 'https://fedcba9876543210' + '@' + 'o999.ingest.sentry.io/7'

let repo: string

/** A minimal Git checkout holding a copy of the real scanner. */
function createRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'ctt-scan-secrets-'))
  mkdirSync(join(dir, 'scripts'), { recursive: true })
  copyFileSync(SCANNER, join(dir, 'scripts/scan-secrets.mjs'))
  writeFileSync(join(dir, 'README.md'), '# fixture\n')
  spawnSync('git', ['init', '-q'], { cwd: dir })
  spawnSync('git', ['add', 'README.md'], { cwd: dir })
  return dir
}

function writeDist(text: string): void {
  mkdirSync(join(repo, 'dist/assets'), { recursive: true })
  writeFileSync(join(repo, 'dist/assets/index.js'), text)
}

function writeTracked(path: string, text: string): void {
  mkdirSync(dirname(join(repo, path)), { recursive: true })
  writeFileSync(join(repo, path), text)
  spawnSync('git', ['add', path], { cwd: repo })
}

function scan(dsn?: string) {
  const env = { ...process.env }
  delete env.VITE_SENTRY_DSN
  if (dsn !== undefined) env['VITE_SENTRY_DSN'] = dsn
  return spawnSync('node', [join(repo, 'scripts/scan-secrets.mjs')], {
    cwd: repo,
    encoding: 'utf8',
    env,
  })
}

beforeEach(() => {
  repo = createRepo()
})

afterEach(() => {
  rmSync(repo, { recursive: true, force: true })
})

describe('scan-secrets Sentry DSN allowlist', () => {
  it('allows exactly the configured DSN inside dist', () => {
    writeDist(CONFIGURED)

    const result = scan(CONFIGURED)

    expect(result.status).toBe(0)
    expect(result.stdout).toContain('scan-secrets: clean')
  })

  it('still fails on a second, different DSN in dist', () => {
    writeDist(`const configured = '${CONFIGURED}'\nconst other = '${OTHER}'`)

    const result = scan(CONFIGURED)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('scan-secrets: 1 finding(s)')
    expect(result.stderr).toContain('dist/assets/index.js')
  })

  it('fails on the same DSN when no deployment configured it', () => {
    writeDist(CONFIGURED)

    const result = scan()

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('scan-secrets: 1 finding(s)')
  })

  it('fails on the configured DSN outside dist', () => {
    writeDist('')
    writeTracked('src/app.ts', `export const dsn = '${CONFIGURED}'`)

    const result = scan(CONFIGURED)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('src/app.ts')
  })
})
