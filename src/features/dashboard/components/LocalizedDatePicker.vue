<script setup lang="ts">
/**
 * LocalizedDatePicker — a calendar popover that follows the interface language.
 *
 * A native `<input type="date">` draws its calendar and date order in the
 * browser/OS locale, so switching the app to Chinese left the field English.
 * This picker renders its own month grid: the month heading, weekday row and
 * day labels come from the shared locale-aware formatters, and the displayed
 * date follows the active language while the emitted value stays `yyyy-MM-dd`
 * (the contract shared with the dashboard URL filters).
 *
 * The trigger is a Button, the layer is the shared Popover, and the calendar
 * supports roving keyboard focus (arrows, Home/End, PageUp/PageDown, Enter) and
 * returns focus to the trigger when it closes, whether by Apply, Clear, Escape
 * or an outside click.
 */
import { computed, nextTick, ref, watch } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { useI18n } from 'vue-i18n'
import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { currentLocale } from '@/i18n/locale'
import { cn } from '@/lib/utils'
import { formatFullDate, formatLocalizedDate, formatMonthYear, formatWeekdayShort, parseDateValue } from '@/lib/utils'
import { formatDate } from '../composables/useDashboardFilters'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    /** Selected date as yyyy-MM-dd, or undefined when empty */
    modelValue?: string
    /** Visible field label, used for the trigger's accessible name */
    label: string
    /** Element id linking the external Label to the trigger */
    id?: string
  }>(),
  { modelValue: undefined, id: undefined },
)

const emit = defineEmits<{
  /** Apply a calendar day as yyyy-MM-dd, or undefined to clear the field */
  'update:modelValue': [value: string | undefined]
}>()

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function firstOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function dayKey(date: Date): string {
  return formatDate(date)
}

const initial = parseDateValue(props.modelValue)
const today = startOfDay(new Date())

const open = ref(false)
/** Day highlighted in the calendar before Apply; clicking a cell only moves this. */
const draft = ref<Date | null>(initial)
/** Day that owns the grid's single tab stop (roving tabindex). */
const focusedDay = ref<Date>(initial ?? today)
/** Month currently drawn by the grid, anchored at its first day. */
const viewMonth = ref<Date>(firstOfMonth(initial ?? today))

const triggerRef = ref<ComponentPublicInstance | null>(null)
const dayRefs = new Map<string, HTMLButtonElement>()

const selectedDate = computed(() => parseDateValue(props.modelValue))
const displayLabel = computed(() => {
  const date = selectedDate.value
  return date ? formatLocalizedDate(date) : t('dashboard.filters.selectDate')
})
const triggerAriaLabel = computed(() => `${props.label}: ${displayLabel.value}`)

/** Chinese calendars start the week on Monday; English ones on Sunday. */
const firstDayOfWeek = computed(() => (currentLocale.value === 'zh-CN' ? 1 : 0))

const monthTitle = computed(() => formatMonthYear(viewMonth.value))

const weekdays = computed(() => {
  const first = firstDayOfWeek.value
  return Array.from({ length: 7 }, (_, index) => {
    // 2023-01-01 is a Sunday; offset it to the locale's first weekday.
    const probe = new Date(2023, 0, 1 + ((first + index) % 7))
    return { key: probe.getDay(), label: formatWeekdayShort(probe) }
  })
})

/** Six fixed weeks keep the popover height steady while paging months. */
const weeks = computed(() => {
  const year = viewMonth.value.getFullYear()
  const month = viewMonth.value.getMonth()
  const first = new Date(year, month, 1)
  const offset = (first.getDay() - firstDayOfWeek.value + 7) % 7
  const start = new Date(year, month, 1 - offset)
  const rows: Date[][] = []
  for (let week = 0; week < 6; week++) {
    const row: Date[] = []
    for (let day = 0; day < 7; day++) row.push(addDays(start, week * 7 + day))
    rows.push(row)
  }
  return rows
})

watch(
  () => props.modelValue,
  (value) => {
    const parsed = parseDateValue(value)
    draft.value = parsed
    if (parsed) {
      focusedDay.value = parsed
      if (!open.value) viewMonth.value = firstOfMonth(parsed)
    }
  },
)

watch(open, (isOpen, wasOpen) => {
  if (wasOpen && !isOpen) void nextTick(focusTrigger)
})

function focusTrigger(): void {
  const el = triggerRef.value?.$el
  if (el instanceof HTMLElement) el.focus()
}

function focusFocusedDay(): void {
  dayRefs.get(dayKey(focusedDay.value))?.focus()
}

function setDayRef(day: Date, el: Element | ComponentPublicInstance | null): void {
  const key = dayKey(day)
  if (el instanceof HTMLButtonElement) dayRefs.set(key, el)
  else dayRefs.delete(key)
}

function onOpenChange(next: boolean): void {
  open.value = next
  if (!next) return
  const anchor = parseDateValue(props.modelValue) ?? startOfDay(new Date())
  draft.value = parseDateValue(props.modelValue)
  focusedDay.value = anchor
  viewMonth.value = firstOfMonth(anchor)
  void nextTick(focusFocusedDay)
}

function onOpenAutoFocus(event: Event): void {
  // Take focus ourselves so the selected (or today's) day is the starting point.
  event.preventDefault()
  void nextTick(focusFocusedDay)
}

function onCloseAutoFocus(event: Event): void {
  // Focus return is explicit: the trigger receives it for every close path.
  event.preventDefault()
  focusTrigger()
}

function close(): void {
  open.value = false
  void nextTick(focusTrigger)
}

function shiftViewMonth(months: number, moveFocus = false): void {
  const next = new Date(viewMonth.value.getFullYear(), viewMonth.value.getMonth() + months, 1)
  viewMonth.value = next
  const current = focusedDay.value
  if (current.getFullYear() !== next.getFullYear() || current.getMonth() !== next.getMonth()) {
    const day = Math.min(current.getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate())
    focusedDay.value = new Date(next.getFullYear(), next.getMonth(), day)
  }
  if (moveFocus) void nextTick(focusFocusedDay)
}

function moveFocus(date: Date): void {
  const next = startOfDay(date)
  focusedDay.value = next
  viewMonth.value = firstOfMonth(next)
  void nextTick(focusFocusedDay)
}

function onDayKeydown(event: KeyboardEvent, day: Date): void {
  const first = firstDayOfWeek.value
  switch (event.key) {
    case 'ArrowLeft':
      event.preventDefault()
      moveFocus(addDays(day, -1))
      break
    case 'ArrowRight':
      event.preventDefault()
      moveFocus(addDays(day, 1))
      break
    case 'ArrowUp':
      event.preventDefault()
      moveFocus(addDays(day, -7))
      break
    case 'ArrowDown':
      event.preventDefault()
      moveFocus(addDays(day, 7))
      break
    case 'PageUp':
      event.preventDefault()
      shiftViewMonth(event.shiftKey ? -12 : -1, true)
      break
    case 'PageDown':
      event.preventDefault()
      shiftViewMonth(event.shiftKey ? 12 : 1, true)
      break
    case 'Home': {
      event.preventDefault()
      const offset = (day.getDay() - first + 7) % 7
      moveFocus(addDays(day, -offset))
      break
    }
    case 'End': {
      event.preventDefault()
      const offset = (day.getDay() - first + 7) % 7
      moveFocus(addDays(day, 6 - offset))
      break
    }
    default:
      break
  }
}

function isSelected(day: Date): boolean {
  return draft.value !== null && sameDay(day, draft.value)
}

function dayClass(day: Date): string {
  const selected = isSelected(day)
  const outside = day.getMonth() !== viewMonth.value.getMonth() || day.getFullYear() !== viewMonth.value.getFullYear()
  return cn(
    'flex size-7 items-center justify-center rounded-md text-xs tabular-nums transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-popover',
    selected
      ? 'bg-primary text-primary-foreground font-medium hover:bg-primary/90'
      : 'hover:bg-accent hover:text-accent-foreground',
    !selected && outside && 'text-muted-foreground/50',
    !selected && !outside && 'text-foreground',
    !selected && sameDay(day, today) && 'border border-primary/60 font-medium',
  )
}

function selectDay(day: Date): void {
  const next = startOfDay(day)
  draft.value = next
  focusedDay.value = next
  if (next.getFullYear() !== viewMonth.value.getFullYear() || next.getMonth() !== viewMonth.value.getMonth()) {
    viewMonth.value = firstOfMonth(next)
  }
}

const canClear = computed(() => draft.value !== null || selectedDate.value !== null)

function clear(): void {
  draft.value = null
  emit('update:modelValue', undefined)
  close()
}

function apply(): void {
  if (!draft.value) return
  emit('update:modelValue', formatDate(draft.value))
  close()
}
</script>

<template>
  <Popover :open="open" @update:open="onOpenChange">
    <PopoverTrigger as-child>
      <Button
        :id="id"
        ref="triggerRef"
        type="button"
        variant="outline"
        :class="
          cn(
            'h-9 w-fit justify-start gap-2 px-3 text-left font-normal tabular-nums',
            !selectedDate && 'text-muted-foreground',
          )
        "
        :aria-label="triggerAriaLabel"
      >
        <CalendarDays class="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span data-testid="date-picker-display">{{ displayLabel }}</span>
      </Button>
    </PopoverTrigger>

    <PopoverContent
      class="w-64 p-3"
      data-testid="date-picker-popover"
      :aria-label="t('dashboard.filters.chooseDate')"
      @open-auto-focus="onOpenAutoFocus"
      @close-auto-focus="onCloseAutoFocus"
    >
      <div class="flex items-center justify-between gap-1">
        <div class="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="size-7"
            :aria-label="t('dashboard.filters.previousYear')"
            data-testid="date-picker-prev-year"
            @click="shiftViewMonth(-12)"
          >
            <ChevronsLeft class="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="size-7"
            :aria-label="t('dashboard.filters.previousMonth')"
            data-testid="date-picker-prev-month"
            @click="shiftViewMonth(-1)"
          >
            <ChevronLeft class="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <span class="text-sm font-medium" data-testid="date-picker-month" aria-live="polite">{{ monthTitle }}</span>
        <div class="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="size-7"
            :aria-label="t('dashboard.filters.nextMonth')"
            data-testid="date-picker-next-month"
            @click="shiftViewMonth(1)"
          >
            <ChevronRight class="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="size-7"
            :aria-label="t('dashboard.filters.nextYear')"
            data-testid="date-picker-next-year"
            @click="shiftViewMonth(12)"
          >
            <ChevronsRight class="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div role="grid" :aria-label="monthTitle" class="mt-2">
        <div role="row" class="grid grid-cols-7 gap-1">
          <span
            v-for="weekday in weekdays"
            :key="weekday.key"
            role="columnheader"
            class="py-1 text-center text-xs font-medium text-muted-foreground"
          >
            {{ weekday.label }}
          </span>
        </div>
        <div v-for="(week, weekIndex) in weeks" :key="weekIndex" role="row" class="grid grid-cols-7 gap-1">
          <div
            v-for="day in week"
            :key="dayKey(day)"
            role="gridcell"
            class="flex justify-center"
            :aria-selected="isSelected(day) ? 'true' : 'false'"
          >
            <button
              :ref="(el) => setDayRef(day, el)"
              type="button"
              :data-date="dayKey(day)"
              :aria-label="formatFullDate(day)"
              :aria-current="sameDay(day, today) ? 'date' : undefined"
              :tabindex="sameDay(day, focusedDay) ? 0 : -1"
              :class="dayClass(day)"
              @click="selectDay(day)"
              @focus="focusedDay = day"
              @keydown="onDayKeydown($event, day)"
            >
              {{ day.getDate() }}
            </button>
          </div>
        </div>
      </div>

      <div class="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
        <Button type="button" variant="ghost" size="sm" :disabled="!canClear" @click="clear">
          {{ t('dashboard.filters.clear') }}
        </Button>
        <Button type="button" size="sm" :disabled="!draft" data-testid="date-picker-apply" @click="apply">
          {{ t('dashboard.filters.apply') }}
        </Button>
      </div>
    </PopoverContent>
  </Popover>
</template>
