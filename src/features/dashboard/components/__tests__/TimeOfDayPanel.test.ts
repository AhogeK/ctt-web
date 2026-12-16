import { describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '@vue/test-utils'
import { mockChart, mockInitCalls, motionAnimationStates } from './chart-test-helpers'
import TimeOfDayPanel from '../TimeOfDayPanel.vue'

// The composable resolves through TanStack Query — stub it to feed data.
const { mockDistributionData } = vi.hoisted(() => {
  const state: { value: unknown } = { value: undefined }
  return {
    mockDistributionData: {
      get value(): unknown {
        return state.value
      },
      set value(v: unknown) {
        state.value = v
      },
    },
  }
})

vi.mock('@/composables/useStats', () => ({
  useStatsDistribution: () => ({
    data: mockDistributionData,
    isPending: { value: false },
    isError: { value: false },
    refetch: vi.fn<() => Promise<unknown>>(),
  }),
}))

beforeEach(() => {
  mockDistributionData.value = undefined
})

function timeOfDayFor(entries: Array<[name: string, seconds: number]>): void {
  mockDistributionData.value = {
    type: 'TIME_OF_DAY',
    entries: entries.map(([name, seconds]) => ({ name, seconds })),
  }
}

describe('TimeOfDayPanel', () => {
  it('initializes ECharts once on mount', () => {
    timeOfDayFor([
      ['NIGHT', 0],
      ['MORNING', 3600],
      ['DAYTIME', 0],
      ['EVENING', 0],
    ])
    mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    expect(mockInitCalls()).toHaveLength(1)
  })

  it('builds a stacked capsule of visible segments in clock order', async () => {
    timeOfDayFor([
      // Backend returns by duration descending — normalize to clock order.
      ['EVENING', 900],
      ['MORNING', 3600],
    ])
    mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    const option = mockChart.setOption.mock.calls[0]![0]
    if (typeof option !== 'object' || option === null || !('series' in option)) {
      throw new TypeError('setOption payload missing series')
    }
    // Zero-width buckets drop out of the strip; survivors keep clock order.
    const { series } = option
    if (!Array.isArray(series)) throw new TypeError('series not an array')
    expect(series).toHaveLength(2)
    expect(series[0]).toMatchObject({ data: [{ value: 3600 }] }) // Morning first (clock)
    expect(series[1]).toMatchObject({ data: [{ value: 900 }] }) // Evening last
    // All segments share one stack so widths are honest shares of the total
    expect(series.every((s) => 'stack' in s && s.stack === 'tod')).toBe(true)
  })

  it('rounds only the two outer ends, leaving inner ones square', async () => {
    // Three survivors exercise the branch the other cases miss: the middle
    // segment must stay square, or the capsule reads as beads on a string.
    timeOfDayFor([
      ['NIGHT', 3600],
      ['MORNING', 3600],
      ['DAYTIME', 3600],
    ])
    mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    const option = mockChart.setOption.mock.calls[0]![0]
    if (typeof option !== 'object' || option === null || !('series' in option)) {
      throw new TypeError('setOption payload missing series')
    }
    const { series } = option
    if (!Array.isArray(series)) throw new TypeError('series not an array')
    expect(series).toMatchObject([
      { itemStyle: { borderRadius: [12, 0, 0, 12] } }, // Night — left end of the strip
      { itemStyle: { borderRadius: [0, 0, 0, 0] } }, // Morning — interior, square both sides
      { itemStyle: { borderRadius: [0, 12, 12, 0] } }, // Daytime — right end of the strip
    ])
  })

  it('keeps a lone segment fully rounded', async () => {
    timeOfDayFor([['NIGHT', 7200]])
    mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    expect(mockChart.setOption).toHaveBeenCalled()
    const option = mockChart.setOption.mock.calls[0]![0]
    if (typeof option !== 'object' || option === null || !('series' in option)) {
      throw new TypeError('setOption payload missing series')
    }
    const { series } = option
    if (!Array.isArray(series)) throw new TypeError('series not an array')
    expect(series).toHaveLength(1)
    expect(series[0]).toMatchObject({ itemStyle: { borderRadius: [12, 12, 12, 12] } })
  })

  it('renders 100% when a single bucket holds all the duration', async () => {
    timeOfDayFor([
      ['NIGHT', 7200],
      ['Morning', 0],
      ['DAYTIME', 0],
      ['EVENING', 0],
    ])
    const wrapper = mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    expect(wrapper.text()).toContain('100%')
    expect(wrapper.text()).toContain('Night') // display label
  })

  it('places segment seams on the exact share boundaries, not rounded ones', () => {
    // 1h / 1h / 1h / 5h → shares 12.5 / 12.5 / 12.5 / 62.5. Those round to 13,
    // but ECharts sizes the segments from the SECONDS, so rounded cumulative
    // positions would drift off the colour boundary the seam exists to draw.
    timeOfDayFor([
      ['NIGHT', 3600],
      ['MORNING', 3600],
      ['DAYTIME', 3600],
      ['EVENING', 5 * 3600],
    ])
    const wrapper = mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    const seams = wrapper
      .findAll('[data-testid="tod-seam"]')
      .map((s) => (s.attributes('style') ?? '').match(/left:\s*([\d.]+)%/)?.[1])
    expect(seams).toEqual(['12.5', '25', '37.5'])
    wrapper.unmount()
  })

  it('exposes an a11y label with the total and bucket percentages', () => {
    timeOfDayFor([
      ['NIGHT', 1800],
      ['MORNING', 3600],
      ['DAYTIME', 1800],
      ['EVENING', 0],
    ])
    const wrapper = mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    const label = wrapper.find('[role="img"]').attributes('aria-label')
    expect(label).toContain('Time of day:')
    expect(label).toContain('Morning')
    expect(label).toContain('Total')
  })

  it('renders duration labels with zero-value dash', () => {
    timeOfDayFor([
      ['NIGHT', 0],
      ['Morning', 0],
      ['DAYTIME', 0],
      ['EVENING', 0],
    ])
    const wrapper = mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    // Silent buckets render em dash, not "0s"
    expect(wrapper.text()).toContain('—')
  })

  it('TimeOfDayPanel disables ECharts animation under reduced motion and restores it for full', async () => {
    timeOfDayFor([['NIGHT', 3600]])
    const states = await motionAnimationStates(() =>
      mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } }),
    )
    expect(states).toEqual({ reduced: false, full: true })
  })

  it('disposes the chart on unmount', () => {
    timeOfDayFor([
      ['NIGHT', 0],
      ['MORNING', 3600],
      ['DAYTIME', 0],
      ['EVENING', 0],
    ])
    const wrapper = mount(TimeOfDayPanel, { props: { deviceId: null, ideName: null } })
    wrapper.unmount()
    expect(mockChart.dispose).toHaveBeenCalledTimes(1)
  })
})
