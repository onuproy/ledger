import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, Plus, Search } from 'lucide-react'
import { PeriodPicker } from '../../components/transactions/PeriodPicker'
import { CategoryTiles } from '../../components/transactions/CategoryTiles'
import { DayHistory } from '../../components/transactions/DayHistory'
import { AddTransactionSheet } from '../../components/transactions/AddTransactionSheet'
import type { EntryType } from '../../components/transactions/AddTransactionSheet'
import { TransactionDetailModal } from '../../components/transactions/TransactionDetailModal'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { CustomRangeModal } from '../../components/ui/CustomRangeModal'
import { LoadError } from '../../components/ui/LoadError'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { useTransactionStore } from '../../store/transactionStore'
import { useAuthStore } from '../../store/authStore'
import { formatCurrency, formatCurrencyShort, formatDate } from '../../lib/formatters'
import { getPeriodWindow } from '../../lib/transactionPeriods'
import {
  categoryKey,
  findTransferPartner,
  groupByCategoryKey,
  groupByDayAndCategory,
  isTransfer,
  sumByType,
} from '../../lib/transactionGroups'
import type { CategoryTotal } from '../../lib/transactionGroups'
import type { DateRange, TransactionPeriod, TransactionWithCategory } from '../../types'

interface TransactionsLocationState {
  openAdd?: boolean
  type?: string
  period?: TransactionPeriod
  customRange?: DateRange | null
}

export function Transactions() {
  const location = useLocation()
  const navigate = useNavigate()

  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const initialState = location.state as TransactionsLocationState | null
  const [period, setPeriod] = useState<TransactionPeriod>(initialState?.period ?? 'today')
  const [offset, setOffset] = useState(0)
  const [customRange, setCustomRange] = useState<DateRange | null>(
    initialState?.customRange ?? null
  )
  const [showCustomModal, setShowCustomModal] = useState(false)
  // Kept when the period changes, so the same categories can be compared across periods.
  const [selectedCategories, setSelectedCategories] = useState<CategoryTotal[]>([])

  const [selectedTransaction, setSelectedTransaction] = useState<TransactionWithCategory | null>(
    null
  )
  const [showAddSheet, setShowAddSheet] = useState(false)
  const [pendingType, setPendingType] = useState<EntryType | undefined>(undefined)
  const [editingTransaction, setEditingTransaction] = useState<TransactionWithCategory | null>(
    null
  )
  const [deleteTarget, setDeleteTarget] = useState<TransactionWithCategory | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)

  const list = useTransactionStore((s) => s.list)
  const isListLoading = useTransactionStore((s) => s.isListLoading)
  const listError = useTransactionStore((s) => s.listError)
  const fetchTransactions = useTransactionStore((s) => s.fetchTransactions)
  const deleteTransaction = useTransactionStore((s) => s.deleteTransaction)

  useEffect(() => {
    const state = location.state as TransactionsLocationState | null
    if (!state?.openAdd) return

    setEditingTransaction(null)
    setPendingType(
      state.type === 'income' || state.type === 'expense' || state.type === 'transfer'
        ? state.type
        : undefined
    )
    setShowAddSheet(true)

    // Clear the one-shot navigation state so this doesn't reopen on remount/back-nav.
    navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  const { start, end, title, subtitle } = getPeriodWindow(period, offset, customRange)

  const loadTransactions = useCallback(
    () => fetchTransactions({ start, end }),
    [fetchTransactions, start, end]
  )

  useEffect(() => {
    // Wait for auth to resolve — on a hard reload landing directly on this
    // route, authStore.initialize() hasn't finished yet, so fetching
    // immediately would read a not-yet-populated user id and silently
    // zero everything out with no retry once auth actually resolves.
    if (isAuthLoading) return
    loadTransactions()
  }, [isAuthLoading, userId, loadTransactions])

  function handlePeriodSelect(next: TransactionPeriod) {
    setPeriod(next)
    setOffset(0)
  }

  function handleApplyCustomRange(range: DateRange) {
    setCustomRange(range)
    handlePeriodSelect('custom')
    setShowCustomModal(false)
  }

  function handleToggleCategory(item: CategoryTotal) {
    setSelectedCategories((prev) =>
      prev.some((c) => c.key === item.key)
        ? prev.filter((c) => c.key !== item.key)
        : [...prev, item]
    )
  }

  const income = useMemo(() => sumByType(list, 'income'), [list])
  const expense = useMemo(() => sumByType(list, 'expense'), [list])
  const net = income - expense

  const selectedKeys = useMemo(
    () => new Set(selectedCategories.map((c) => c.key)),
    [selectedCategories]
  )

  const categoryTotals = useMemo(() => {
    const totals: CategoryTotal[] = groupByCategoryKey(list.filter((t) => !isTransfer(t)))
    const usedKeys = new Set(totals.map((c) => c.key))
    // A selected category stays visible at zero, so it can still be unselected.
    const unused = selectedCategories.filter((c) => !usedKeys.has(c.key))
    return [...totals, ...unused.map((c) => ({ ...c, amount: 0 }))]
  }, [list, selectedCategories])

  const history = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return list.filter(
      (t) =>
        (selectedKeys.size === 0 || (selectedKeys.has(categoryKey(t)) && !isTransfer(t))) &&
        (!q ||
          (t.note ?? '').toLowerCase().includes(q) ||
          (t.category?.name.toLowerCase().includes(q) ?? false))
    )
  }, [list, selectedKeys, searchQuery])

  const days = useMemo(() => groupByDayAndCategory(history), [history])

  const isFiltered = selectedCategories.length > 0
  const selectedExpense = sumByType(history, 'expense')
  const selectedIncome = sumByType(history, 'income')
  const selectedTotal = [
    (selectedExpense > 0 || selectedIncome === 0) && formatCurrency(selectedExpense),
    selectedIncome > 0 && `+${formatCurrency(selectedIncome)}`,
  ]
    .filter(Boolean)
    .join(' and ')
  const historySubtitle = isFiltered
    ? `${selectedCategories.map((c) => c.name).join(', ')}: ${selectedTotal}`
    : 'All categories'

  // The list holds whole days, so the other half of a transfer is always in it.
  const deletePartner = deleteTarget && findTransferPartner(list, deleteTarget)
  const isDeletingTransfer = deleteTarget !== null && isTransfer(deleteTarget)

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return
    setIsDeleting(true)
    const result = await deleteTransaction(deleteTarget.id)
    const partnerResult =
      !result.error && deletePartner ? await deleteTransaction(deletePartner.id) : null
    setIsDeleting(false)
    setDeleteTarget(null)

    if (result.error) {
      setToast({ message: "Couldn't delete it. Try again.", type: 'error' })
      return
    }
    setSelectedTransaction(null)
    if (partnerResult?.error) {
      setToast({
        message: 'Only one side of the transfer was deleted. Delete the other side too.',
        type: 'error',
      })
      return
    }
    setToast({
      message: isDeletingTransfer ? 'Transfer deleted' : 'Transaction deleted',
      type: 'success',
    })
  }

  return (
    <div className="relative flex flex-col gap-4 px-4 py-4">
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 flex flex-col gap-2 bg-surface px-4 pb-2 pt-1">
        {!searchOpen ? (
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-textprimary">Transactions</h1>
            <div className="-mr-2 flex items-center">
              <button
                onClick={() => setSearchOpen(true)}
                className="flex h-11 w-11 items-center justify-center rounded-full text-textsecondary"
                aria-label="Search"
              >
                <Search size={20} />
              </button>
              <button
                onClick={() => setShowCustomModal(true)}
                aria-pressed={period === 'custom'}
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  period === 'custom' ? 'bg-accent text-white' : 'text-textsecondary'
                }`}
                aria-label="Choose dates"
              >
                <CalendarDays size={20} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary"
              />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search transactions"
                placeholder="Search note or category"
                className="min-h-[44px] w-full rounded-lg border border-border bg-card pl-9 pr-3 text-textprimary placeholder:text-textsecondary"
              />
            </div>
            <button
              onClick={() => {
                setSearchOpen(false)
                setSearchQuery('')
              }}
              className="-mr-2 min-h-[44px] px-2 text-sm text-accent"
            >
              Cancel
            </button>
          </div>
        )}

        <PeriodPicker
          period={period}
          title={title}
          subtitle={subtitle}
          isCurrent={offset === 0}
          onSelect={handlePeriodSelect}
          onPrevious={() => setOffset((o) => o + 1)}
          onNext={() => setOffset((o) => Math.max(0, o - 1))}
        />
      </div>

      {listError ? (
        <LoadError message="Couldn't load your transactions" onRetry={loadTransactions} />
      ) : isAuthLoading || (isListLoading && list.length === 0) ? (
        <div className="flex animate-pulse flex-col gap-4">
          <div className="h-20 rounded-2xl bg-card" />
          <div className="h-32 rounded-2xl bg-card" />
          <div className="h-40 rounded-2xl bg-card" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-card px-3 py-4">
            <SummaryValue label="Expense" value={formatCurrencyShort(expense)} className="text-expense" />
            <SummaryValue label="Income" value={formatCurrencyShort(income)} className="text-income" />
            <SummaryValue
              label="Left over"
              value={`${net < 0 ? '-' : ''}${formatCurrencyShort(net)}`}
              className="text-textprimary"
            />
          </div>

          <CategoryTiles
            title="Expense"
            items={categoryTotals.filter((c) => c.type === 'expense')}
            selectedKeys={selectedKeys}
            onToggle={handleToggleCategory}
          />
          <CategoryTiles
            title="Income"
            items={categoryTotals.filter((c) => c.type === 'income')}
            selectedKeys={selectedKeys}
            onToggle={handleToggleCategory}
          />

          {(list.length > 0 || isFiltered) && (
            <div className="flex min-h-[44px] items-center justify-between gap-3 px-1">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-textprimary">History</h2>
                <p className="break-words text-sm text-textsecondary">{historySubtitle}</p>
              </div>
              {isFiltered && (
                <button
                  onClick={() => setSelectedCategories([])}
                  className="min-h-[44px] shrink-0 rounded-full bg-card px-4 text-sm font-medium text-accent"
                >
                  Show all
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col gap-4 pb-20">
            {days.map((day) => (
              <DayHistory
                key={day.date}
                day={day}
                onOpen={setSelectedTransaction}
                onDelete={setDeleteTarget}
              />
            ))}

            {days.length === 0 && (
              <div className="rounded-2xl border border-border bg-card px-4 py-10 text-center">
                <p className="break-words text-sm text-textsecondary">
                  {searchQuery.trim()
                    ? `No results for "${searchQuery.trim()}" in ${title}`
                    : `No transactions in ${title}`}
                </p>
                {searchQuery.trim() && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="mt-1 min-h-[44px] px-4 text-sm font-medium text-accent"
                  >
                    Clear search
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[430px] justify-end px-4">
        <button
          onClick={() => {
            setEditingTransaction(null)
            setPendingType(undefined)
            setShowAddSheet(true)
          }}
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg hover:bg-accent-hover"
          aria-label="Add transaction"
        >
          <Plus size={24} />
        </button>
      </div>

      {showCustomModal && (
        <CustomRangeModal
          initial={customRange}
          onApply={handleApplyCustomRange}
          onClose={() => setShowCustomModal(false)}
        />
      )}

      {(showAddSheet || editingTransaction) && (
        <AddTransactionSheet
          transaction={editingTransaction}
          defaultType={editingTransaction ? undefined : pendingType}
          onClose={() => {
            setShowAddSheet(false)
            setEditingTransaction(null)
            setPendingType(undefined)
          }}
          onSaved={(date) => {
            loadTransactions()
            const isVisible = date >= start && date <= end
            const verb = editingTransaction ? 'Updated' : 'Added'
            setToast({
              message: isVisible
                ? `Transaction ${verb.toLowerCase()}`
                : `${verb} on ${formatDate(date)}. Change the period to see it.`,
              type: 'success',
            })
          }}
        />
      )}

      {selectedTransaction && (
        <TransactionDetailModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
          onEdit={() => {
            setEditingTransaction(selectedTransaction)
            setSelectedTransaction(null)
          }}
          onDelete={() => setDeleteTarget(selectedTransaction)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={isDeletingTransfer ? 'Delete transfer?' : 'Delete transaction?'}
          message={
            !isDeletingTransfer
              ? "This can't be undone. The linked account balance will be adjusted back."
              : deletePartner
                ? "Both sides will be deleted and both account balances adjusted back. This can't be undone."
                : "Only this side will be deleted, because its other side couldn't be matched. Delete the other side yourself. This can't be undone."
          }
          isBusy={isDeleting}
          confirmLabel={isDeleting ? 'Deleting…' : 'Delete'}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </div>
  )
}

interface SummaryValueProps {
  label: string
  value: string
  className: string
}

function SummaryValue({ label, value, className }: SummaryValueProps) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-textsecondary">{label}</p>
      <p className={`mt-1 text-xs font-semibold tabular-nums tracking-tight [overflow-wrap:anywhere] min-[360px]:text-sm ${className}`}>{value}</p>
    </div>
  )
}
