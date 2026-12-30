import type { DateRange, TransactionPeriod } from '../types'
import { parseDateOnly, toDateOnly } from './helpers'
import { formatDayMonthShort, formatMonthYear } from './formatters'

export const TRANSACTION_PERIODS: { value: Exclude<TransactionPeriod, 'custom'>; label: string }[] =
  [
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: '3d', label: '3 days' },
    { value: '4d', label: '4 days' },
    { value: '7d', label: '7 days' },
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
  ]

const DAY_COUNTS = { '3d': 3, '4d': 4, '7d': 7 } as const

export interface PeriodWindow extends DateRange {
  title: string
  subtitle: string
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function rangeText(start: Date, end: Date, withYear = false): string {
  return `${formatDayMonthShort(start, withYear)} – ${formatDayMonthShort(end, withYear)}`
}

/** The dates a period covers. `offset` steps back in whole periods (0 = current, 1 = the one before). */
export function getPeriodWindow(
  period: TransactionPeriod,
  offset: number,
  customRange: DateRange | null,
  now: Date = new Date()
): PeriodWindow {
  const today = addDays(now, 0)
  const needsYear = (start: Date, end: Date) =>
    start.getFullYear() !== today.getFullYear() || end.getFullYear() !== today.getFullYear()

  if (period === 'custom' && customRange) {
    const start = parseDateOnly(customRange.start)
    const end = parseDateOnly(customRange.end)
    return { ...customRange, title: rangeText(start, end, needsYear(start, end)), subtitle: 'Custom dates' }
  }

  if (period === '3d' || period === '4d' || period === '7d') {
    const count = DAY_COUNTS[period]
    const end = addDays(today, -offset * count)
    const start = addDays(end, 1 - count)
    const text = rangeText(start, end, needsYear(start, end))
    return {
      start: toDateOnly(start),
      end: toDateOnly(end),
      title: offset === 0 ? `Last ${count} days` : text,
      subtitle: offset === 0 ? text : `${count} days`,
    }
  }

  if (period === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth() - offset, 1)
    const end = offset === 0 ? today : new Date(start.getFullYear(), start.getMonth() + 1, 0)
    return {
      start: toDateOnly(start),
      end: toDateOnly(end),
      title: formatMonthYear(start),
      subtitle: rangeText(start, end),
    }
  }

  if (period === 'year') {
    const year = today.getFullYear() - offset
    const start = new Date(year, 0, 1)
    const end = offset === 0 ? today : new Date(year, 11, 31)
    return {
      start: toDateOnly(start),
      end: toDateOnly(end),
      title: String(year),
      subtitle: rangeText(start, end),
    }
  }

  const daysAgo = offset + (period === 'yesterday' ? 1 : 0)
  const day = addDays(today, -daysAgo)
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(day)
  return {
    start: toDateOnly(day),
    end: toDateOnly(day),
    title: daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : weekday,
    subtitle: new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(day),
  }
}
