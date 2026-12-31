import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, ReceiptText, Search, X } from 'lucide-react'
import { HEADER_BUTTON, SectionTitle, TabHeader } from '../../components/layout/Header'
import { CategoryTiles } from '../../components/transactions/CategoryTiles'
import { DayHistory } from '../../components/transactions/DayHistory'
import { CustomRangeModal } from '../../components/ui/CustomRangeModal'
import { EmptyState } from '../../components/ui/EmptyState'
import { FitAmount } from '../../components/ui/FitAmount'
import { IconTile } from '../../components/ui/IconTile'
import { ListCard } from '../../components/ui/ListRow'
import { LoadError } from '../../components/ui/LoadError'
import { PeriodChips } from '../../components/ui/PeriodChips'
import { ICON_BUTTON } from '../../components/ui/styles'
import { formatCount, formatCurrency, formatSigned } from '../../lib/formatters'
import { displayName, tr } from '../../lib/i18n'
import {
  categoryKey,
  groupByCategoryKey,
  groupByDayAndCategory,
  isTransfer,
  sumByType,
} from '../../lib/transactionGroups'
import type { CategoryTotal } from '../../lib/transactionGroups'
import { getPeriodWindow, getTransactionPeriods } from '../../lib/transactionPeriods'
import { useAuthStore } from '../../store/authStore'
import { useEntryStore } from '../../store/entryStore'
import { useTransactionStore } from '../../store/transactionStore'
import type { DateRange, TransactionPeriod } from '../../types'

interface TransactionsLocationState {
  period?: TransactionPeriod
  offset?: number
  customRange?: DateRange | null
  category?: CategoryTotal
}

export function Transactions() {
  const navigate = useNavigate()
  const initialState = useLocation().state as TransactionsLocationState | null
  const [period, setPeriod] = useState<TransactionPeriod>(initialState?.period ?? 'today')
  const [offset, setOffset] = useState(initialState?.offset ?? 0)
  const [customRange, setCustomRange] = useState<DateRange | null>(
    initialState?.customRange ?? null
  )
  const [showCustomModal, setShowCustomModal] = useState(false)
  // Kept when the period changes, so one category can be compared across periods.
  const [selected, setSelected] = useState<CategoryTotal | null>(initialState?.category ?? null)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const { openDetail, askDelete, version } = useEntryStore()

  const list = useTransactionStore((s) => s.list)
  const isListLoading = useTransactionStore((s) => s.isListLoading)
  const listError = useTransactionStore((s) => s.listError)
  const fetchTransactions = useTransactionStore((s) => s.fetchTransactions)

  const { start, end, title } = getPeriodWindow(period, offset, customRange)

  const load = useCallback(() => fetchTransactions({ start, end }), [fetchTransactions, start, end])

  useEffect(() => {
    // Wait for auth to resolve — on a hard reload landing directly on this
    // route, authStore.initialize() hasn't finished yet, so fetching
    // immediately would read a not-yet-populated user id and silently
    // zero everything out with no retry once auth actually resolves.
    if (isAuthLoading) return
    load()
  }, [isAuthLoading, userId, load, version])

  /** Remembers what was open, for coming back from the search. */
  function openSearch() {
    const state = { period, offset, customRange, category: selected ?? undefined }
    navigate('/transactions', { replace: true, state })
    navigate('/transactions/search', { state })
  }

  function selectPeriod(next: TransactionPeriod) {
    setPeriod(next)
    setOffset(0)
  }

  function selectCategory(category: CategoryTotal | null) {
    setSelected(category)
    window.scrollTo(0, 0)
  }

  const isFirstLoad = isAuthLoading || (isListLoading && list.length === 0)

  const categories = useMemo(
    () => groupByCategoryKey(list.filter((t) => !isTransfer(t))),
    [list]
  )
  const expenseCategories = categories.filter((c) => c.type === 'expense')
  const incomeCategories = categories.filter((c) => c.type === 'income')

  const history = useMemo(
    () =>
      selected ? list.filter((t) => categoryKey(t) === selected.key && !isTransfer(t)) : list,
    [list, selected]
  )
  const days = useMemo(() => groupByDayAndCategory(history), [history])

  return (
    <>
      <TabHeader
        title={tr('লেনদেন', 'History')}
        actions={
          <>
            <button
              type="button"
              onClick={openSearch}
              className={HEADER_BUTTON}
              aria-label={tr('খুঁজুন', 'Search')}
            >
              <Search size={20} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => setShowCustomModal(true)}
              aria-pressed={period === 'custom'}
              className={
                period === 'custom'
                  ? `${ICON_BUTTON} rounded-[14px] bg-accent text-white`
                  : HEADER_BUTTON
              }
              aria-label={tr('তারিখ বাছুন', 'Choose dates')}
            >
              <CalendarDays size={20} strokeWidth={1.8} />
            </button>
          </>
        }
      >
        <PeriodChips
          options={getTransactionPeriods()}
          value={period}
          onSelect={selectPeriod}
        />
      </TabHeader>

      <div className="flex flex-col gap-4 px-4 pt-2">
        {listError ? (
          <LoadError title={tr('লেনদেন আনা যায়নি', "Couldn't load your transactions")} onRetry={load} />
        ) : (
          <>
            <section className="panel px-2 pb-3.5 pt-1.5">
              <PeriodStepper
                title={title}
                canStep={period !== 'custom'}
                isCurrent={offset === 0}
                onStep={(by) => setOffset((o) => Math.max(0, o + by))}
              />
              {selected ? (
                <SelectedCategory
                  category={selected}
                  amount={isFirstLoad ? null : history.reduce((sum, t) => sum + t.amount, 0)}
                  onClear={() => selectCategory(null)}
                />
              ) : (
                <Totals
                  expense={isFirstLoad ? null : sumByType(list, 'expense')}
                  income={isFirstLoad ? null : sumByType(list, 'income')}
                />
              )}
            </section>

            {isFirstLoad && (
              <div className="flex animate-pulse flex-col gap-4">
                <div className="h-40 rounded-[20px] bg-card" />
                <div className="h-40 rounded-[20px] bg-card" />
              </div>
            )}

            {!selected && expenseCategories.length > 0 && (
              <section className="flex flex-col gap-2">
                <SectionTitle title={tr('কোথায় কত খরচ', 'Where it went')} />
                <CategoryTiles items={expenseCategories} onSelect={selectCategory} />
              </section>
            )}

            {!selected && incomeCategories.length > 0 && (
              <section className="flex flex-col gap-2">
                <SectionTitle title={tr('আয় কোথা থেকে', 'Where it came from')} />
                <ListCard>
                  {incomeCategories.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => selectCategory(c)}
                      className="flex min-h-[64px] w-full items-center gap-3 px-3.5 py-2.5 text-left"
                    >
                      <IconTile icon={c.icon} color={c.color} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">
                          {displayName(c.name)}
                        </span>
                        <span className="block text-[12.5px] text-textsecondary">
                          {formatCount(c.items.length)}
                        </span>
                      </span>
                      <span className="shrink-0 text-[15px] font-semibold text-income">
                        +{formatCurrency(c.amount)}
                      </span>
                    </button>
                  ))}
                </ListCard>
              </section>
            )}

            {days.map((day) => (
              <DayHistory
                key={day.date}
                day={day}
                isSingleCategory={selected !== null}
                onOpen={openDetail}
                onDelete={askDelete}
              />
            ))}

            {!isFirstLoad && days.length === 0 && (
              <EmptyState
                icon={ReceiptText}
                title={tr('এই সময়ে কোনো লেনদেন নেই', 'No transactions in this period')}
                message={tr('ওপর থেকে অন্য সময় বেছে দেখুন।', 'Try another period above.')}
              />
            )}
          </>
        )}
      </div>

      {showCustomModal && (
        <CustomRangeModal
          initial={customRange}
          onApply={(range) => {
            setCustomRange(range)
            selectPeriod('custom')
            setShowCustomModal(false)
          }}
          onClose={() => setShowCustomModal(false)}
        />
      )}
    </>
  )
}

interface PeriodStepperProps {
  title: string
  canStep: boolean
  isCurrent: boolean
  /** 1 goes one period back, -1 one forward. */
  onStep: (by: 1 | -1) => void
}

function PeriodStepper({ title, canStep, isCurrent, onStep }: PeriodStepperProps) {
  return (
    <div className="flex min-h-[44px] items-center justify-between">
      {canStep && (
        <button
          type="button"
          onClick={() => onStep(1)}
          className={ICON_BUTTON}
          aria-label={tr('আগের সময়', 'Previous period')}
        >
          <ChevronLeft size={20} />
        </button>
      )}
      <h2 aria-live="polite" className="flex-1 text-center text-[15px] font-semibold">
        {title}
      </h2>
      {canStep && (
        <button
          type="button"
          onClick={() => onStep(-1)}
          disabled={isCurrent}
          className={`${ICON_BUTTON} disabled:text-textsecondary disabled:opacity-40`}
          aria-label={tr('পরের সময়', 'Next period')}
        >
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  )
}

/** The amounts are null while they load. */
function Totals({ expense, income }: { expense: number | null; income: number | null }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 px-1.5 pt-0.5">
      <SummaryValue
        label={tr('খরচ', 'Expense')}
        value={expense === null ? '…' : formatCurrency(expense)}
        className="bg-expense-tint text-expense"
      />
      <SummaryValue
        label={tr('আয়', 'Income')}
        value={income === null ? '…' : formatCurrency(income)}
        className="bg-income-tint text-income"
      />
      <SummaryValue
        label={tr('বাকি', 'Left over')}
        value={income === null || expense === null ? '…' : formatSigned(income - expense)}
        className="bg-surface text-textprimary"
      />
    </div>
  )
}

function SummaryValue(props: { label: string; value: string; className: string }) {
  return (
    <div className={`min-w-0 rounded-[13px] px-2 py-2 ${props.className}`}>
      <p className="text-xs text-textsecondary">{props.label}</p>
      <FitAmount value={props.value} size={15.5} className="font-semibold" />
    </div>
  )
}

interface SelectedCategoryProps {
  category: CategoryTotal
  /** null while it loads. */
  amount: number | null
  onClear: () => void
}

function SelectedCategory({ category, amount, onClear }: SelectedCategoryProps) {
  return (
    <div className="flex items-center gap-3 px-1.5 pt-0.5">
      <IconTile icon={category.icon} color={category.color} size={48} />
      <div className="min-w-0 flex-1">
        <h3 className="break-words text-[13px] text-textsecondary">{displayName(category.name)}</h3>
        <FitAmount
          value={amount === null ? '…' : formatCurrency(amount)}
          size={23}
          className={`font-bold ${category.type === 'income' ? 'text-income' : ''}`}
        />
      </div>
      <button
        type="button"
        onClick={onClear}
        aria-label={tr('সব ক্যাটাগরি দেখুন', 'Show all categories')}
        className={`${ICON_BUTTON} rounded-full bg-surface text-textsecondary`}
      >
        <X size={19} />
      </button>
    </div>
  )
}
