import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { fetchAllRows } from '../lib/fetchAllRows'
import { isTransfer } from '../lib/transactionGroups'
import { getRangeForPeriod, getRangeForExportPeriod } from '../lib/helpers'
import type { ParsedCsvRow } from '../lib/csv'
import { useAuthStore } from './authStore'
import type {
  DashboardPeriod,
  DateRange,
  ExportFilters,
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
  period: DashboardPeriod
  isLoading: boolean
  dashboardError: boolean
  fetchDashboardData: (period: DashboardPeriod, customRange?: DateRange) => Promise<void>

  // All-time net balance (income - expense across every transaction ever),
  // independent of the dashboard period filter
  // null until it has loaded
  allTimeBalance: number | null
  balanceError: boolean
  /** Whether anything was ever recorded. null until it has loaded. */
  hasTransactions: boolean | null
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
  period: 'month',
  isLoading: false,
  dashboardError: false,
  allTimeBalance: null,
  balanceError: false,
  hasTransactions: null,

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

    const fetched = await fetchAllRows<TransactionWithCategory>((from, to) =>
      supabase
        .from('transactions')
        .select('*, category:categories(*), account:accounts(*)')
        .eq('user_id', userId)
        .gte('date', periodRange.start)
        .lte('date', periodRange.end)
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

    set({
      transactions: fetched,
      income: calculateIncome(counted),
      expense: calculateExpense(counted),
      isLoading: false,
      dashboardError: false,
    })
  },

  fetchAllTimeBalance: async () => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({ allTimeBalance: null, balanceError: false, hasTransactions: null })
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

    set({
      allTimeBalance: totalIncome - totalExpense,
      balanceError: false,
      hasTransactions: rows.length > 0,
    })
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
      allTimeBalance: 0,
      hasTransactions: false,
    })

    return { error: null }
  },
}))
