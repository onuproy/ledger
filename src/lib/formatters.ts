import { useProfileStore } from '../store/profileStore'
import { useUiStore } from '../store/uiStore'
import { parseDateOnly, toDateOnly } from './helpers'
import { localDigits, tr } from './i18n'

export const CURRENCY_SYMBOLS: Record<string, string> = {
  BDT: '৳',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
}

export function currencySymbol(currency?: string): string {
  return CURRENCY_SYMBOLS[currency ?? useProfileStore.getState().currency ?? 'BDT'] ?? ''
}

/** Groups the digits, e.g. 1,20,000 or 120,000, as chosen in settings. */
export function groupDigits(amount: number, fractionDigits = 0): string {
  const locale = useUiStore.getState().numberFormat === 'bd' ? 'en-IN' : 'en-US'
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount)
}

/** The amount without its sign. Whole amounts leave out ".00". */
export function formatCurrency(amount: number, currency?: string): string {
  const value = Math.round(Math.abs(amount) * 100) / 100
  const digits = groupDigits(value, Number.isInteger(value) ? 0 : 2)
  return currencySymbol(currency) + localDigits(digits)
}

/** With a minus sign when it is below zero. */
export function formatSigned(amount: number, currency?: string): string {
  // Sums of decimals can end just below zero, which is shown as 0.
  return `${Math.round(amount * 100) < 0 ? '−' : ''}${formatCurrency(amount, currency)}`
}

/** For narrow places, e.g. ৳১২.৩ হা or ৳1.2L. */
export function formatCompact(amount: number): string {
  const value = Math.abs(amount)
  const [size, unit] =
    value >= 1e7
      ? [1e7, tr(' কোটি', 'Cr')]
      : value >= 1e5
        ? [1e5, tr(' লাখ', 'L')]
        : value >= 1e3
          ? [1e3, tr(' হা', 'K')]
          : [1, '']
  const digits = String(Math.round((value / size) * (size === 1 ? 1 : 10)) / (size === 1 ? 1 : 10))
  return `${amount < 0 && digits !== '0' ? '−' : ''}${currencySymbol()}${localDigits(digits)}${unit}`
}

export function formatPercent(part: number, whole: number): string {
  if (whole <= 0) return `${localDigits(0)}%`
  const pct = (part / whole) * 100
  return `${localDigits(pct > 0 && pct < 1 ? '<1' : Math.round(pct))}%`
}

const MONTHS_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
]
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const MONTHS_SHORT_BN = [
  'জানু', 'ফেব', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্ট', 'অক্টো', 'নভে', 'ডিসে',
]
const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি']
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function toDate(date: string | Date): Date {
  return typeof date === 'string' ? parseDateOnly(date) : date
}

/** month is 0-11 */
export function monthName(month: number): string {
  return tr(MONTHS_BN[month], MONTHS_EN[month])
}

export function monthNameShort(month: number): string {
  return tr(MONTHS_SHORT_BN[month], MONTHS_EN[month].slice(0, 3))
}

function weekdayName(date: Date): string {
  const day = date.getDay()
  return tr(`${WEEKDAYS_BN[day]}বার`, WEEKDAYS_EN[day])
}

export function weekdayShort(day: number): string {
  return tr(day === 4 ? 'বৃহ' : WEEKDAYS_BN[day], WEEKDAYS_EN[day].slice(0, 3))
}

/** e.g. "২৮ ডিসেম্বর", with the year when it isn't the current one or when asked for. */
export function formatDate(date: string | Date, withYear?: boolean): string {
  const d = toDate(date)
  const showYear = withYear ?? d.getFullYear() !== new Date().getFullYear()
  const text = `${d.getDate()} ${monthName(d.getMonth())}`
  return localDigits(showYear ? `${text} ${d.getFullYear()}` : text)
}

/** e.g. "২৫ – ৩১ ডিসেম্বর" or "২৮ নভেম্বর – ৪ ডিসেম্বর". */
export function formatDateRange(start: string | Date, end: string | Date): string {
  const from = toDate(start)
  const to = toDate(end)
  if (toDateOnly(from) === toDateOnly(to)) return formatDate(from)
  if (from.getFullYear() !== to.getFullYear()) {
    return `${formatDate(from, true)} – ${formatDate(to, true)}`
  }
  return from.getMonth() === to.getMonth()
    ? `${localDigits(from.getDate())} – ${formatDate(to)}`
    : `${formatDate(from, false)} – ${formatDate(to)}`
}

export function formatMonthYear(date: Date): string {
  return `${monthName(date.getMonth())} ${localDigits(date.getFullYear())}`
}

/** e.g. "বৃহস্পতিবার, ৩১ ডিসেম্বর". */
export function formatFullDate(date: Date = new Date()): string {
  return `${weekdayName(date)}, ${formatDate(date)}`
}

function partOfDay(hours: number): string {
  if (hours < 4 || hours >= 20) return 'রাত'
  if (hours < 6) return 'ভোর'
  if (hours < 12) return 'সকাল'
  if (hours < 15) return 'দুপুর'
  if (hours < 18) return 'বিকাল'
  return 'সন্ধ্যা'
}

/** e.g. "বিকাল ৫:০০" for "17:00". */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return ''
  const clock = `${hours % 12 || 12}:${String(minutes).padStart(2, '0')}`
  return tr(`${partOfDay(hours)} ${localDigits(clock)}`, `${clock} ${hours >= 12 ? 'PM' : 'AM'}`)
}

/** "আজ" or "গতকাল", or null for any other day. */
function relativeDay(date: string): string | null {
  const now = new Date()
  const key = date.slice(0, 10)
  if (key === toDateOnly(now)) return tr('আজ', 'Today')
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  return key === toDateOnly(yesterday) ? tr('গতকাল', 'Yesterday') : null
}

/** "আজ", "গতকাল", or the date. */
export function formatDay(date: string): string {
  return relativeDay(date) ?? formatDate(date)
}

/** Heading of a day in a list, e.g. "আজ, ৩১ ডিসেম্বর" or "শনিবার, ২৬ ডিসেম্বর". */
export function formatGroupDate(date: string): string {
  return `${relativeDay(date) ?? weekdayName(parseDateOnly(date))}, ${formatDate(date)}`
}

/** "১টি লেনদেন" or "5 transactions". */
export function formatCount(count: number): string {
  return tr(`${localDigits(count)}টি লেনদেন`, `${count} transaction${count === 1 ? '' : 's'}`)
}
