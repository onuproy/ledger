import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { fetchAllRows } from '../lib/fetchAllRows'
import { useAuthStore } from './authStore'
import type { Account, AccountInput } from '../types'

interface AccountState {
  accounts: Account[]
  transactionCounts: Record<string, number>
  /** The accounts loaded, but how many transactions use them is unknown. */
  didCountFail: boolean
  isLoading: boolean
  loadError: boolean
  fetchAccounts: () => Promise<void>
  addAccount: (input: AccountInput) => Promise<{ error: string | null }>
  updateAccount: (id: string, input: Partial<AccountInput>) => Promise<{ error: string | null }>
  deleteAccount: (id: string) => Promise<{ error: string | null }>
}

async function clearOtherDefaults(userId: string, exceptId?: string): Promise<void> {
  let query = supabase
    .from('accounts')
    .update({ is_default: false })
    .eq('user_id', userId)
    .eq('is_default', true)

  if (exceptId) query = query.neq('id', exceptId)

  await query
}

export const useAccountStore = create<AccountState>((set) => ({
  accounts: [],
  transactionCounts: {},
  didCountFail: false,
  isLoading: false,
  loadError: false,

  fetchAccounts: async () => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) {
      set({ accounts: [], transactionCounts: {} })
      return
    }

    set({ isLoading: true })

    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('name', { ascending: true })

    if (error || !data) {
      set({ isLoading: false, loadError: true })
      return
    }

    const rows = await fetchAllRows<{ account_id: string }>((from, to) =>
      supabase
        .from('transactions')
        .select('account_id')
        .eq('user_id', userId)
        .order('id', { ascending: true })
        .range(from, to)
    )

    const counts: Record<string, number> = {}
    for (const t of rows ?? []) {
      counts[t.account_id] = (counts[t.account_id] ?? 0) + 1
    }

    set({
      accounts: data,
      transactionCounts: counts,
      didCountFail: !rows,
      isLoading: false,
      loadError: false,
    })
  },

  addAccount: async (input) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    if (input.is_default) {
      await clearOtherDefaults(userId)
    }

    const { error } = await supabase.from('accounts').insert({ ...input, user_id: userId })
    if (error) return { error: error.message }
    return { error: null }
  },

  updateAccount: async (id, input) => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return { error: 'Not signed in' }

    if (input.is_default) {
      await clearOtherDefaults(userId, id)
    }

    const { error } = await supabase.from('accounts').update(input).eq('id', id)
    if (error) return { error: error.message }
    return { error: null }
  },

  deleteAccount: async (id) => {
    const { error } = await supabase.from('accounts').delete().eq('id', id)
    if (error) return { error: error.message }

    set((state) => ({ accounts: state.accounts.filter((a) => a.id !== id) }))
    return { error: null }
  },
}))
