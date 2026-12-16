import { describe, expect, it } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { mockChart, mockInitCalls, motionAnimationStates } from './chart-test-helpers'
import TrendChart from '../TrendChart.vue'
import type { DailyStatPoint } from '@/lib/schemas/stats.schema'

function points(n: number): DailyStatPoint[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(2026, 7, 5 + i)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { date: iso, seconds: i === 23 ? 3600 : i % 7 === 0 ? 600 : 0 }
  })
}

describe('TrendChart', () => {
  it('TrendChart disables ECharts animation under reduced motion and restores it for full', async () => {
    const states = await motionAnimationStates(() => mount(TrendChart, { props: { points: points(30) } }))
    expect(states).toEqual({ reduced: false, full: true })
  })

  it('initializes ECharts on mount and renders the series', () => {
    mount(TrendChart, { props: { points: points(30) } })
    expect(mockInitCalls()).toHaveLength(1)
    // Two setOption passes: chart option, then the graphic grid overlay.
    expect(mockChart.setOption).toHaveBeenCalledTimes(2)
  })

  it('re-renders when the points change (no re-init)', async () => {
    const wrapper = mount(TrendChart, { props: { points: points(30) } })
    expect(mockInitCalls()).toHaveLength(1)

    await wrapper.setProps({ points: points(31) })
    expect(mockInitCalls()).toHaveLength(1) // instance survives
    // 2 passes per render × 2 renders.
    expect(mockChart.setOption).toHaveBeenCalledTimes(4)
  })

  it('picks an explicit equidistant scale; peak on a gridline gets headroom', async () => {
    mount(TrendChart, { props: { points: points(30) } }) // max = 3600s = 1h
    const option = mockChart.setOption.mock.calls[0]![0] as {
      yAxis: { min: number; max: number; interval: number; splitLine: { show: boolean } }
    }
    expect(option.yAxis.min).toBe(0)
    // 1h peak lands EXACTLY on the 1h gridline → one extra step: ceiling 1.25h.
    expect(option.yAxis.interval).toBe(900)
    expect(option.yAxis.max).toBe(4500)
    // Native split lines are off — the ramp is hand-drawn via `graphic`.
    expect(option.yAxis.splitLine.show).toBe(false)
  })

  it('draws the grid as graphic lines fading bottom→top', async () => {
    mount(TrendChart, { props: { points: points(30) } }) // max = 1h → 6 gridlines
    // Second setOption call carries the graphic group.
    const second = mockChart.setOption.mock.calls[1]![0] as {
      graphic: Array<{ children: Array<{ style: { stroke: string } }> }>
    }
    const children = second.graphic[0]!.children
    const alphas = children.map((c) => Number(c.style.stroke.match(/([\d.]+)\)$/)![1]!))
    expect(alphas[0]!).toBeLessThan(alphas[alphas.length - 1]!)
  })

  it('exposes an a11y label covering the rendered window', () => {
    const wrapper = mount(TrendChart, { props: { points: points(30) } })
    const label = wrapper.find('[role="img"]').attributes('aria-label')
    expect(label).toContain('30 days')
    expect(label).toContain('2026-08-05')
    expect(label).toContain('2026-09-03')
  })

  it('escapes server date strings in the tooltip HTML', () => {
    const payload = '<img src=x onerror=alert(1)>'
    mount(TrendChart, { props: { points: [{ date: payload, seconds: 3600 }] } })
    const option = mockChart.setOption.mock.calls[0]![0] as {
      tooltip: { formatter: (params: Array<{ dataIndex: number }>) => string }
    }
    const html = option.tooltip.formatter([{ dataIndex: 0 }])
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).not.toContain('<img')
  })

  it('disposes the chart and observer on unmount', async () => {
    const wrapper = mount(TrendChart, { props: { points: points(30) } })
    expect(mockInitCalls()).toHaveLength(1)
    wrapper.unmount()
    expect(mockChart.dispose).toHaveBeenCalledTimes(1)
  })
})
