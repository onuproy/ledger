import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { toDateOnly } from '../lib/helpers'
import { tr } from '../lib/i18n'
import { useAuthStore } from './authStore'
import { useTransactionStore, type SaveResult } from './transactionStore'
import type { Goal, GoalDeposit, GoalInput } from '../types'

interface AddFundsResult {
  error: string | null
  completed: boolean
}

interface GoalState {
  goals: Goal[]
  isLoading: boolean
  loadError: boolean
  fetchGoals: () => Promise<void>
  addGoal: (input: GoalInput) => Promise<{ error: string | null }>
  updateGoal: (
    id: string,
    input: Partial<GoalInput> & { is_completed?: boolean }
  ) => Promise<{ error: string | null }>
  deleteGoal: (id: string) => Promise<{ error: string | null }>
  /** Takes the amount from the account, records it as a Savings expense, and adds it to the goal. */
  addFunds: (
    id: string,
    amount: number,
    note: string,
    accountId: string | null
  ) => Promise<AddFundsResult>
  /** The newest deposits that can belong to this goal. null when they could not be loaded. */
  fetchDeposits: (goal: Goal) => Promise<GoalDeposit[] | null>
  /** Changes a deposit, its account and the goal together. An amount of 0 removes the deposit. */
  correctDeposit: (id: string, deposit: GoalDeposit, amount: number) => Promise<SaveResult>
  /** Changes only the goal. */
  correctTotal: (id: string, total: number) => Promise<{ error: string | null }>
}

const SAVINGS_CATEGORY_NAME = 'Savings'
const DEPOSITS_SHOWN = 4
const DEPOSITS_READ = 50

/** The note a deposit gets when the user writes none, in both languages. */
const depositNotes = (goalName: string) => [`${goalName}: টাকা জমা`, `Added to ${goalName}`]

async function findOrCreateSavingsCategory(userId: string): Promise<string | null> {
  const { data: existing, error: lookupError } = await supabase
    .from('categories')
    .select('id')
    .eq('user_id', userId)
    .eq('type', 'expense')
    .eq('name', SAVINGS_CATEGORY_NAME)
    .limit(1)

  if (lookupError) return null
  if (existing?.[0]) return existing[0].id

  const { data: created, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      name: SAVINGS_CATEGORY_NAME,
      icon: '🎯',
      color: '#a855f7',
      type: 'expense',
      is_default: false,
      sort_order: 999,
    })
    .select('id')
    .single()

  if (error || !created) return null
  return created.id
}

export const useGoalStore = create<GoalState>((set, get) => ({
  goals: [],
  isLoading: false,
  loadError: false,

  fetchGoals: async () => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({ goals: [], loadError: false })
      return
    }

    set({ isLoading: true })

    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .order('is_completed', { ascending: true })
      .order('deadline', { ascending: true })

    if (error || !data) {
      set({ isLoading: false, loadError: true })
      return
    }

    set({ goals: data, isLoading: false, loadError: false })
  },

  addGoal: async (input) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    const { error } = await supabase.from('goals').insert({
      ...input,
      user_id: userId,
      is_completed: input.current_amount >= input.target_amount,
    })

    if (error) return { error: error.message }
    return { error: null }
  },

  updateGoal: async (id, input) => {
    const { error } = await supabase.from('goals').update(input).eq('id', id)
    if (error) return { error: error.message }
    return { error: null }
  },

  deleteGoal: async (id) => {
    const { error } = await supabase.from('goals').delete().eq('id', id)
    if (error) return { error: error.message }

    set((state) => ({ goals: state.goals.filter((g) => g.id !== id) }))
    return { error: null }
  },

  addFunds: async (id, amount, note, accountId) => {
    const failed = (error: string): AddFundsResult => ({ error, completed: false })

    const userId = useAuthStore.getState().user?.id
    if (!userId) return failed('Not signed in')

    const goal = get().goals.find((g) => g.id === id)
    if (!goal) return failed('Goal not found')

    // Reverts the steps already done, so a failure part way changes nothing.
    let undo = async () => {}

    if (accountId) {
      const { data: account, error: accountError } = await supabase
        .from('accounts')
        .select('balance')
        .eq('id', accountId)
        .single()
      if (accountError || !account) return failed("Couldn't read the account. Try again.")

      const categoryId = await findOrCreateSavingsCategory(userId)
      if (!categoryId) return failed("Couldn't find the Savings category. Try again.")

      const { data: expense, error: expenseError } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          account_id: accountId,
          category_id: categoryId,
          type: 'expense',
          amount,
          note: note || tr(...(depositNotes(goal.name) as [string, string])),
          date: toDateOnly(new Date()),
          time: new Date().toTimeString().slice(0, 5),
          receipt_url: null,
        })
        .select('id')
        .single()
      if (expenseError || !expense) return failed("Couldn't record the expense. Try again.")

      const undoExpense = async () => {
        await supabase.from('transactions').delete().eq('id', expense.id)
      }

      const { error: balanceError } = await supabase
        .from('accounts')
        .update({ balance: account.balance - amount })
        .eq('id', accountId)
      if (balanceError) {
        await undoExpense()
        return failed("Couldn't update the account. Try again.")
      }

      undo = async () => {
        await undoExpense()
        await supabase.from('accounts').update({ balance: account.balance }).eq('id', accountId)
      }
    }

    const newAmount = goal.current_amount + amount
    const completed = newAmount >= goal.target_amount

    const { error } = await supabase
      .from('goals')
      .update({ current_amount: newAmount, is_completed: completed })
      .eq('id', id)

    if (error) {
      await undo()
      return failed("Couldn't update the goal. Try again.")
    }

    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === id ? { ...g, current_amount: newAmount, is_completed: completed } : g
      ),
    }))

    return { error: null, completed }
  },

  fetchDeposits: async (goal) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return null

    const { data: categories, error: categoryError } = await supabase
      .from('categories')
      .select('id')
      .eq('user_id', userId)
      .eq('type', 'expense')
      .eq('name', SAVINGS_CATEGORY_NAME)
    if (categoryError || !categories) return null
    if (categories.length === 0) return []

    const { data, error } = await supabase
      .from('transactions')
      .select('id, amount, note, date')
      .eq('user_id', userId)
      .in(
        'category_id',
        categories.map((c) => c.id)
      )
      .order('date', { ascending: false })
      .order('time', { ascending: false, nullsFirst: false })
      .limit(DEPOSITS_READ)
    if (error || !data) return null

    // Deposits don't say which goal they are for, but the usual note names it.
    const otherNotes = get()
      .goals.filter((g) => g.id !== goal.id && g.name !== goal.name)
      .flatMap((g) => depositNotes(g.name))
    return data.filter((d) => !otherNotes.includes(d.note ?? '')).slice(0, DEPOSITS_SHOWN)
  },

  correctDeposit: async (id, deposit, amount) => {
    const goal = get().goals.find((g) => g.id === id)
    if (!goal) return { error: 'Goal not found' }

    const { error } = await get().correctTotal(id, goal.current_amount - deposit.amount + amount)
    if (error) return { error }

    const { updateTransaction, deleteTransaction } = useTransactionStore.getState()
    const result =
      amount === 0
        ? await deleteTransaction(deposit.id)
        : await updateTransaction(deposit.id, { amount })
    // The goal goes back too, so a failure changes nothing.
    if (result.error) await get().correctTotal(id, goal.current_amount)
    return result
  },

  correctTotal: async (id, total) => {
    const goal = get().goals.find((g) => g.id === id)
    if (!goal) return { error: 'Goal not found' }

    const change = {
      current_amount: Math.round(total * 100) / 100,
      is_completed: total >= goal.target_amount,
    }
    const { error } = await supabase.from('goals').update(change).eq('id', id)
    if (error) return { error: error.message }

    set((state) => ({ goals: state.goals.map((g) => (g.id === id ? { ...g, ...change } : g)) }))
    return { error: null }
  },
}))
