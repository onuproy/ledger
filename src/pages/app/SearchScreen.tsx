import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search, SearchX } from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { TransactionItem } from '../../components/transactions/TransactionItem'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field } from '../../components/ui/Field'
import { ListCard } from '../../components/ui/ListRow'
import { LoadError } from '../../components/ui/LoadError'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { SOFT_BUTTON } from '../../components/ui/styles'
import { formatCount, formatCurrency } from '../../lib/formatters'
import { displayName, toLatinDigits, tr } from '../../lib/i18n'
import { sumByType } from '../../lib/transactionGroups'
import { useAuthStore } from '../../store/authStore'
import { useEntryStore } from '../../store/entryStore'
import { useTransactionStore } from '../../store/transactionStore'
import type { TransactionTypeFilter, TransactionWithCategory } from '../../types'

const PAGE_SIZE = 50

/** Looks through every transaction, whatever its date. */
export function SearchScreen() {
  const backState = useLocation().state
  const [query, setQuery] = useState('')
  const [type, setType] = useState<TransactionTypeFilter>('all')
  const [all, setAll] = useState<TransactionWithCategory[] | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [shownCount, setShownCount] = useState(PAGE_SIZE)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const fetchExportTransactions = useTransactionStore((s) => s.fetchExportTransactions)
  const { openDetail, askDelete, version } = useEntryStore()

  const load = useCallback(async () => {
    setHasFailed(false)
    const rows = await fetchExportTransactions({ period: 'allTime', type: 'all', accountId: null })
    if (rows) setAll(rows)
    else setHasFailed(true)
  }, [fetchExportTransactions])

  useEffect(() => {
    if (!isAuthLoading) load()
  }, [isAuthLoading, userId, load, version])

  const text = query.trim().toLowerCase()

  const found = useMemo(() => {
    if (!text || !all) return []
    const digits = toLatinDigits(text).replace(/[৳,\s]/g, '')
    const isNumber = /^\d+(\.\d*)?$/.test(digits)
    return all.filter(
      (t) =>
        (type === 'all' || t.type === type) &&
        ((t.note ?? '').toLowerCase().includes(text) ||
          (t.category?.name ?? '').toLowerCase().includes(text) ||
          displayName(t.category?.name).toLowerCase().includes(text) ||
          (isNumber && String(t.amount).startsWith(digits)))
    )
  }, [all, text, type])

  const expense = sumByType(found, 'expense')
  const income = sumByType(found, 'income')
  const totals = [
    expense > 0 && `${tr('খরচ', 'expense')} ${formatCurrency(expense)}`,
    income > 0 && `${tr('আয়', 'income')} ${formatCurrency(income)}`,
  ].filter(Boolean)

  return (
    <>
      <Header title={tr('খুঁজুন', 'Search')} backTo="/transactions" backState={backState} />
      <div className="flex flex-col gap-3.5 px-4 pt-1.5">
        <Field
          label={tr('নোট, ক্যাটাগরি বা টাকার অঙ্ক', 'Note, category or amount')}
          icon={Search}
          type="search"
          autoFocus
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setShownCount(PAGE_SIZE)
          }}
          placeholder={tr('যেমন: বিল', 'e.g. bill')}
        />
        <SegmentedControl
          label={tr('ধরন', 'Type')}
          options={[
            { value: 'all', label: tr('সব', 'All') },
            { value: 'expense', label: tr('খরচ', 'Expense') },
            { value: 'income', label: tr('আয়', 'Income') },
          ]}
          value={type}
          onChange={setType}
          onPage
        />

        {hasFailed ? (
          <LoadError title={tr('লেনদেন আনা যায়নি', "Couldn't load your transactions")} onRetry={load} />
        ) : !text ? null : !all ? (
          <div className="h-40 animate-pulse rounded-[20px] bg-card" />
        ) : found.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={tr('কিছু পাওয়া যায়নি', 'Nothing found')}
            message={tr('অন্য শব্দ দিয়ে খুঁজে দেখুন।', 'Try another word.')}
          />
        ) : (
          <>
            <p role="status" className="text-[13px] text-textsecondary">
              {[formatCount(found.length), ...totals].join(' · ')}
            </p>
            <ListCard>
              {found.slice(0, shownCount).map((t) => (
                <TransactionItem
                  key={t.id}
                  transaction={t}
                  onClick={() => openDetail(t)}
                  onDelete={() => askDelete(t)}
                />
              ))}
            </ListCard>
            {found.length > shownCount && (
              <button
                type="button"
                onClick={() => setShownCount((n) => n + PAGE_SIZE)}
                className={SOFT_BUTTON}
              >
                {tr('আরও দেখুন', 'Show more')}
              </button>
            )}
          </>
        )}
      </div>
    </>
  )
}
