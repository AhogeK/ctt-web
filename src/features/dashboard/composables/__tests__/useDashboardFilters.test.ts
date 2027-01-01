import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { reactive } from 'vue'
import {
  ALL_TIME_START,
  formatDate,
  inferPreset,
  resolvePresetRange,
  useDashboardFilters,
} from '../useDashboardFilters'

// ==========================================
// vue-router mocks (URL query is the filter source of truth)
// ==========================================

const routeQuery = reactive<Record<string, unknown>>({})
const mockReplace = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<unknown>>())

vi.mock('vue-router', () => ({
  useRoute: vi.fn<() => { query: Record<string, unknown> }>(() => ({ query: routeQuery })),
  useRouter: vi.fn<() => { replace: typeof mockReplace }>(() => ({ replace: mockReplace })),
}))

beforeEach(() => {
  for (const key of Object.keys(routeQuery)) delete routeQuery[key]
  mockReplace.mockClear()
})

describe('formatDate', () => {
  it('formats a date as yyyy-MM-dd in local time', () => {
    expect(formatDate(new Date(2026, 8, 1))).toBe('2026-09-01')
    expect(formatDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('resolvePresetRange', () => {
  // Noon, not local midnight: the 90d window's 89*24h subtraction can cross a
  // DST change and would otherwise land a day early in some timezones.
  const now = new Date(2026, 8, 15, 12) // 2026-09-15

  it('month spans the first day of the month to today', () => {
    expect(resolvePresetRange('month', now)).toEqual({ start: '2026-09-01', end: '2026-09-15' })
  })

  it('90d spans 89 days back to today (inclusive)', () => {
    expect(resolvePresetRange('90d', now)).toEqual({ start: '2026-06-18', end: '2026-09-15' })
  })

  it('all time spans the fixed lower bound to today', () => {
    expect(resolvePresetRange('all', now)).toEqual({ start: ALL_TIME_START, end: '2026-09-15' })
  })
})

describe('inferPreset', () => {
  const now = new Date(2026, 8, 15, 12)

  it('maps matching ranges back to their preset', () => {
    expect(inferPreset('2026-09-01', '2026-09-15', now)).toBe('month')
    expect(inferPreset('2026-06-18', '2026-09-15', now)).toBe('90d')
    expect(inferPreset('2026-01-01', '2026-09-15', now)).toBe('year')
    expect(inferPreset(ALL_TIME_START, '2026-09-15', now)).toBe('all')
  })

  it('returns custom for unmatched or partial ranges', () => {
    expect(inferPreset('2026-09-10', '2026-09-15', now)).toBe('custom')
    expect(inferPreset(undefined, '2026-09-15', now)).toBe('custom')
    expect(inferPreset('2026-09-01', undefined, now)).toBe('custom')
  })

  it('prefers the wider preset when presets resolve to the same range', () => {
    // All of January: month and year resolve to the same range (both start
    // Jan 1 and end today), so the label must stay "year" all month instead
    // of flipping when the ranges diverge on Feb 1.
    const jan1 = new Date(2027, 0, 1)
    expect(resolvePresetRange('month', jan1)).toEqual({ start: '2027-01-01', end: '2027-01-01' })
    expect(resolvePresetRange('year', jan1)).toEqual({ start: '2027-01-01', end: '2027-01-01' })
    expect(inferPreset('2027-01-01', '2027-01-01', jan1)).toBe('year')

    const jan31 = new Date(2027, 0, 31)
    expect(resolvePresetRange('month', jan31)).toEqual({ start: '2027-01-01', end: '2027-01-31' })
    expect(resolvePresetRange('year', jan31)).toEqual({ start: '2027-01-01', end: '2027-01-31' })
    expect(inferPreset('2027-01-01', '2027-01-31', jan31)).toBe('year')

    // In February the ranges diverge and each preset maps back to itself.
    const feb1 = new Date(2027, 1, 1)
    expect(inferPreset('2027-01-01', '2027-02-01', feb1)).toBe('year')
    expect(inferPreset('2027-02-01', '2027-02-01', feb1)).toBe('month')

    // 90d and year coincide around Mar 31 (2027 is not a leap year): year wins.
    // Noon, not local midnight, so the 90d window's 89*24h subtraction across a
    // DST change lands on the same calendar day in every timezone.
    const mar31 = new Date(2027, 2, 31, 12)
    expect(resolvePresetRange('90d', mar31)).toEqual({ start: '2027-01-01', end: '2027-03-31' })
    expect(inferPreset('2027-01-01', '2027-03-31', mar31)).toBe('year')
  })
})

describe('useDashboardFilters', () => {
  it('exposes unset filters when the URL has no query params', () => {
    const { deviceId, preset } = useDashboardFilters()

    // deviceId/ideName surface as null when no filter is set.
    expect(deviceId.value).toBeNull()
    // No URL params → the default All time view.
    expect(preset.value).toBe('all')
  })

  it('reads filters from URL query params', () => {
    // `all` is the one preset whose range never coincides with another, so its
    // round-trip is immune to the run date (in January both month and year
    // resolve to Jan 1 → today and the wider year wins).
    const range = resolvePresetRange('all')
    Object.assign(routeQuery, { start: range.start, end: range.end, deviceId: '550e8400-e29b-41d4-a716-446655440000' })
    const { start, end, deviceId, preset } = useDashboardFilters()

    expect(start.value).toBe(range.start)
    expect(end.value).toBe(range.end)
    expect(deviceId.value).toBe('550e8400-e29b-41d4-a716-446655440000')
    expect(preset.value).toBe('all')
  })

  it('handles array query values by taking the first entry', () => {
    Object.assign(routeQuery, { start: ['2026-01-01', '2025-01-01'] })
    const { start } = useDashboardFilters()
    expect(start.value).toBe('2026-01-01')
  })

  it('applyPreset writes the resolved range to the URL via replace', () => {
    const { applyPreset } = useDashboardFilters()

    applyPreset('year')

    const range = resolvePresetRange('year')
    expect(mockReplace).toHaveBeenCalledWith({ query: { start: range.start, end: range.end } })
  })

  it('applyPreset("all") clears the range params from the URL', () => {
    Object.assign(routeQuery, { deviceId: 'dev-1' })
    const { applyPreset } = useDashboardFilters()

    applyPreset('all')

    expect(mockReplace).toHaveBeenCalledWith({ query: { deviceId: 'dev-1' } })
  })

  it('applyPreset preserves unrelated query params and drops undefined ones', () => {
    Object.assign(routeQuery, { deviceId: 'dev-1', stale: 'keep' })
    const { applyPreset, deviceId } = useDashboardFilters()

    applyPreset('month')

    const range = resolvePresetRange('month')
    expect(mockReplace).toHaveBeenCalledWith({
      query: { deviceId: 'dev-1', stale: 'keep', start: range.start, end: range.end },
    })
    // deviceId stays readable after the replace.
    expect(deviceId.value).toBe('dev-1')
  })

  it('setDateRange writes explicit dates and can clear them', () => {
    const { setDateRange } = useDashboardFilters()

    setDateRange('2026-07-01', '2026-07-31')
    expect(mockReplace).toHaveBeenLastCalledWith({ query: { start: '2026-07-01', end: '2026-07-31' } })

    setDateRange(undefined, undefined)
    expect(mockReplace).toHaveBeenLastCalledWith({ query: {} })
  })

  it('setDevice filters to a device and null clears the filter', () => {
    const { setDevice } = useDashboardFilters()

    setDevice('550e8400-e29b-41d4-a716-446655440000')
    expect(mockReplace).toHaveBeenLastCalledWith({ query: { deviceId: '550e8400-e29b-41d4-a716-446655440000' } })

    setDevice(null)
    expect(mockReplace).toHaveBeenLastCalledWith({ query: {} })
  })

  it('preset reacts to query changes', () => {
    const { preset } = useDashboardFilters()

    const year = resolvePresetRange('year')
    Object.assign(routeQuery, { start: year.start, end: year.end })
    expect(preset.value).toBe('year')

    // 2nd of this month: provably never a preset start (month starts on the
    // 1st; 90d start is always earlier than this month; year starts Jan 1;
    // all uses the fixed lower bound) — immune to run-date collisions.
    const now = new Date()
    const customStart = formatDate(new Date(now.getFullYear(), now.getMonth(), 2))
    const today = formatDate(now)
    Object.assign(routeQuery, { start: customStart, end: today })
    expect(preset.value).toBe('custom')
  })

  it('setHeatmapYear holds the year locally and never touches the URL', () => {
    const { heatmapYear, setHeatmapYear } = useDashboardFilters()

    setHeatmapYear(2025)
    expect(heatmapYear.value).toBe(2025)

    setHeatmapYear(null)
    expect(heatmapYear.value).toBeNull()

    // The regression guard for the whole point of local state: a panel-scoped
    // change must NOT become a route update, because that re-renders
    // RouterView and the entire layout chain around a single card.
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('setTrendMonth holds the month locally and never touches the URL', () => {
    const { trendMonth, setTrendMonth } = useDashboardFilters()

    setTrendMonth('2026-08')
    expect(trendMonth.value).toBe('2026-08')

    setTrendMonth(null)
    expect(trendMonth.value).toBeNull()

    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('setLongTermYear holds the year locally and never touches the URL', () => {
    const { longTermYear, setLongTermYear } = useDashboardFilters()

    setLongTermYear(2025)
    expect(longTermYear.value).toBe(2025)

    setLongTermYear(null)
    expect(longTermYear.value).toBeNull()

    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('keeps panel windows independent of the filter-bar range', () => {
    const { trendMonth, heatmapYear, longTermYear, setTrendMonth, setHeatmapYear, setLongTermYear, setDateRange } =
      useDashboardFilters()

    setTrendMonth('2026-08')
    setHeatmapYear(2025)
    setLongTermYear(2024)
    setDateRange('2026-01-01', '2026-03-31')

    // Range changes go to the URL (page-level); the panel windows do not, and
    // are not disturbed by it.
    expect(mockReplace).toHaveBeenLastCalledWith({ query: { start: '2026-01-01', end: '2026-03-31' } })
    expect(trendMonth.value).toBe('2026-08')
    expect(heatmapYear.value).toBe(2025)
    expect(longTermYear.value).toBe(2024)
  })

  it('defaults every panel window to its rolling view', () => {
    const { heatmapYear, trendMonth, longTermYear } = useDashboardFilters()

    // null = "no panel window chosen": the heatmap shows 12 months, the trend
    // 30 days, the long-term trend 12 months.
    expect(heatmapYear.value).toBeNull()
    expect(trendMonth.value).toBeNull()
    expect(longTermYear.value).toBeNull()
  })
})
