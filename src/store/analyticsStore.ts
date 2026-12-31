import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { fetchAllRows } from '../lib/fetchAllRows'
import { monthNameShort, weekdayShort } from '../lib/formatters'
import { getRangeForAnalyticsPeriod, parseDateOnly, toDateOnly } from '../lib/helpers'
import { localDigits, tr } from '../lib/i18n'
import { groupByCategoryKey, isTransfer } from '../lib/transactionGroups'
import type { CategoryTotal } from '../lib/transactionGroups'
import { useAuthStore } from './authStore'
import { calculateIncome, calculateExpense } from './transactionStore'
import type { AnalyticsPeriod, TransactionType, TransactionWithCategory } from '../types'

const OTHERS_COLOR = '#6b7280'
const MAX_SLICES = 6
const BIGGEST_COUNT = 5

/** One bar of the chart: a day, a part of the month, or a month. */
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
  /** Spent up to the same day of last month. null for any period but the month. */
  lastMonthExpense: number | null
  loadError: boolean
  fetchAnalytics: (period: AnalyticsPeriod) => Promise<void>
}

const EMPTY = {
  totalIncome: 0,
  totalExpense: 0,
  buckets: [],
  slices: { income: [], expense: [] },
  biggest: { income: [], expense: [] },
  lastMonthExpense: null,
  loadError: false,
}

function makeBuckets(
  transactions: TransactionWithCategory[],
  period: AnalyticsPeriod
): ChartBucket[] {
  const now = new Date()
  const keys: string[] = []
  const buckets: ChartBucket[] = []
  const add = (key: string, label: string) => {
    keys.push(key)
    buckets.push({ label, income: 0, expense: 0 })
  }
  let keyOf: (date: Date) => string

  if (period === 'week') {
    keyOf = toDateOnly
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      add(keyOf(day), weekdayShort(day.getDay()))
    }
  } else if (period === 'month') {
    keyOf = (date) => String(Math.floor((date.getDate() - 1) / 7))
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    for (let first = 1; first <= lastDay; first += 7) {
      const last = Math.min(first + 6, lastDay)
      add(String((first - 1) / 7), localDigits(first === last ? first : `${first}–${last}`))
    }
  } else {
    keyOf = (date) => `${date.getFullYear()}-${date.getMonth()}`
    // The year starts in January, like its totals.
    const count = period === '3months' ? 3 : now.getMonth() + 1
    for (let i = count - 1; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1)
      add(keyOf(month), monthNameShort(month.getMonth()))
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

  fetchAnalytics: async (period) => {
    const request = ++latestRequest
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set(EMPTY)
      return
    }

    const range = getRangeForAnalyticsPeriod(period)
    const now = new Date()
    // The month is compared with last month, so that is loaded with it.
    const lastMonthStart = toDateOnly(new Date(now.getFullYear(), now.getMonth() - 1, 1))
    const start = period === 'month' ? lastMonthStart : range.start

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
      buckets: makeBuckets(current, period),
      slices: { income: makeSlices(income), expense: makeSlices(expense) },
      biggest: { income: biggest(income), expense: biggest(expense) },
      lastMonthExpense:
        period === 'month'
          ? calculateExpense(
              counted.filter(
                (t) =>
                  t.date.slice(0, 10) < range.start &&
                  parseDateOnly(t.date).getDate() <= now.getDate()
              )
            )
          : null,
      loadError: false,
    })
  },
}))
