import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { fetchAllRows } from '../lib/fetchAllRows'
import { isTransfer } from '../lib/transactionGroups'
import { builtInBengaliName } from '../lib/i18n'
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

export interface SaveResult {
  error: string | null
  /** The transaction was saved, but the money in its account could not be updated. */
  isBalanceWrong?: boolean
}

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
  addTransaction: (input: TransactionInput) => Promise<SaveResult>
  updateTransaction: (
    id: string,
    input: Partial<TransactionInput>
  ) => Promise<SaveResult>
  deleteTransaction: (id: string) => Promise<SaveResult>
  createTransfer: (input: TransferInput) => Promise<SaveResult>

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

/** Returns whether the balance was changed. */
async function adjustAccountBalance(accountId: string, delta: number): Promise<boolean> {
  if (delta === 0) return true

  const read = () => supabase.from('accounts').select('balance').eq('id', accountId).single()
  const { data } = await read().then((first) => (first.data ? first : read()))
  if (!data) return false

  // Trying again is safe: it writes the same balance, not another change.
  const balance = Math.round((data.balance + delta) * 100) / 100
  const write = () => supabase.from('accounts').update({ balance }).eq('id', accountId)
  const { error } = await write().then((first) => (first.error ? write() : first))
  return !error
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

    // Storage refuses names with Bengali letters, so only the ending is kept.
    const ending = /\.[a-z0-9]{1,5}$/i.exec(file.name)?.[0] ?? ''
    const path = `${userId}/${Date.now()}${ending}`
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

    const isAdjusted = await adjustAccountBalance(
      input.account_id,
      balanceDelta(input.type, input.amount)
    )
    return { error: null, isBalanceWrong: !isAdjusted }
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

    const before = existing as Transaction
    const undo = -balanceDelta(before.type, before.amount)
    const apply = balanceDelta(merged.type, merged.amount)
    if (before.account_id === merged.account_id) {
      const isAdjusted = await adjustAccountBalance(merged.account_id, undo + apply)
      return { error: null, isBalanceWrong: !isAdjusted }
    }
    const isUndone = await adjustAccountBalance(before.account_id, undo)
    const isApplied = await adjustAccountBalance(merged.account_id, apply)
    return { error: null, isBalanceWrong: !isUndone || !isApplied }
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
    let isAdjusted = true
    if (deleted && deleted.length > 0) {
      const tx = existing as Transaction
      isAdjusted = await adjustAccountBalance(tx.account_id, -balanceDelta(tx.type, tx.amount))
    }

    set((state) => ({
      transactions: state.transactions.filter((t) => t.id !== id),
      list: state.list.filter((t) => t.id !== id),
    }))

    return { error: null, isBalanceWrong: !isAdjusted }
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

    // Both halves go in one request, so a transfer can't be saved by half.
    const shared = { user_id: userId, amount, note: 'Transfer', date, time, receipt_url: null }
    const { error } = await supabase.from('transactions').insert([
      { ...shared, account_id: fromAccountId, category_id: expenseCategoryId, type: 'expense' },
      { ...shared, account_id: toAccountId, category_id: incomeCategoryId, type: 'income' },
    ])
    if (error) return { error: error.message }

    const isOutAdjusted = await adjustAccountBalance(fromAccountId, -amount)
    const isInAdjusted = await adjustAccountBalance(toAccountId, amount)
    return { error: null, isBalanceWrong: !isOutAdjusted || !isInAdjusted }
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
        .order('time', { ascending: false, nullsFirst: false })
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

    // The Bengali app shows its own names translated, so those are accepted too.
    for (const c of (categories ?? []) as { id: string; name: string; type: string }[]) {
      const key = `${builtInBengaliName(c.name)}|${c.type}`
      if (builtInBengaliName(c.name) && !categoryMap.has(key)) categoryMap.set(key, c.id)
    }
    for (const a of (accounts ?? []) as { id: string; name: string }[]) {
      const key = builtInBengaliName(a.name)
      if (key && !accountMap.has(key)) accountMap.set(key, a.id)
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
