import { afterEach, beforeEach, vi } from 'vite-plus/test'
import { nextTick, reactive } from 'vue'
import type { VueWrapper } from '@vue/test-utils'

/**
 * Shared ECharts/motion/theme mocks for the dashboard chart component tests.
 * The ECharts instance is mocked because jsdom has no canvas; the motion and
 * theme stores are reactive so tests can toggle them and observe re-renders.
 */
const hoisted = vi.hoisted(() => {
  const mockChart = {
    setOption: vi.fn<(option: unknown, notMerge?: boolean) => void>(),
    resize: vi.fn<() => void>(),
    dispose: vi.fn<() => void>(),
    convertToPixel: vi.fn<(finder: { xAxisIndex?: number; yAxisIndex?: number }, value: unknown) => number>(() => 100),
  }
  const mockInit = vi.fn<() => typeof mockChart>(() => mockChart)
  const refs: {
    motion?: { isReduced: boolean }
    theme?: { isDark: boolean }
  } = {}
  return { mockChart, mockInit, refs }
})

export const mockChart = hoisted.mockChart
export const mockInit = hoisted.mockInit
export const motion = reactive({ isReduced: false })
export const theme = reactive({ isDark: false })
hoisted.refs.motion = motion
hoisted.refs.theme = theme

export function mockInitCalls() {
  return hoisted.mockInit.mock.calls
}

vi.mock('echarts/core', () => ({
  init: hoisted.mockInit,
  graphic: {
    LinearGradient: class {
      stops: Array<{ offset: number; color: string }>
      constructor(_x: number, _y: number, _x2: number, _y2: number, stops: Array<{ offset: number; color: string }>) {
        this.stops = stops
      }
    },
  },
}))

vi.mock('@/stores/theme', () => ({
  useThemeStore: () => hoisted.refs.theme!,
}))

vi.mock('@/stores/motion', () => ({
  useMotionStore: () => hoisted.refs.motion!,
}))

vi.mock('@/components/charts/echarts-setup', () => ({}))

function animationSetting(): unknown {
  for (const call of [...mockChart.setOption.mock.calls].reverse()) {
    const option = call[0]
    if (typeof option === 'object' && option !== null && 'animation' in option) {
      return option.animation
    }
  }
  throw new TypeError('setOption payload missing animation')
}

export async function motionAnimationStates(
  mountChart: () => VueWrapper,
): Promise<{ reduced: unknown; full: unknown }> {
  motion.isReduced = true
  const wrapper = mountChart()
  try {
    await nextTick()
    const reduced = animationSetting()

    motion.isReduced = false
    await nextTick()
    const full = animationSetting()
    return { reduced, full }
  } finally {
    wrapper.unmount()
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  motion.isReduced = false
  theme.isDark = false
})

afterEach(() => {
  vi.restoreAllMocks()
})
