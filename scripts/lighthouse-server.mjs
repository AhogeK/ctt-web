#!/usr/bin/env node
/**
 * Serves the production build for the Lighthouse gate with a mocked API on the same origin.
 *
 * The audited pages fetch from `VITE_API_BASE_URL`, which is `/ctt-server` in a production build,
 * and the real backend is not available to a CI runner. Running Vite's preview server and mounting
 * a fixture API under that prefix keeps everything else exactly what ships: the hashed chunks, the
 * pre-paint theme script, the SPA fallback and gzip compression all come from `vp preview`.
 *
 * The fixture shapes mirror the ctt-server DTOs and the E2E fixtures in `e2e/fixtures/`. They are
 * deterministic — same dates, same durations — so two runs on the same build produce the same layout
 * and the CLS/LCP numbers are comparable across runs. Only the endpoints the four audited pages
 * request on load are answered; anything else gets an empty success envelope, which the app renders
 * as its own empty/error state rather than failing to mount.
 */
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = 4173
const USER_ID = '11111111-1111-4111-8111-111111111111'
const ACCESS_TOKEN = 'mock-access-token-eyJhbGciOiJIUzI1NiJ9.payload.signature'

/** `RestApiResponse<T>` envelope, matching `RestApiResponseSchema`. */
const envelope = (data) => ({ success: true, message: 'Success', data, timestamp: new Date().toISOString() })

const tokens = {
  userId: USER_ID,
  accessToken: ACCESS_TOKEN,
  refreshToken: 'mock-refresh-token-d4f5e6a7b8c9d0e1f2a3b4c5d6e7f8a9',
  expiresIn: 3600,
  tokenType: 'Bearer',
  termsExpired: false,
}

const profile = {
  id: USER_ID,
  email: 'lighthouse@example.com',
  displayName: 'Lighthouse User',
  emailVerified: true,
  emailChangePending: false,
  hasPassword: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastLoginAt: '2026-12-13T00:00:00.000Z',
  termsVersion: 'v1',
}

const yyyyMmDd = (year, month, day) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

/** Seconds coded on a day of the year: a deterministic workday-like profile, zero on some days. */
const secondsOn = (dayOfYear) => {
  const weekday = (dayOfYear + 3) % 7 // 2026-01-01 is a Thursday
  if (weekday >= 5) return dayOfYear % 3 === 0 ? 5400 : 0
  if (dayOfYear % 11 === 0) return 0
  return 3600 + ((dayOfYear * 613) % 14400)
}

function buildFixtures() {
  const now = new Date()
  const year = now.getUTCFullYear()
  const heatmap = []
  const start = new Date(Date.UTC(year, 0, 1))
  for (let day = 1, cursor = start; cursor <= now; day += 1, cursor = new Date(Date.UTC(year, 0, 1 + day))) {
    heatmap.push({ date: yyyyMmDd(year, cursor.getUTCMonth() + 1, cursor.getUTCDate()), seconds: secondsOn(day) })
  }

  const months = []
  for (let offset = 0; offset < 12; offset += 1) {
    const cursor = new Date(Date.UTC(year, now.getUTCMonth() - offset, 1))
    months.push(`${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`)
  }

  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    averageSeconds: hour >= 9 && hour <= 18 ? 600 + ((hour * 277) % 2400) : hour < 6 ? 0 : 120 + ((hour * 131) % 600),
  }))

  const weekHourPoints = []
  for (let dayOfWeek = 1; dayOfWeek <= 7; dayOfWeek += 1) {
    for (let hour = 0; hour < 24; hour += 1) {
      const averageSeconds =
        dayOfWeek <= 5 && hour >= 9 && hour <= 19
          ? 240 + ((dayOfWeek * 97 + hour * 53) % 1800)
          : (hour * 31 + dayOfWeek * 17) % 240
      if (averageSeconds > 0) weekHourPoints.push({ dayOfWeek, hour, averageSeconds })
    }
  }

  const hourlyDays = Array.from({ length: 21 }, (_, index) => {
    const cursor = new Date(now.getTime() - index * 86_400_000)
    return {
      date: yyyyMmDd(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, cursor.getUTCDate()),
      hourlySeconds: Array.from({ length: 24 }, (_, hour) =>
        hour >= 8 && hour <= 22 ? (index * 61 + hour * 43) % 3600 : 0,
      ),
    }
  })

  const recent = Array.from({ length: 20 }, (_, index) => {
    const startMinutes = new Date(now.getTime() - index * 5 * 3_600_000)
    const durationSeconds = 900 + ((index * 419) % 5400)
    return {
      sessionId: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      sessionUuid: `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      projectName: ['ctt-web', 'ctt-server', 'code-time-tracker', 'docs'][index % 4],
      language: ['TypeScript', 'Java', 'Python', 'Rust'][index % 4],
      startTime: startMinutes.toISOString(),
      endTime: new Date(startMinutes.getTime() + durationSeconds * 1000).toISOString(),
      durationSeconds,
    }
  })

  const distributions = {
    LANGUAGES: [
      { name: 'TypeScript', seconds: 486_000 },
      { name: 'Java', seconds: 212_400 },
      { name: 'Python', seconds: 96_300 },
      { name: 'Rust', seconds: 41_800 },
      { name: 'Unknown', seconds: 7_200 },
    ],
    PROJECTS: [
      { name: 'ctt-web', seconds: 302_000 },
      { name: 'ctt-server', seconds: 214_000 },
      { name: 'code-time-tracker', seconds: 128_400 },
      { name: 'docs', seconds: 36_000 },
    ],
    IDES: [
      { name: 'IntelliJ IDEA', seconds: 430_000 },
      { name: 'VS Code', seconds: 310_000 },
      { name: 'Zed', seconds: 94_000 },
    ],
    DEVICES: [
      { name: 'MacBook Pro 14"', seconds: 612_000 },
      { name: 'Office Linux', seconds: 198_000 },
      { name: 'Unknown device', seconds: 24_000 },
    ],
    TIME_OF_DAY: [
      { name: 'Morning', seconds: 214_000 },
      { name: 'Afternoon', seconds: 328_000 },
      { name: 'Evening', seconds: 196_000 },
      { name: 'Night', seconds: 68_000 },
    ],
    WEEKDAY: [
      { name: 'Monday', seconds: 96_000 },
      { name: 'Tuesday', seconds: 128_000 },
      { name: 'Wednesday', seconds: 142_000 },
      { name: 'Thursday', seconds: 118_000 },
      { name: 'Friday', seconds: 104_000 },
      { name: 'Saturday', seconds: 38_000 },
      { name: 'Sunday', seconds: 22_000 },
    ],
  }

  return {
    summary: {
      today: 5_940,
      dailyAverage: 10_260,
      thisWeek: 31_180,
      thisMonth: 84_620,
      thisYear: 812_400,
      total: 5_868_000,
      comparisons: {
        today: { previousSeconds: 4_800, changePercent: 23.75 },
        dailyAverage: { previousSeconds: 9_900, changePercent: 3.64 },
        thisWeek: { previousSeconds: 35_400, changePercent: -11.92 },
        thisMonth: { previousSeconds: 78_000, changePercent: 8.49 },
        thisYear: { previousSeconds: 702_000, changePercent: 15.73 },
      },
    },
    months,
    years: [year - 1, year],
    heatmap,
    hourly: { points: hourly, activeDays: 214 },
    hourlyDays: { days: hourlyDays, activeDays: 214 },
    weekHour: {
      points: weekHourPoints,
      weekdayCounts: { 1: 31, 2: 30, 3: 31, 4: 30, 5: 31, 6: 28, 7: 28 },
    },
    recent,
    distributions,
  }
}

const fixtures = buildFixtures()

const routes = {
  'POST /v1/auth/login': () => tokens,
  'POST /v1/auth/refresh': () => tokens,
  'POST /v1/auth/logout-all': () => null,
  'POST /v1/auth/passkey/options': () => null,
  'GET /v1/config/public': () => ({ termsVersion: '1', captchaSiteKey: null }),
  'GET /v1/users/me': () => profile,
  'GET /v1/users/me/email/status': () => ({
    email: profile.email,
    emailVerified: true,
    emailChangePending: false,
    pendingNewEmail: null,
  }),
  'GET /v1/auth/oauth/accounts': () => {
    const accounts = [
      {
        provider: 'github',
        providerLogin: 'lighthouse-user',
        providerEmail: profile.email,
        createdAt: '2026-01-02T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
    ]
    return { accounts }
  },
  'GET /v1/devices': () => [
    {
      id: '22222222-2222-4222-8222-222222222222',
      deviceName: 'MacBook Pro 14"',
      platform: 'macOS',
      ideName: 'IntelliJ IDEA',
      ideVersion: '2026.1',
      appVersion: '0.78.3',
      createdAt: '2026-01-03T09:00:00.000Z',
      lastSeenAt: '2026-12-13T09:00:00.000Z',
      revokedAt: null,
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      deviceName: 'Office Linux',
      platform: 'Linux',
      ideName: 'VS Code',
      ideVersion: '1.99.0',
      appVersion: '0.78.3',
      createdAt: '2026-03-11T09:00:00.000Z',
      lastSeenAt: '2026-12-12T18:00:00.000Z',
      revokedAt: null,
    },
  ],
  'GET /v1/stats/summary': () => fixtures.summary,
  'GET /v1/stats/heatmap': () => ({ points: fixtures.heatmap }),
  'GET /v1/stats/heatmap-years': () => fixtures.years,
  'GET /v1/stats/heatmap-months': () => fixtures.months,
  'GET /v1/stats/hourly': () => fixtures.hourly,
  'GET /v1/stats/hourly-days': () => fixtures.hourlyDays,
  'GET /v1/stats/week-hour': () => fixtures.weekHour,
  'GET /v1/stats/recent': () => fixtures.recent,
  'GET /v1/stats/ide-filters': () => ['IntelliJ IDEA', 'VS Code', 'Zed'],
  'GET /v1/stats/streaks': () => ({ current: 4, max: 37 }),
  'GET /v1/stats/achievements': () => [],
}

/** Map a requested distribution dimension to its fixture buckets. */
function distribution(type) {
  const key = type?.toUpperCase() ?? 'LANGUAGES'
  const entries = fixtures.distributions[key] ?? fixtures.distributions.LANGUAGES
  return { type: key, entries }
}

function respond(request, response) {
  const url = new URL(request.url ?? '/', 'http://localhost')
  // The proxy forwards the path with its mount prefix; the fixture table is keyed without it.
  const pathname = url.pathname.replace(/^\/(?:ctt-server\/)?api/, '')
  const method = request.method ?? 'GET'
  const key = `${method} ${pathname}`

  let data = null
  if (pathname === '/v1/stats/distribution') data = distribution(url.searchParams.get('type'))
  else if (key in routes) data = routes[key]()

  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(envelope(data)))
}

// A separate loopback server, reached through Vite's proxy middleware. Appending a middleware to the
// preview server would run after its SPA fallback, which answers every unknown path with index.html
// before the fixture handler is reached.
const api = createServer(respond)
await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve))
const address = api.address()
const apiPort = typeof address === 'object' && address ? address.port : 0

await preview({
  configFile: join(root, 'vite.config.ts'),
  preview: {
    port: PORT,
    strictPort: true,
    proxy: {
      '/ctt-server': `http://127.0.0.1:${apiPort}`,
      // A build made with the development base URL asks for `/api/v1/...` on the same origin.
      '/api': `http://127.0.0.1:${apiPort}`,
    },
  },
})

// The `preview()` API does not print its URLs the way the CLI does, so LHCI has nothing to match
// on. This line is the ready marker `lighthouserc.cjs` waits for.
process.stdout.write(`Lighthouse preview ready on http://localhost:${PORT}/\n`)
