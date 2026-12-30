import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { fetchAllRows } from '../lib/fetchAllRows'
import { isTransfer } from '../lib/transactionGroups'
import { getRangeForPeriod, getLast7DaysRange, getRangeForExportPeriod } from '../lib/helpers'
import { formatDayAbbrev } from '../lib/formatters'
import type { ParsedCsvRow } from '../lib/csv'
import { useAuthStore } from './authStore'
import type {
  DailyTotal,
  DashboardPeriod,
  DateRange,
  ExportFilters,
  IncomeExpensePoint,
  Transaction,
  TransactionInput,
  TransactionWithCategory,
  TransferInput,
} from '../types'

// Only the newest request may write its result, so switching periods quickly
// can't leave an older period's data on screen.
let latestDashboardRequest = 0
let latestListRequest = 0

interface TransactionState {
  // Dashboard summary data
  transactions: TransactionWithCategory[]
  income: number
  expense: number
  dailyTotals: DailyTotal[]
  weeklyIncomeExpense: IncomeExpensePoint[]
  period: DashboardPeriod
  isLoading: boolean
  dashboardError: boolean
  fetchDashboardData: (period: DashboardPeriod, customRange?: DateRange) => Promise<void>

  // All-time net balance (income - expense across every transaction ever),
  // independent of the dashboard period filter
  // null until it has loaded
  allTimeBalance: number | null
  balanceError: boolean
  fetchAllTimeBalance: () => Promise<void>

  // Transactions screen: every transaction in the chosen date range
  list: TransactionWithCategory[]
  listRange: DateRange | null
  isListLoading: boolean
  listError: boolean
  fetchTransactions: (range: DateRange) => Promise<void>

  // Mutations
  uploadReceipt: (file: File) => Promise<string | null>
  addTransaction: (input: TransactionInput) => Promise<{ error: string | null }>
  updateTransaction: (
    id: string,
    input: Partial<TransactionInput>
  ) => Promise<{ error: string | null }>
  deleteTransaction: (id: string) => Promise<{ error: string | null }>
  createTransfer: (input: TransferInput) => Promise<{ error: string | null }>

  // Export / Import / Bulk
  fetchExportTransactions: (filters: ExportFilters) => Promise<TransactionWithCategory[] | null>
  importTransactions: (rows: ParsedCsvRow[]) => Promise<{ imported: number; skipped: number }>
  deleteAllTransactions: () => Promise<{ error: string | null }>
}

export function calculateIncome(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)
}

export function calculateExpense(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)
}

export function groupByDay(transactions: Transaction[]): DailyTotal[] {
  const { start } = getLast7DaysRange()
  const days: DailyTotal[] = []

  for (let i = 6; i >= 0; i--) {
    const date = new Date(start)
    date.setDate(date.getDate() + (6 - i))
    days.push({ day: formatDayAbbrev(date), total: 0 })
  }

  const startDate = new Date(start)

  for (const t of transactions) {
    if (t.type !== 'expense') continue
    const txDate = new Date(t.date)
    const dayIndex = Math.round(
      (new Date(t.date.slice(0, 10)).getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    )
    if (dayIndex >= 0 && dayIndex < 7 && !Number.isNaN(txDate.getTime())) {
      days[dayIndex].total += t.amount
    }
  }

  return days
}

/** Buckets this calendar month's income/expense into Week 1, Week 2, etc. */
export function groupByWeekOfMonth(transactions: Transaction[]): IncomeExpensePoint[] {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const numWeeks = Math.ceil(daysInMonth / 7)

  const weeks: IncomeExpensePoint[] = Array.from({ length: numWeeks }, (_, i) => ({
    label: `Week ${i + 1}`,
    income: 0,
    expense: 0,
  }))

  for (const t of transactions) {
    const d = new Date(t.date.slice(0, 10))
    if (d.getFullYear() !== year || d.getMonth() !== month) continue

    const weekIndex = Math.min(Math.floor((d.getDate() - 1) / 7), numWeeks - 1)
    if (t.type === 'income') weeks[weekIndex].income += t.amount
    else weeks[weekIndex].expense += t.amount
  }

  return weeks
}

async function adjustAccountBalance(accountId: string, delta: number): Promise<void> {
  const { data } = await supabase
    .from('accounts')
    .select('balance')
    .eq('id', accountId)
    .single()

  if (!data) return

  await supabase
    .from('accounts')
    .update({ balance: data.balance + delta })
    .eq('id', accountId)
}

function balanceDelta(type: Transaction['type'], amount: number): number {
  return type === 'income' ? amount : -amount
}

async function findOrCreateCategory(
  userId: string,
  name: string,
  type: Transaction['type']
): Promise<string | null> {
  const { data: existing, error: lookupError } = await supabase
    .from('categories')
    .select('id')
    .eq('user_id', userId)
    .eq('type', type)
    .eq('name', name)
    .limit(1)

  if (lookupError) return null
  if (existing?.[0]) return existing[0].id

  const { data: created, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      name,
      icon: '🔁',
      color: '#6366f1',
      type,
      is_default: false,
      sort_order: 999,
    })
    .select('id')
    .single()

  if (error || !created) return null
  return created.id
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  income: 0,
  expense: 0,
  dailyTotals: groupByDay([]),
  weeklyIncomeExpense: groupByWeekOfMonth([]),
  period: 'month',
  isLoading: false,
  dashboardError: false,
  allTimeBalance: null,
  balanceError: false,

  list: [],
  listRange: null,
  isListLoading: false,
  listError: false,

  fetchDashboardData: async (period, customRange) => {
    const request = ++latestDashboardRequest
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({
        transactions: [],
        income: 0,
        expense: 0,
        dailyTotals: groupByDay([]),
        weeklyIncomeExpense: groupByWeekOfMonth([]),
        period,
        isLoading: false,
        dashboardError: false,
      })
      return
    }

    set({ isLoading: true, period })

    const periodRange =
      period === 'custom' && customRange
        ? customRange
        : getRangeForPeriod(period === 'custom' ? 'month' : period)
    const last7 = getLast7DaysRange()
    const thisMonth = getRangeForPeriod('month')
    const sortedEnds = [periodRange.end, last7.end, thisMonth.end].sort()
    const start = [periodRange.start, last7.start, thisMonth.start].sort()[0]
    const end = sortedEnds[sortedEnds.length - 1]

    const fetched = await fetchAllRows<TransactionWithCategory>((from, to) =>
      supabase
        .from('transactions')
        .select('*, category:categories(*)')
        .eq('user_id', userId)
        .gte('date', start)
        .lte('date', end)
        .order('date', { ascending: false })
        .order('time', { ascending: false, nullsFirst: false })
        .order('id', { ascending: false })
        .range(from, to)
    )

    if (request !== latestDashboardRequest) return
    if (!fetched) {
      set({ isLoading: false, dashboardError: true })
      return
    }

    const counted = fetched.filter((t) => !isTransfer(t))
    const periodTransactions = fetched.filter(
      (t) => t.date >= periodRange.start && t.date <= periodRange.end
    )

    const countedInPeriod = periodTransactions.filter((t) => !isTransfer(t))

    set({
      transactions: periodTransactions,
      income: calculateIncome(countedInPeriod),
      expense: calculateExpense(countedInPeriod),
      dailyTotals: groupByDay(counted),
      weeklyIncomeExpense: groupByWeekOfMonth(counted),
      isLoading: false,
      dashboardError: false,
    })
  },

  fetchAllTimeBalance: async () => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({ allTimeBalance: null, balanceError: false })
      return
    }

    const rows = await fetchAllRows<Pick<Transaction, 'type' | 'amount'>>((from, to) =>
      supabase
        .from('transactions')
        .select('type, amount')
        .eq('user_id', userId)
        .order('id', { ascending: true })
        .range(from, to)
    )

    if (!rows) {
      set({ balanceError: true })
      return
    }

    const totalIncome = rows.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const totalExpense = rows.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)

    set({ allTimeBalance: totalIncome - totalExpense, balanceError: false })
  },

  fetchTransactions: async (range) => {
    const request = ++latestListRequest
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({ list: [], listRange: range, isListLoading: false, listError: false })
      return
    }

    const previous = get().listRange
    const sameRange = previous?.start === range.start && previous?.end === range.end
    set({
      listRange: range,
      isListLoading: true,
      listError: false,
      // Keep rows on screen while refreshing the same dates; clear them for new dates.
      ...(sameRange ? {} : { list: [] }),
    })

    const rows = await fetchAllRows<TransactionWithCategory>((from, to) =>
      supabase
        .from('transactions')
        .select('*, category:categories(*), account:accounts(*)')
        .eq('user_id', userId)
        .gte('date', range.start)
        .lte('date', range.end)
        .order('date', { ascending: false })
        .order('time', { ascending: false, nullsFirst: false })
        .order('id', { ascending: false })
        .range(from, to)
    )

    if (request !== latestListRequest) return
    set(rows ? { list: rows, isListLoading: false } : { isListLoading: false, listError: true })
  },

  uploadReceipt: async (file) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return null

    const path = `${userId}/${Date.now()}-${file.name}`
    const { error } = await supabase.storage.from('receipts').upload(path, file)
    if (error) return null

    const { data } = supabase.storage.from('receipts').getPublicUrl(path)
    return data.publicUrl
  },

  addTransaction: async (input) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    const { error } = await supabase
      .from('transactions')
      .insert({ ...input, user_id: userId })

    if (error) return { error: error.message }

    await adjustAccountBalance(input.account_id, balanceDelta(input.type, input.amount))

    return { error: null }
  },

  updateTransaction: async (id, input) => {
    const { data: existing, error: fetchError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', id)
      .single()

    if (fetchError || !existing) {
      return { error: fetchError?.message ?? 'Transaction not found' }
    }

    const merged: Transaction = { ...(existing as Transaction), ...input }

    const { error } = await supabase.from('transactions').update(input).eq('id', id)
    if (error) return { error: error.message }

    await adjustAccountBalance(
      (existing as Transaction).account_id,
      -balanceDelta((existing as Transaction).type, (existing as Transaction).amount)
    )
    await adjustAccountBalance(merged.account_id, balanceDelta(merged.type, merged.amount))

    return { error: null }
  },

  deleteTransaction: async (id) => {
    const { data: existing, error: fetchError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', id)
      .single()

    if (fetchError || !existing) {
      return { error: fetchError?.message ?? 'Transaction not found' }
    }

    const { data: deleted, error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .select('id')
    if (error) return { error: error.message }

    // Nothing comes back when it was already deleted, e.g. by a second tap.
    // The balance was put back then, so it must not change again.
    if (deleted && deleted.length > 0) {
      const tx = existing as Transaction
      await adjustAccountBalance(tx.account_id, -balanceDelta(tx.type, tx.amount))
    }

    set((state) => ({
      transactions: state.transactions.filter((t) => t.id !== id),
      list: state.list.filter((t) => t.id !== id),
    }))

    return { error: null }
  },

  createTransfer: async ({ fromAccountId, toAccountId, amount, date, time }) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    if (fromAccountId === toAccountId) {
      return { error: 'Choose two different accounts' }
    }

    const [expenseCategoryId, incomeCategoryId] = await Promise.all([
      findOrCreateCategory(userId, 'Transfer', 'expense'),
      findOrCreateCategory(userId, 'Transfer', 'income'),
    ])

    if (!expenseCategoryId || !incomeCategoryId) {
      return { error: 'Could not set up the Transfer category' }
    }

    const outResult = await get().addTransaction({
      account_id: fromAccountId,
      category_id: expenseCategoryId,
      type: 'expense',
      amount,
      note: 'Transfer',
      date,
      time,
      receipt_url: null,
    })
    if (outResult.error) return { error: outResult.error }

    const inResult = await get().addTransaction({
      account_id: toAccountId,
      category_id: incomeCategoryId,
      type: 'income',
      amount,
      note: 'Transfer',
      date,
      time,
      receipt_url: null,
    })
    if (inResult.error) return { error: inResult.error }

    return { error: null }
  },

  fetchExportTransactions: async (filters) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return null

    const range = getRangeForExportPeriod(filters.period, filters.customRange)

    const rows = await fetchAllRows<TransactionWithCategory>((from, to) => {
      let query = supabase
        .from('transactions')
        .select('*, category:categories(*), account:accounts(*)')
        .eq('user_id', userId)
        .gte('date', range.start)
        .lte('date', range.end)

      if (filters.type !== 'all') query = query.eq('type', filters.type)
      if (filters.accountId) query = query.eq('account_id', filters.accountId)

      return query
        .order('date', { ascending: false })
        .order('id', { ascending: false })
        .range(from, to)
    })

    return rows
  },

  importTransactions: async (rows) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { imported: 0, skipped: rows.length }

    const [{ data: categories }, { data: accounts }] = await Promise.all([
      supabase.from('categories').select('id, name, type').eq('user_id', userId),
      supabase.from('accounts').select('id, name').eq('user_id', userId),
    ])

    const categoryMap = new Map<string, string>()
    for (const c of (categories ?? []) as { id: string; name: string; type: string }[]) {
      categoryMap.set(`${c.name.toLowerCase()}|${c.type}`, c.id)
    }
    const accountMap = new Map<string, string>()
    for (const a of (accounts ?? []) as { id: string; name: string }[]) {
      accountMap.set(a.name.toLowerCase(), a.id)
    }

    let imported = 0
    let skipped = 0

    for (const row of rows) {
      if (row.type !== 'income' && row.type !== 'expense') {
        skipped++
        continue
      }

      const categoryId = categoryMap.get(`${row.categoryName.toLowerCase()}|${row.type}`)
      const accountId = accountMap.get(row.accountName.toLowerCase())

      if (!categoryId || !accountId) {
        skipped++
        continue
      }

      const result = await get().addTransaction({
        account_id: accountId,
        category_id: categoryId,
        type: row.type,
        amount: row.amount,
        note: row.note,
        date: row.date,
        time: null,
        receipt_url: null,
      })

      if (result.error) skipped++
      else imported++
    }

    return { imported, skipped }
  },

  deleteAllTransactions: async () => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    const { error } = await supabase.from('transactions').delete().eq('user_id', userId)
    if (error) return { error: error.message }

    set({
      transactions: [],
      list: [],
      income: 0,
      expense: 0,
      dailyTotals: groupByDay([]),
      allTimeBalance: 0,
    })

    return { error: null }
  },
}))
