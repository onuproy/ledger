import { create } from 'zustand'
import type { TransactionType, TransactionWithCategory } from '../types'

export type EntryType = TransactionType | 'transfer'

interface EntryState {
  /** The add or edit form, when it is open. */
  form: { transaction: TransactionWithCategory | null } | null
  /** The transaction whose details are open. */
  detail: TransactionWithCategory | null
  /** The transaction that is about to be deleted. */
  deleting: TransactionWithCategory | null
  /** Goes up with every change to the transactions, so the open page loads again. */
  version: number
  openForm: (transaction?: TransactionWithCategory) => void
  closeForm: () => void
  openDetail: (transaction: TransactionWithCategory) => void
  closeDetail: () => void
  askDelete: (transaction: TransactionWithCategory) => void
  cancelDelete: () => void
  markChanged: () => void
}

/** Adding, viewing and deleting a transaction works the same on every page. See EntryHost. */
export const useEntryStore = create<EntryState>((set) => ({
  form: null,
  detail: null,
  deleting: null,
  version: 0,
  openForm: (transaction) => set({ form: { transaction: transaction ?? null }, detail: null }),
  closeForm: () => set({ form: null }),
  openDetail: (detail) => set({ detail }),
  closeDetail: () => set({ detail: null }),
  askDelete: (deleting) => set({ deleting }),
  cancelDelete: () => set({ deleting: null }),
  markChanged: () => set((s) => ({ version: s.version + 1 })),
}))
