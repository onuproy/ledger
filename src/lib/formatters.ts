import { useProfileStore } from '../store/profileStore'
import { useUiStore } from '../store/uiStore'
import { parseDateOnly, toDateOnly } from './helpers'

const CURRENCY_SYMBOLS: Record<string, string> = {
  BDT: '৳',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
}

export function formatCurrency(amount: number, currency?: string): string {
  const resolvedCurrency = currency ?? useProfileStore.getState().currency ?? 'BDT'
  const symbol = CURRENCY_SYMBOLS[resolvedCurrency] ?? ''
  const numberFormat = useUiStore.getState().numberFormat
  const locale = numberFormat === 'bd' ? 'en-IN' : 'en-US'
  const fractionDigits = resolvedCurrency === 'JPY' ? 0 : 2
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Math.abs(amount))
  return `${symbol}${formatted}`
}

/** Leaves out ".00" on whole amounts, for places with little room. */
export function formatCurrencyShort(amount: number): string {
  const text = formatCurrency(amount)
  return text.endsWith('.00') ? text.slice(0, -3) : text
}

/** e.g. "Dec 28", with the year when it isn't the current one. */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseDateOnly(date) : date
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  }).format(d)
}

export function formatMonthYear(date: string | Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d)
}

export function formatDayAbbrev(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d)
}

export function formatFullDate(date: string | Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(d)
}

export function formatDayMonth(date: string | Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(d)
}

export function formatHeaderDateTime(date: Date = new Date()): string {
  const datePart = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date)
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
  return `${datePart} · ${timePart}`
}

export function formatTime(time: string): string {
  const [hoursStr, minutesStr] = time.split(':')
  const hours = Number(hoursStr)
  const minutes = Number(minutesStr)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return ''

  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours % 12 === 0 ? 12 : hours % 12
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`
}

export function formatDayMonthShort(date: Date, withYear = false): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
  }).format(date)
}

/** Day heading for a YYYY-MM-DD date, e.g. "Today, 31 Dec" or "Mon, 28 Dec". */
export function formatGroupDate(date: string): string {
  const day = parseDateOnly(date)
  const now = new Date()
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const key = toDateOnly(day)

  let prefix = new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(day)
  if (key === toDateOnly(now)) prefix = 'Today'
  else if (key === toDateOnly(yesterday)) prefix = 'Yesterday'

  const year = day.getFullYear() === now.getFullYear() ? '' : ` ${day.getFullYear()}`
  return `${prefix}, ${formatDayMonthShort(day)}${year}`
}
