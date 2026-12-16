import { describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import HeatmapChart from '../HeatmapChart.vue'
import type { DailyStatPoint } from '@/lib/schemas/stats.schema'

// ==========================================
// Mocks — ECharts init/resize/dispose + ResizeObserver (jsdom has neither)
// ==========================================

const { mockChart, mockInit } = vi.hoisted(() => {
  const mockChart = {
    setOption: vi.fn<(option: unknown, notMerge?: boolean) => void>(),
    resize: vi.fn<() => void>(),
    dispose: vi.fn<() => void>(),
  }
  const mockInit = vi.fn<() => typeof mockChart>(() => mockChart)
  return { mockChart, mockInit }
})
vi.mock('echarts/core', () => ({ init: mockInit }))

class MockResizeObserver {
  observe = vi.fn<(target: Element) => void>()
  disconnect = vi.fn<() => void>()
}
vi.stubGlobal('ResizeObserver', MockResizeObserver)

vi.mock('@/stores/theme', () => ({
  useThemeStore: vi.fn<() => { isDark: boolean }>(() => ({ isDark: false })),
}))

vi.mock('@/components/charts/echarts-setup', () => ({}))

vi.mock('@/composables/useStats', () => ({
  useStatsStreaks: () => ({ data: ref(undefined) }),
}))

function points(): DailyStatPoint[] {
  return [
    { date: '2026-08-04', seconds: 600 },
    { date: '2026-08-05', seconds: 3600 },
  ]
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('HeatmapChart', () => {
  it('escapes server date strings in the tooltip HTML', () => {
    const wrapper = mount(HeatmapChart, {
      props: { points: points(), deviceId: null, ideName: null },
    })
    const option = mockChart.setOption.mock.calls[0]![0] as {
      tooltip: { formatter: (params: { data: { date?: string; seconds?: number } }) => string }
    }
    const payload = '<img src=x onerror=alert(1)>'
    const html = option.tooltip.formatter({ data: { date: payload, seconds: 60 } })

    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).not.toContain('<img')
    expect(html).toContain('coded')
    wrapper.unmount()
  })

  it('keeps the weekday heading for valid dates', () => {
    const wrapper = mount(HeatmapChart, {
      props: { points: points(), deviceId: null, ideName: null },
    })
    const option = mockChart.setOption.mock.calls[0]![0] as {
      tooltip: { formatter: (params: { data: { date?: string; seconds?: number } }) => string }
    }
    const html = option.tooltip.formatter({ data: { date: '2026-08-05', seconds: 60 } })
    expect(html).toContain('<b>Wed, 2026-08-05</b>')
    wrapper.unmount()
  })
})
