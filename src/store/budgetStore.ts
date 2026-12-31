import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { fetchAllRows } from '../lib/fetchAllRows'
import { getMonthRange } from '../lib/helpers'
import { useAuthStore } from './authStore'
import type {
  Budget,
  BudgetCategoryItem,
  BudgetInput,
  BudgetOverviewItem,
  Category,
  Transaction,
} from '../types'

interface BudgetOverviewState {
  overview: BudgetOverviewItem[]
  isLoading: boolean
  fetchBudgetOverview: () => Promise<void>

  // Full Budget screen (month-scoped)
  items: BudgetCategoryItem[]
  totalBudgeted: number
  totalSpent: number
  isScreenLoading: boolean
  screenError: boolean
  fetchBudgets: (month: number, year: number) => Promise<void>
  setBudget: (
    input: BudgetInput,
    month: number,
    year: number
  ) => Promise<{ error: string | null }>
  deleteBudget: (budget: Budget) => Promise<{ error: string | null }>
  stopRecurringAndDelete: (budget: Budget) => Promise<{ error: string | null }>
  ensureRecurringBudgets: (month: number, year: number) => Promise<void>
}

// Which user/month/year combos have been checked for recurring auto-copy this
// session, so it only runs once per month visited. Holds the running copy, so a
// second visit meanwhile waits for it instead of reading the budgets too early.
const recurringCopies = new Map<string, Promise<void>>()

// Only the newest request may write its result, so changing month quickly
// can't leave another month's budgets on screen.
let latestBudgetsRequest = 0

// "This month only" deletes, kept on this device. Without them the recurring
// budget would be copied straight back into the month it was deleted from.
const SKIPPED_KEY = 'ledger:skippedRecurringBudgets'

function readSkipped(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(SKIPPED_KEY) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function skipKey(userId: string, categoryId: string, month: number, year: number): string {
  return `${userId}:${categoryId}:${year}-${month}`
}

function setSkipped(key: string, skipped: boolean): void {
  try {
    const others = readSkipped().filter((k) => k !== key)
    localStorage.setItem(SKIPPED_KEY, JSON.stringify(skipped ? [...others, key] : others))
  } catch {
    // Storage is unavailable (e.g. private browsing): the budget may come back.
  }
}

/**
 * Recurring budgets that the given month doesn't have yet: the latest earlier
 * one for each category without a budget of its own.
 */
function missingRecurringBudgets<T extends Budget>(
  recurring: T[],
  existingCategoryIds: Set<string>,
  month: number,
  year: number
): T[] {
  const latestByCategory = new Map<string, T>()
  const skipped = new Set(readSkipped())
  for (const b of recurring) {
    if (skipped.has(skipKey(b.user_id, b.category_id, month, year))) continue
    const isEarlier = b.year < year || (b.year === year && b.month < month)
    if (!isEarlier || existingCategoryIds.has(b.category_id)) continue
    const latest = latestByCategory.get(b.category_id)
    if (!latest || b.year > latest.year || (b.year === latest.year && b.month > latest.month)) {
      latestByCategory.set(b.category_id, b)
    }
  }
  return Array.from(latestByCategory.values())
}

/** Turns repeating off in every month that has this category's budget. The amounts stay. */
function stopRepeating(userId: string, categoryId: string) {
  return supabase
    .from('budgets')
    .update({ is_recurring: false })
    .eq('user_id', userId)
    .eq('category_id', categoryId)
    .eq('is_recurring', true)
}

export const useBudgetStore = create<BudgetOverviewState>((set) => ({
  overview: [],
  isLoading: false,

  items: [],
  totalBudgeted: 0,
  totalSpent: 0,
  isScreenLoading: false,
  screenError: false,

  fetchBudgetOverview: async () => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({ overview: [] })
      return
    }

    set({ isLoading: true })

    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()
    const { start: monthStart, end: monthEnd } = getMonthRange(month, year)

    const [budgetsRes, recurringRes, transactions] = await Promise.all([
      supabase
        .from('budgets')
        .select('*, category:categories(*)')
        .eq('user_id', userId)
        .eq('month', month)
        .eq('year', year),
      supabase
        .from('budgets')
        .select('*, category:categories(*)')
        .eq('user_id', userId)
        .eq('is_recurring', true),
      fetchAllRows<Pick<Transaction, 'category_id' | 'amount'>>((from, to) =>
        supabase
          .from('transactions')
          .select('category_id, amount')
          .eq('user_id', userId)
          .eq('type', 'expense')
          .gte('date', monthStart)
          .lte('date', monthEnd)
          .order('id', { ascending: true })
          .range(from, to)
      ),
    ])

    if (budgetsRes.error || !budgetsRes.data || !transactions) {
      set({ isLoading: false })
      return
    }

    const spentByCategory = new Map<string, number>()
    for (const t of transactions) {
      spentByCategory.set(t.category_id, (spentByCategory.get(t.category_id) ?? 0) + t.amount)
    }

    type BudgetRow = Budget & { category: Category | null }
    const saved = budgetsRes.data as unknown as BudgetRow[]
    // Recurring budgets are only copied into a new month when the Budget page
    // is opened, so include the ones still waiting to be copied.
    const budgets = saved.concat(
      missingRecurringBudgets(
        (recurringRes.data ?? []) as unknown as BudgetRow[],
        new Set(saved.map((b) => b.category_id)),
        month,
        year
      )
    )
    const overview: BudgetOverviewItem[] = budgets
      .filter((b): b is Budget & { category: Category } => b.category !== null)
      .map((b) => ({
        category: b.category,
        spent: spentByCategory.get(b.category_id) ?? 0,
        amount: b.amount,
      }))

    set({ overview, isLoading: false })
  },

  fetchBudgets: async (month, year) => {
    const request = ++latestBudgetsRequest
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({ items: [], totalBudgeted: 0, totalSpent: 0, screenError: false })
      return
    }

    set({ isScreenLoading: true })

    const { start: monthStart, end: monthEnd } = getMonthRange(month, year)

    const [categoriesRes, budgetsRes, transactions] = await Promise.all([
      supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .eq('type', 'expense')
        .order('sort_order', { ascending: true }),
      supabase
        .from('budgets')
        .select('*')
        .eq('user_id', userId)
        .eq('month', month)
        .eq('year', year),
      fetchAllRows<Pick<Transaction, 'category_id' | 'amount'>>((from, to) =>
        supabase
          .from('transactions')
          .select('category_id, amount')
          .eq('user_id', userId)
          .eq('type', 'expense')
          .gte('date', monthStart)
          .lte('date', monthEnd)
          .order('id', { ascending: true })
          .range(from, to)
      ),
    ])

    if (request !== latestBudgetsRequest) return
    if (categoriesRes.error || !categoriesRes.data || budgetsRes.error || !transactions) {
      set({ isScreenLoading: false, screenError: true })
      return
    }

    const budgetByCategory = new Map<string, Budget>()
    for (const b of (budgetsRes.data ?? []) as Budget[]) {
      budgetByCategory.set(b.category_id, b)
    }

    const spentByCategory = new Map<string, number>()
    for (const t of transactions) {
      spentByCategory.set(t.category_id, (spentByCategory.get(t.category_id) ?? 0) + t.amount)
    }

    const items: BudgetCategoryItem[] = (categoriesRes.data as Category[]).map((category) => ({
      category,
      budget: budgetByCategory.get(category.id) ?? null,
      spent: spentByCategory.get(category.id) ?? 0,
    }))

    const totalBudgeted = items.reduce((sum, i) => sum + (i.budget?.amount ?? 0), 0)
    const totalSpent = items.reduce((sum, i) => sum + (i.budget ? i.spent : 0), 0)

    set({ items, totalBudgeted, totalSpent, isScreenLoading: false, screenError: false })
  },

  setBudget: async (input, month, year) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    const { data: existing } = await supabase
      .from('budgets')
      .select('id, is_recurring')
      .eq('user_id', userId)
      .eq('category_id', input.category_id)
      .eq('month', month)
      .eq('year', year)
      .maybeSingle()

    if (existing) {
      const { error } = await supabase
        .from('budgets')
        .update({ amount: input.amount, period: input.period, is_recurring: input.is_recurring })
        .eq('id', existing.id)
      if (error) return { error: error.message }
      if (existing.is_recurring && !input.is_recurring) {
        // Other months still marked as repeating would bring the budget back.
        const { error: stopError } = await stopRepeating(userId, input.category_id)
        if (stopError) return { error: stopError.message }
      }
      if (input.is_recurring) recurringCopies.clear()
      return { error: null }
    }

    const { error } = await supabase.from('budgets').insert({
      user_id: userId,
      category_id: input.category_id,
      amount: input.amount,
      period: input.period,
      is_recurring: input.is_recurring,
      month,
      year,
    })
    if (error) return { error: error.message }
    setSkipped(skipKey(userId, input.category_id, month, year), false)
    if (input.is_recurring) recurringCopies.clear()
    return { error: null }
  },

  deleteBudget: async (budget) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    const { error } = await supabase.from('budgets').delete().eq('id', budget.id)
    if (error) return { error: error.message }
    if (budget.is_recurring) {
      setSkipped(skipKey(userId, budget.category_id, budget.month, budget.year), true)
    }
    return { error: null }
  },

  stopRecurringAndDelete: async (budget) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    const { error: updateError } = await stopRepeating(userId, budget.category_id)
    if (updateError) return { error: updateError.message }

    const { error: deleteError } = await supabase.from('budgets').delete().eq('id', budget.id)
    if (deleteError) return { error: deleteError.message }

    return { error: null }
  },

  ensureRecurringBudgets: async (month, year) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return

    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()
    const isFuture = year > currentYear || (year === currentYear && month > currentMonth)
    if (isFuture) return

    const key = `${userId}:${year}-${month}`
    const running = recurringCopies.get(key)
    if (running) return running

    const copy = async () => {
      const [existingRes, recurringRes] = await Promise.all([
        supabase
          .from('budgets')
          .select('category_id')
          .eq('user_id', userId)
          .eq('month', month)
          .eq('year', year),
        supabase.from('budgets').select('*').eq('user_id', userId).eq('is_recurring', true),
      ])

      if (existingRes.error || recurringRes.error) {
        recurringCopies.delete(key)
        return
      }

      const existingCategoryIds = new Set(
        (existingRes.data ?? []).map((b: { category_id: string }) => b.category_id)
      )

      const toInsert = missingRecurringBudgets(
        (recurringRes.data ?? []) as Budget[],
        existingCategoryIds,
        month,
        year
      ).map((b) => ({
        user_id: userId,
        category_id: b.category_id,
        amount: b.amount,
        period: b.period,
        is_recurring: true,
        month,
        year,
      }))

      if (toInsert.length === 0) return

      const { error } = await supabase.from('budgets').insert(toInsert)
      if (error) recurringCopies.delete(key)
    }

    const promise = copy()
    recurringCopies.set(key, promise)
    return promise
  },
}))
