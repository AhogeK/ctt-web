/**
 * Shared time formatting utilities.
 *
 * Extracted from the ApiKeysView / DeviceListView inlines (v0.18.0) so every
 * view renders timestamps through a single implementation. No dayjs — the
 * project R12 dependency red line keeps relative/absolute formatting
 * dependency-free (existing formatter already covers all cases).
 *
 * Locale-aware date parts (weekday/month short names) live here too: they used
 * to be pinned to `en-US` at four chart sites, which kept the axes English no
 * matter which interface language the visitor chose. The locale is read from
 * the shared `currentLocale` ref, so a language switch re-renders them.
 */
import { currentLocale } from '@/i18n/locale'
import { i18n } from '@/i18n'

type DatePart = 'weekdayShort' | 'monthShort' | 'monthDay' | 'monthYear' | 'localizedDate' | 'fullDate'

/** One formatter per (part, locale): constructing Intl formatters is not cheap. */
const datePartFormatters = new Map<string, Intl.DateTimeFormat>()

function datePartFormatter(part: DatePart, locale: string): Intl.DateTimeFormat {
  const key = `${part}:${locale}`
  const cached = datePartFormatters.get(key)
  if (cached) return cached
  const options: Intl.DateTimeFormatOptions =
    part === 'weekdayShort'
      ? { weekday: 'short' }
      : part === 'monthDay'
        ? { month: 'short', day: 'numeric' }
        : part === 'monthYear'
          ? { month: 'long', year: 'numeric' }
          : part === 'localizedDate'
            ? { year: 'numeric', month: 'short', day: 'numeric' }
            : part === 'fullDate'
              ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
              : { month: 'short' }
  const created = new Intl.DateTimeFormat(locale, options)
  datePartFormatters.set(key, created)
  return created
}

/**
 * Short weekday name in the active interface language ("Mon" / "周一").
 *
 * @param date - The day to label
 * @returns Localized short weekday
 */
export function formatWeekdayShort(date: Date): string {
  return datePartFormatter('weekdayShort', currentLocale.value).format(date)
}

/**
 * Short month name in the active interface language ("Jan" / "1月").
 *
 * @param date - The day whose month is labelled
 * @returns Localized short month
 */
export function formatMonthShort(date: Date): string {
  return datePartFormatter('monthShort', currentLocale.value).format(date)
}

/**
 * Short month and day in the active interface language ("Oct 22" / "10月22日").
 *
 * @param date - The day to label
 * @returns Localized month-and-day label
 */
export function formatMonthDay(date: Date): string {
  return datePartFormatter('monthDay', currentLocale.value).format(date)
}

/**
 * Long month and year in the active interface language ("August 2026" / "2026年8月").
 *
 * Used as the calendar header of a date picker, where the month name and the
 * year order both follow the reader's language.
 *
 * @param date - The day whose month is labelled
 * @returns Localized month-and-year label
 */
export function formatMonthYear(date: Date): string {
  return datePartFormatter('monthYear', currentLocale.value).format(date)
}

/**
 * Calendar date in the active interface language ("Aug 15, 2026" / "2026年8月15日").
 *
 * The year is in `yyyy-MM-dd` form for transport; readable labels such as the
 * date-picker trigger use this formatter so the displayed order follows the
 * interface language rather than the browser locale.
 *
 * @param date - The calendar day to label
 * @returns Localized date label
 */
export function formatLocalizedDate(date: Date): string {
  return datePartFormatter('localizedDate', currentLocale.value).format(date)
}

/**
 * Full weekday and date in the active interface language
 * ("Saturday, August 15, 2026" / "2026年8月15日星期六").
 *
 * Used as the accessible name of a day cell, where the weekday disambiguates
 * the grid cell for screen readers.
 *
 * @param date - The calendar day to label
 * @returns Localized weekday-and-date label
 */
export function formatFullDate(date: Date): string {
  return datePartFormatter('fullDate', currentLocale.value).format(date)
}

const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Parse a `yyyy-MM-dd` value into a local calendar date at midnight.
 *
 * The components are read directly instead of going through `new Date(value)`,
 * which parses as UTC and can shift the day in negative-offset timezones.
 * Absent, malformed or impossible dates (for example `2026-02-31`) resolve to
 * null so callers can fall back to today.
 *
 * @param value - Date value in `yyyy-MM-dd` form
 * @returns Local Date at midnight, or null when the value is not a calendar day
 */
export function parseDateValue(value: string | null | undefined): Date | null {
  if (!value) return null
  const match = YMD_PATTERN.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

/**
 * Render a timestamp as a relative time string.
 *
 * Handles both past (lastSeenAt, lastUsedAt) and future (expiresAt) dates:
 * - null → "Never"
 * - past → "Just now" / "Nm ago" / "Nh ago" / "Nd ago" / "Nmo ago" / locale date
 * - future → "Today" / "in Nd" / "in Nmo" / locale date
 *
 * @param dateStr - ISO-8601 timestamp, or null when the value is absent
 * @returns Human-readable relative time string
 */
export function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return i18n.global.t('time.never')

  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffMins = Math.floor(Math.abs(diffMs) / 60000)
  const diffHours = Math.floor(Math.abs(diffMs) / 3600000)
  const diffDays = Math.floor(Math.abs(diffMs) / 86400000)

  if (diffMs < 0) {
    // Past date — relative past
    if (diffMins < 1) return i18n.global.t('time.justNow')
    if (diffMins < 60) return i18n.global.t('time.minutesAgo', { count: diffMins })
    if (diffHours < 24) return i18n.global.t('time.hoursAgo', { count: diffHours })
    if (diffDays < 30) return i18n.global.t('time.daysAgo', { count: diffDays })
    if (diffDays < 365) {
      return i18n.global.t('time.monthsAgo', { count: Math.floor(diffDays / 30) })
    }
    return date.toLocaleDateString(currentLocale.value)
  }

  // Future date — relative future
  if (diffDays === 0) return i18n.global.t('time.today')
  if (diffDays < 30) return i18n.global.t('time.inDays', { count: diffDays })
  if (diffDays < 365) {
    return i18n.global.t('time.inMonths', { count: Math.floor(diffDays / 30) })
  }
  return date.toLocaleDateString(currentLocale.value)
}

/**
 * Render a date string as a human-readable absolute datetime.
 *
 * Used as hover tooltips (e.g. `title` on relative-time spans) so users can
 * read the exact timestamp instead of a raw ISO string.
 *
 * @param dateStr - ISO-8601 timestamp
 * @returns Locale-formatted absolute datetime
 */
export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString(currentLocale.value)
}

/**
 * Render a date string as a calendar date, without a time of day.
 *
 * For facts that happened on a day rather than at a moment — "on since" a date, a birthday of a
 * record — the seconds of `formatDateTime` are noise, and the reader still gets the same locale.
 *
 * @param dateStr - ISO-8601 timestamp
 * @returns Locale-formatted date
 */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(currentLocale.value)
}

/**
 * Format a duration in seconds as a compact human-readable string.
 *
 * Used by the dashboard overview cards:
 * - under a minute → "45s"
 * - under an hour → "45m"
 * - under a day → "2h 15m"
 * - a day or more → "2d 3h"
 *
 * @param totalSeconds - Duration in whole seconds (non-negative)
 * @returns Compact duration label
 */
export function formatDuration(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds}s`
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const parts: string[] = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  if (seconds > 0) parts.push(`${seconds}s`)
  return parts.join(' ')
}
