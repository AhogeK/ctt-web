import { describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { mockChart, motionAnimationStates } from './chart-test-helpers'
import HeatmapChart from '../HeatmapChart.vue'
import type { DailyStatPoint } from '@/lib/schemas/stats.schema'

vi.mock('@/composables/useStats', () => ({
  useStatsStreaks: () => ({ data: { value: undefined } }),
}))

function points(): DailyStatPoint[] {
  return [
    { date: '2026-08-04', seconds: 600 },
    { date: '2026-08-05', seconds: 3600 },
  ]
}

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

  it('HeatmapChart disables ECharts animation under reduced motion and restores it for full', async () => {
    const states = await motionAnimationStates(() =>
      mount(HeatmapChart, { props: { points: points(), deviceId: null, ideName: null } }),
    )
    expect(states).toEqual({ reduced: false, full: true })
  })
})
