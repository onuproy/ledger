import type { AnalyticsPeriod, DateRange, TransactionPeriod } from '../types'
import { toDateOnly } from './helpers'
import { formatDate, formatDateRange, formatGroupDate, formatMonthYear, monthName } from './formatters'
import { localDigits, tr } from './i18n'

const DAY_COUNTS = { '2d': 2, '3d': 3, '4d': 4, '5d': 5, '7d': 7, '15d': 15 } as const

export function getTransactionPeriods(): {
  value: Exclude<TransactionPeriod, 'custom'>
  label: string
}[] {
  return [
    { value: 'today', label: tr('আজ', 'Today') },
    { value: 'yesterday', label: tr('গতকাল', 'Yesterday') },
    { value: '2d', label: tr('২ দিন', '2 days') },
    { value: '3d', label: tr('৩ দিন', '3 days') },
    { value: '4d', label: tr('৪ দিন', '4 days') },
    { value: '5d', label: tr('৫ দিন', '5 days') },
    { value: '7d', label: tr('৭ দিন', '7 days') },
    { value: '15d', label: tr('১৫ দিন', '15 days') },
    { value: 'month', label: tr('এই মাস', 'Month') },
    { value: 'year', label: tr('বছর', 'Year') },
  ]
}

export interface PeriodWindow extends DateRange {
  title: string
  /** The dates without "today" or a weekday, for use inside other text. */
  dates: string
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** The dates a period covers. `offset` steps back in whole periods (0 = current, 1 = the one before). */
export function getPeriodWindow(
  period: TransactionPeriod,
  offset: number,
  customRange: DateRange | null,
  now: Date = new Date()
): PeriodWindow {
  const today = addDays(now, 0)

  if (period === 'custom' && customRange) {
    const text = formatDateRange(customRange.start, customRange.end)
    return { ...customRange, title: text, dates: text }
  }

  if (period === '2d' || period === '3d' || period === '4d' || period === '5d' || period === '7d' || period === '15d') {
    const count = DAY_COUNTS[period]
    const end = addDays(today, -offset * count)
    const start = addDays(end, 1 - count)
    const text = formatDateRange(start, end)
    return { start: toDateOnly(start), end: toDateOnly(end), title: text, dates: text }
  }

  if (period === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth() - offset, 1)
    const end = offset === 0 ? today : new Date(start.getFullYear(), start.getMonth() + 1, 0)
    const text = formatMonthYear(start)
    return { start: toDateOnly(start), end: toDateOnly(end), title: text, dates: text }
  }

  if (period === 'year') {
    const year = today.getFullYear() - offset
    const end = offset === 0 ? today : new Date(year, 11, 31)
    const text = localDigits(year)
    return { start: `${year}-01-01`, end: toDateOnly(end), title: text, dates: text }
  }

  const day = toDateOnly(addDays(today, -offset - (period === 'yesterday' ? 1 : 0)))
  return { start: day, end: day, title: formatGroupDate(day), dates: formatDate(day) }
}

/** The dates an analytics period covers, stepped back the same way. */
export function getAnalyticsWindow(
  period: AnalyticsPeriod,
  offset: number,
  customRange: DateRange | null,
  now: Date = new Date()
): DateRange & { title: string } {
  if (period !== '3months') {
    return getPeriodWindow(period === 'week' ? '7d' : period, offset, customRange, now)
  }
  const first = new Date(now.getFullYear(), now.getMonth() - 2 - offset * 3, 1)
  const last = new Date(first.getFullYear(), first.getMonth() + 2, 1)
  const end = offset === 0 ? now : new Date(last.getFullYear(), last.getMonth() + 1, 0)
  const from =
    first.getFullYear() === last.getFullYear()
      ? monthName(first.getMonth())
      : formatMonthYear(first)
  return {
    start: toDateOnly(first),
    end: toDateOnly(end),
    title: `${from} – ${formatMonthYear(last)}`,
  }
}
