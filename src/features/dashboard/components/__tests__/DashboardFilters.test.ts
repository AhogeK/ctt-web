import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { ref } from 'vue'
import DashboardFilters from '../DashboardFilters.vue'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { setLocale } from '@/i18n'
import type { DateRangePreset } from '../../composables/useDashboardFilters'

// The picker portals its calendar; the component's own structure is what these
// assertions read, so the portal target is stubbed to mount inline.
vi.mock('@/components/ui/popover', () => ({
  Popover: { props: ['open'], emits: ['update:open'], template: '<div><slot /></div>' },
  PopoverTrigger: { props: ['asChild'], template: '<div><slot /></div>' },
  PopoverContent: {
    emits: ['openAutoFocus', 'closeAutoFocus'],
    template: '<div><slot /></div>',
  },
}))

vi.mock('@lucide/vue', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    CalendarRange: { template: '<svg data-testid="icon-calendar" />' },
  }
})

vi.mock('@/composables/useDevices', () => ({
  useDevices: () => ({
    data: ref([]),
  }),
}))

vi.mock('@/composables/useStats', () => ({
  useStatsIdeFilters: () => ({
    data: ref(['IntelliJ IDEA', 'PyCharm']),
  }),
}))

const defaults = { preset: 'year' as DateRangePreset, deviceId: null, ideName: null }

type FilterOverrides = {
  preset?: DateRangePreset
  start?: string
  end?: string
  deviceId?: string | null
  ideName?: string | null
}

function mountFilters(overrides: FilterOverrides = {}) {
  return mount(DashboardFilters, {
    props: {
      preset: overrides.preset ?? defaults.preset,
      deviceId: overrides.deviceId ?? defaults.deviceId,
      ideName: overrides.ideName ?? defaults.ideName,
      start: overrides.start,
      end: overrides.end,
    },
  })
}

/** Day cell inside one side's calendar, addressed by its yyyy-MM-dd value. */
function dayCell(wrapper: VueWrapper, side: 'start' | 'end', date: string) {
  return wrapper.get(`[data-testid="${side}-picker"] [data-date="${date}"]`)
}

/** Button inside one side's picker matched by visible text (Apply / Clear). */
function textButton(wrapper: VueWrapper, side: 'start' | 'end', text: string) {
  const scope = wrapper.get(`[data-testid="${side}-picker"]`)
  const button = scope.findAll('button').find((candidate) => candidate.text().trim() === text)
  if (!button) throw new Error(`No "${text}" button in the ${side} picker`)
  return button
}

beforeEach(async () => {
  vi.clearAllMocks()
  localStorage.clear()
  await setLocale('en')
})

afterEach(async () => {
  await setLocale('en')
  localStorage.clear()
})

describe('DashboardFilters', () => {
  it('shows the custom date inputs only when the URL encodes a custom range', () => {
    const hidden = mountFilters({ preset: 'year' })
    expect(hidden.find('[data-testid="custom-range"]').exists()).toBe(false)

    const shown = mountFilters({ preset: 'custom' })
    expect(shown.find('[data-testid="custom-range"]').exists()).toBe(true)
  })

  it('selecting Custom range reveals the inputs, a preset hides them and applies', async () => {
    const wrapper = mountFilters()
    expect(wrapper.find('[data-testid="custom-range"]').exists()).toBe(false)

    // User picks "Custom range" — no URL change yet, just the inputs.
    wrapper.findComponent(Select).vm.$emit('update:modelValue', 'custom')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="custom-range"]').exists()).toBe(true)
    expect(wrapper.emitted('applyPreset')).toBeUndefined()
    // The select now advertises the Custom mode even though the URL is unchanged.
    expect(wrapper.findComponent(Select).props('modelValue')).toBe('custom')

    // Picking a real preset hides the inputs and applies the range.
    wrapper.findComponent(Select).vm.$emit('update:modelValue', 'month')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="custom-range"]').exists()).toBe(false)
    expect(wrapper.emitted('applyPreset')).toEqual([['month']])
  })

  it('renders the custom-range labels with the shared Label component and no unresolved warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const wrapper = mountFilters({ preset: 'custom' })

      expect(wrapper.findAllComponents(Label)).toHaveLength(2)
      expect(wrapper.findAll('label[data-slot="label"]')).toHaveLength(2)
      expect(wrapper.get('label[data-slot="label"][for="dash-start"]').text()).toBe('Start')
      expect(wrapper.get('label[data-slot="label"][for="dash-end"]').text()).toBe('End')
      expect(warn.mock.calls.flat().join(' ')).not.toContain('Failed to resolve component: Label')
    } finally {
      warn.mockRestore()
    }
  })

  it('applies picked days as yyyy-MM-dd without disturbing the other bound', async () => {
    const wrapper = mountFilters({ preset: 'custom', start: '2026-08-01', end: '2026-08-31' })
    expect(wrapper.get('[data-testid="start-picker"] [data-testid="date-picker-month"]').text()).toBe('August 2026')

    // Picking a day only stages it; the range changes on Apply.
    await dayCell(wrapper, 'start', '2026-08-15').trigger('click')
    expect(wrapper.emitted('update:range')).toBeUndefined()
    await textButton(wrapper, 'start', 'Apply').trigger('click')
    expect(wrapper.emitted('update:range')).toEqual([['2026-08-15', '2026-08-31']])

    // The parent reflects the emitted range back into the URL-driven props.
    await wrapper.setProps({ start: '2026-08-15' })
    const endScope = wrapper.get('[data-testid="end-picker"]')
    await endScope.get('button[aria-label="Next month"]').trigger('click')
    expect(endScope.get('[data-testid="date-picker-month"]').text()).toBe('September 2026')
    await dayCell(wrapper, 'end', '2026-09-01').trigger('click')
    await textButton(wrapper, 'end', 'Apply').trigger('click')
    expect(wrapper.emitted('update:range')).toEqual([
      ['2026-08-15', '2026-08-31'],
      ['2026-08-15', '2026-09-01'],
    ])
  })

  it('clears a bound to undefined and leaves Apply/Clear disabled without a date', async () => {
    const wrapper = mountFilters({ preset: 'custom', start: '2026-08-01', end: '2026-08-31' })
    await textButton(wrapper, 'start', 'Clear').trigger('click')
    expect(wrapper.emitted('update:range')).toEqual([[undefined, '2026-08-31']])

    const empty = mountFilters({ preset: 'custom' })
    expect(textButton(empty, 'start', 'Clear').attributes('disabled')).toBeDefined()
    expect(textButton(empty, 'start', 'Apply').attributes('disabled')).toBeDefined()
  })

  it('renders Chinese month, weekday and date labels in zh-CN', async () => {
    await setLocale('zh-CN')
    const wrapper = mountFilters({ preset: 'custom', start: '2026-08-01', end: '2026-08-31' })
    const start = wrapper.get('[data-testid="start-picker"]')

    expect(start.get('[data-testid="date-picker-month"]').text()).toBe('2026年8月')
    expect(start.findAll('[role="columnheader"]').map((header) => header.text())).toEqual([
      '周一',
      '周二',
      '周三',
      '周四',
      '周五',
      '周六',
      '周日',
    ])
    expect(start.get('[data-testid="date-picker-display"]').text()).toBe('2026年8月1日')
    expect(dayCell(wrapper, 'start', '2026-08-15').attributes('aria-label')).toBe('2026年8月15日星期六')
    expect(textButton(wrapper, 'start', '应用').text()).toBe('应用')
    expect(wrapper.find('[data-testid="start-picker"] button[aria-label="上个月"]').exists()).toBe(true)
  })

  it('re-renders month, weekday and date labels when the interface language changes', async () => {
    const wrapper = mountFilters({ preset: 'custom', start: '2026-08-01', end: '2026-08-31' })
    const start = () => wrapper.get('[data-testid="start-picker"]')

    expect(start().get('[data-testid="date-picker-month"]').text()).toBe('August 2026')
    expect(
      start()
        .findAll('[role="columnheader"]')
        .map((header) => header.text()),
    ).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    expect(start().get('[data-testid="date-picker-display"]').text()).toBe('Aug 1, 2026')

    await setLocale('zh-CN')
    await flushPromises()

    expect(start().get('[data-testid="date-picker-month"]').text()).toBe('2026年8月')
    expect(
      start()
        .findAll('[role="columnheader"]')
        .map((header) => header.text()),
    ).toEqual(['周一', '周二', '周三', '周四', '周五', '周六', '周日'])
    expect(start().get('[data-testid="date-picker-display"]').text()).toBe('2026年8月1日')
  })

  it('maps device select values to null for "all"', async () => {
    const wrapper = mountFilters()
    const deviceSelect = wrapper.findAllComponents(Select)[1]
    if (!deviceSelect) throw new Error('device Select not rendered')

    deviceSelect.vm.$emit('update:modelValue', 'dev-1')
    expect(wrapper.emitted('update:device')).toEqual([['dev-1']])

    deviceSelect.vm.$emit('update:modelValue', 'all')
    expect(wrapper.emitted('update:device')).toEqual([['dev-1'], [null]])
  })

  it('names every select trigger through its visible label', () => {
    const wrapper = mountFilters()
    const triggers = wrapper.findAll('[role="combobox"]')

    expect(triggers).toHaveLength(3)
    expect(triggers.map((trigger) => trigger.attributes('aria-labelledby'))).toEqual([
      'filter-period-label',
      'filter-device-label',
      'filter-ide-label',
    ])
    expect(wrapper.get('#filter-period-label').text()).toBe('Period')
    expect(wrapper.get('#filter-device-label').text()).toBe('Device')
    expect(wrapper.get('#filter-ide-label').text()).toBe('IDE')
  })

  it('maps IDE select values to null for "all"', () => {
    const wrapper = mountFilters({ ideName: 'IntelliJ IDEA' })
    const ideSelect = wrapper.findAllComponents(Select)[2]
    if (!ideSelect) throw new Error('IDE Select not rendered')

    ideSelect.vm.$emit('update:modelValue', 'PyCharm')
    expect(wrapper.emitted('update:ide')).toEqual([['PyCharm']])

    ideSelect.vm.$emit('update:modelValue', 'all')
    expect(wrapper.emitted('update:ide')).toEqual([['PyCharm'], [null]])
  })
})
