import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { fetchAllRows } from '../lib/fetchAllRows'
import { monthNameShort, weekdayShort } from '../lib/formatters'
import { getMonthRange, parseDateOnly, toDateOnly } from '../lib/helpers'
import { localDigits, tr } from '../lib/i18n'
import { groupByCategoryKey, isTransfer } from '../lib/transactionGroups'
import type { CategoryTotal } from '../lib/transactionGroups'
import { useAuthStore } from './authStore'
import { calculateIncome, calculateExpense } from './transactionStore'
import type { AnalyticsPeriod, DateRange, TransactionType, TransactionWithCategory } from '../types'

const OTHERS_COLOR = '#6b7280'
const MAX_SLICES = 6
const BIGGEST_COUNT = 5

export type ChartUnit = 'day' | 'week' | 'month' | 'year'

/** One bar of the chart: a day, up to seven days, a month, or a year. */
export interface ChartBucket {
  label: string
  income: number
  expense: number
}

export type CategorySlice = Pick<CategoryTotal, 'key' | 'name' | 'color' | 'amount'>

interface AnalyticsState {
  totalIncome: number
  totalExpense: number
  buckets: ChartBucket[]
  slices: Record<TransactionType, CategorySlice[]>
  biggest: Record<TransactionType, TransactionWithCategory[]>
  unit: ChartUnit
  /**
   * Spent in the month before, up to the same day while the month is still going.
   * null for any period but the month.
   */
  previousMonthExpense: number | null
  loadError: boolean
  fetchAnalytics: (period: AnalyticsPeriod, range: DateRange) => Promise<void>
}

const EMPTY = {
  totalIncome: 0,
  totalExpense: 0,
  buckets: [],
  unit: 'day' as ChartUnit,
  slices: { income: [], expense: [] },
  biggest: { income: [], expense: [] },
  previousMonthExpense: null,
  loadError: false,
}

function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / 86400000)
}

/** What one bar stands for, so that chosen dates never give more bars than fit. */
function chartUnit(period: AnalyticsPeriod, range: DateRange): ChartUnit {
  if (period === 'week') return 'day'
  if (period === 'month') return 'week'
  if (period !== 'custom') return 'month'
  const start = parseDateOnly(range.start)
  const end = parseDateOnly(range.end)
  const days = daysBetween(start, end) + 1
  if (days <= 7) return 'day'
  if (days <= 31) return 'week'
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1
  return months <= 12 ? 'month' : 'year'
}

function makeBuckets(
  transactions: TransactionWithCategory[],
  range: DateRange,
  unit: ChartUnit
): ChartBucket[] {
  const start = parseDateOnly(range.start)
  const end = parseDateOnly(range.end)
  const keys: string[] = []
  const buckets: ChartBucket[] = []
  const add = (key: string, label: string) => {
    keys.push(key)
    buckets.push({ label, income: 0, expense: 0 })
  }
  const dayAfterStart = (days: number) =>
    new Date(start.getFullYear(), start.getMonth(), start.getDate() + days)
  let keyOf: (date: Date) => string

  if (unit === 'day') {
    keyOf = toDateOnly
    for (let day = start; day <= end; day = dayAfterStart(keys.length)) {
      add(keyOf(day), weekdayShort(day.getDay()))
    }
  } else if (unit === 'week') {
    keyOf = (date) => String(Math.floor(daysBetween(start, date) / 7))
    for (let first = start; first <= end; first = dayAfterStart(keys.length * 7)) {
      const sixLater = dayAfterStart(keys.length * 7 + 6)
      const last = sixLater < end ? sixLater : end
      const from = first.getDate()
      const to = last.getDate()
      add(keyOf(first), localDigits(from === to ? from : `${from}–${to}`))
    }
  } else if (unit === 'month') {
    keyOf = (date) => `${date.getFullYear()}-${date.getMonth()}`
    let month = new Date(start.getFullYear(), start.getMonth(), 1)
    while (month <= end) {
      add(keyOf(month), monthNameShort(month.getMonth()))
      month = new Date(month.getFullYear(), month.getMonth() + 1, 1)
    }
  } else {
    keyOf = (date) => String(date.getFullYear())
    for (let year = start.getFullYear(); year <= end.getFullYear(); year++) {
      add(String(year), localDigits(year))
    }
  }

  for (const t of transactions) {
    const bucket = buckets[keys.indexOf(keyOf(parseDateOnly(t.date)))]
    if (bucket) bucket[t.type] += t.amount
  }
  return buckets
}

/** The largest categories, with the rest added together. */
function makeSlices(transactions: TransactionWithCategory[]): CategorySlice[] {
  const all = groupByCategoryKey(transactions)
  if (all.length <= MAX_SLICES) return all
  return [
    ...all.slice(0, MAX_SLICES - 1),
    {
      key: 'rest',
      name: tr('বাকি সব', 'The rest'),
      color: OTHERS_COLOR,
      amount: all.slice(MAX_SLICES - 1).reduce((sum, c) => sum + c.amount, 0),
    },
  ]
}

// Only the newest request may write its result.
let latestRequest = 0

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
  ...EMPTY,

  fetchAnalytics: async (period, range) => {
    const request = ++latestRequest
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set(EMPTY)
      return
    }

    // A month is compared with the one before, so that is loaded with it.
    const monthStart = parseDateOnly(range.start)
    const year = monthStart.getFullYear()
    const month = monthStart.getMonth()
    const start =
      period === 'month' ? toDateOnly(new Date(year, month - 1, 1)) : range.start
    const wholeMonth = getMonthRange(month + 1, year)
    // Up to the same day while the month is going on, and all of it once it is over.
    const lastComparedDay =
      range.end === wholeMonth.end ? 31 : parseDateOnly(range.end).getDate()
    const unit = chartUnit(period, range)

    const rows = await fetchAllRows<TransactionWithCategory>((from, to) =>
      supabase
        .from('transactions')
        .select('*, category:categories(*), account:accounts(*)')
        .eq('user_id', userId)
        .gte('date', start)
        .lte('date', range.end)
        .order('date', { ascending: true })
        .order('id', { ascending: true })
        .range(from, to)
    )

    if (request !== latestRequest) return
    if (!rows) {
      set({ loadError: true })
      return
    }

    const counted = rows.filter((t) => !isTransfer(t))
    const current = counted.filter((t) => t.date.slice(0, 10) >= range.start)
    const income = current.filter((t) => t.type === 'income')
    const expense = current.filter((t) => t.type === 'expense')
    const biggest = (list: TransactionWithCategory[]) =>
      [...list].sort((a, b) => b.amount - a.amount).slice(0, BIGGEST_COUNT)

    set({
      totalIncome: calculateIncome(income),
      totalExpense: calculateExpense(expense),
      unit,
      buckets: makeBuckets(current, period === 'month' ? wholeMonth : range, unit),
      slices: { income: makeSlices(income), expense: makeSlices(expense) },
      biggest: { income: biggest(income), expense: biggest(expense) },
      previousMonthExpense:
        period === 'month'
          ? calculateExpense(
              counted.filter(
                (t) =>
                  t.date.slice(0, 10) < range.start &&
                  parseDateOnly(t.date).getDate() <= lastComparedDay
              )
            )
          : null,
      loadError: false,
    })
  },
}))
