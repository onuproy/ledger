import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, ReceiptText, Wallet } from 'lucide-react'
import { BalanceCard } from '../../components/charts/BalanceCard'
import { BudgetAlertCard } from '../../components/charts/BudgetAlertCard'
import { SECTION_LINK, SectionTitle } from '../../components/layout/Header'
import { ProfileAvatar } from '../../components/settings/ProfileAvatar'
import { TransactionItem } from '../../components/transactions/TransactionItem'
import { CustomRangeModal } from '../../components/ui/CustomRangeModal'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconTile } from '../../components/ui/IconTile'
import { ListCard } from '../../components/ui/ListRow'
import { LoadError } from '../../components/ui/LoadError'
import { PeriodChips } from '../../components/ui/PeriodChips'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { PRIMARY_BUTTON } from '../../components/ui/styles'
import {
  currencySymbol,
  formatCurrency,
  formatDateRange,
  formatFullDate,
} from '../../lib/formatters'
import { displayName, localDigits, tr } from '../../lib/i18n'
import { groupByCategoryKey, isTransfer } from '../../lib/transactionGroups'
import { getTransactionPeriods } from '../../lib/transactionPeriods'
import { useAuthStore } from '../../store/authStore'
import { useBudgetStore } from '../../store/budgetStore'
import { useEntryStore } from '../../store/entryStore'
import { useProfileStore } from '../../store/profileStore'
import { useTransactionStore } from '../../store/transactionStore'
import { useUiStore } from '../../store/uiStore'
import type { DateRange, TransactionPeriod } from '../../types'

const TOP_CATEGORIES = 4
const RECENT_COUNT = 5

/** The words before "income" and "expense" on the card, so it is clear which days they cover. */
function periodPrefix(period: TransactionPeriod): string {
  switch (period) {
    case 'today':
      return tr('আজকের', "Today's")
    case 'yesterday':
      return tr('গতকালের', "Yesterday's")
    case 'month':
      return tr('এ মাসের', 'This month:')
    case 'year':
      return tr('এ বছরের', 'This year:')
    case 'custom':
      return tr('বাছা দিনের', 'Chosen days:')
    default: {
      const days = parseInt(period, 10)
      return tr(`${localDigits(days)} দিনের`, `${days}-day`)
    }
  }
}

export function Dashboard() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState<TransactionPeriod>('today')
  const [customRange, setCustomRange] = useState<DateRange | null>(null)
  const [showCustomModal, setShowCustomModal] = useState(false)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const isHidden = useUiStore((s) => s.hideAmounts)
  const { openForm, openDetail, version } = useEntryStore()

  const {
    transactions,
    income,
    expense,
    allTimeBalance,
    hasTransactions,
    isLoading,
    dashboardError,
    balanceError,
    fetchDashboardData,
    fetchAllTimeBalance,
  } = useTransactionStore()
  const { overview, fetchBudgetOverview } = useBudgetStore()

  // The numbers on screen belong to another period until these are the same.
  const periodKey = period === 'custom' ? `${customRange?.start}/${customRange?.end}` : period
  const isOtherPeriod = loadedKey !== periodKey

  const load = useCallback(
    () =>
      Promise.all([
        fetchDashboardData(period, customRange ?? undefined),
        fetchBudgetOverview(),
        fetchAllTimeBalance(),
      ]),
    [period, customRange, fetchDashboardData, fetchBudgetOverview, fetchAllTimeBalance]
  )

  useEffect(() => {
    // Wait for auth to resolve first — on a hard reload landing directly on
    // this route, authStore.initialize() hasn't finished yet, so fetching
    // immediately would read a not-yet-populated user id and silently zero
    // everything out with no retry once auth actually resolves.
    if (isAuthLoading) return
    let isStale = false
    load().finally(() => {
      if (!isStale) setLoadedKey(periodKey)
    })
    return () => {
      isStale = true
    }
  }, [isAuthLoading, userId, load, periodKey, version])

  const categories = useMemo(
    () => groupByCategoryKey(transactions.filter((t) => t.type === 'expense' && !isTransfer(t))),
    [transactions]
  )
  const topCategories = categories.slice(0, TOP_CATEGORIES)
  const otherCategories = categories.slice(TOP_CATEGORIES)
  const otherAmount = otherCategories.reduce((sum, c) => sum + c.amount, 0)

  const money = (amount: number) => (isHidden ? `${currencySymbol()}••••` : formatCurrency(amount))
  const historyState = { period, customRange }
  const prefix = periodPrefix(period)

  return (
    <>
      <HomeHeader />

      {isAuthLoading || loadedKey === null ? (
        <div className="flex animate-pulse flex-col gap-4 px-4 pt-1">
          <div className="h-[164px] rounded-[22px] bg-card" />
          <div className="h-9 rounded-xl bg-card" />
          <div className="h-60 rounded-[20px] bg-card" />
          <div className="h-52 rounded-[20px] bg-card" />
        </div>
      ) : (
        <div className="flex flex-col gap-4 px-4 pt-1">
          <BalanceCard
            balance={balanceError ? null : allTimeBalance}
            income={dashboardError || isOtherPeriod ? null : income}
            expense={dashboardError || isOtherPeriod ? null : expense}
            incomeLabel={tr(`${prefix} আয়`, `${prefix} income`)}
            expenseLabel={tr(`${prefix} খরচ`, `${prefix} expense`)}
            isLoading={isLoading}
          />

          <div>
            <div className="flex gap-[7px]">
              <PeriodChips
                options={getTransactionPeriods()}
                value={period}
                onSelect={setPeriod}
                hasButtonAfter
              />
              <button
                type="button"
                onClick={() => setShowCustomModal(true)}
                aria-pressed={period === 'custom'}
                aria-label={tr('তারিখ বাছুন', 'Choose dates')}
                className="-my-1 flex h-11 w-11 shrink-0 items-center"
              >
                <span
                  className={`flex h-9 w-full items-center justify-center rounded-xl ${
                    period === 'custom' ? 'bg-accent text-white' : 'bg-card text-textsecondary'
                  }`}
                >
                  <CalendarDays size={18} strokeWidth={1.8} />
                </span>
              </button>
            </div>
            {period === 'custom' && customRange && (
              <p className="mt-2 px-1 text-[13px] text-textsecondary">
                {formatDateRange(customRange.start, customRange.end)}
              </p>
            )}
          </div>

          {(dashboardError || balanceError) && (
            <LoadError title={tr('হিসাব আনা যায়নি', "Couldn't load your data")} onRetry={load} />
          )}

          <BudgetAlertCard items={overview} formatAmount={money} />

          {isOtherPeriod && (
            <div className="flex animate-pulse flex-col gap-4">
              <div className="h-60 rounded-[20px] bg-card" />
              <div className="h-52 rounded-[20px] bg-card" />
            </div>
          )}

          {!dashboardError &&
            !isOtherPeriod &&
            (transactions.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title={
                  hasTransactions
                    ? tr('এই সময়ে কোনো লেনদেন নেই', 'No transactions in this period')
                    : tr('এখনো কোনো লেনদেন নেই', 'No transactions yet')
                }
                message={
                  hasTransactions
                    ? undefined
                    : tr(
                        'প্রথম খরচ বা আয়টা লিখুন। এরপর এখানেই সব হিসাব দেখবেন।',
                        'Add your first expense or income. Your totals will show up here.'
                      )
                }
              >
                <button type="button" onClick={() => openForm()} className={PRIMARY_BUTTON}>
                  {hasTransactions
                    ? tr('নতুন লেনদেন যোগ করুন', 'Add transaction')
                    : tr('প্রথম লেনদেন যোগ করুন', 'Add your first transaction')}
                </button>
              </EmptyState>
            ) : (
              <>
                {topCategories.length > 0 && (
                  <section className="panel flex flex-col gap-3 px-3.5 pb-3.5 pt-3">
                    <SectionTitle
                      title={tr('কোথায় কত খরচ', 'Where it went')}
                      action={
                        <Link to="/analytics" className={SECTION_LINK}>
                          {tr('সব দেখুন', 'See all')}
                        </Link>
                      }
                    />
                    {topCategories.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() =>
                          navigate('/transactions', { state: { ...historyState, category: c } })
                        }
                        className="-my-0.5 flex min-h-[44px] items-center gap-[11px] text-left"
                      >
                        <IconTile icon={c.icon} color={c.color} size={38} />
                        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <span className="flex justify-between gap-2 text-[14.5px]">
                            <span className="min-w-0 truncate">{displayName(c.name)}</span>
                            <span className="shrink-0 font-semibold">{money(c.amount)}</span>
                          </span>
                          <ProgressBar percentage={(c.amount / topCategories[0].amount) * 100} />
                        </span>
                      </button>
                    ))}
                    {otherCategories.length > 0 && (
                      <p className="text-[12.5px] text-textsecondary">
                        {tr(
                          `আরও ${localDigits(otherCategories.length)}টি ক্যাটাগরি`,
                          `${otherCategories.length} more`
                        )}{' '}
                        · {money(otherAmount)}
                      </p>
                    )}
                  </section>
                )}

                <section className="flex flex-col gap-2">
                  <SectionTitle
                    title={tr('সাম্প্রতিক লেনদেন', 'Recent')}
                    action={
                      <Link to="/transactions" state={historyState} className={SECTION_LINK}>
                        {tr('সব দেখুন', 'See all')}
                      </Link>
                    }
                  />
                  <ListCard>
                    {transactions.slice(0, RECENT_COUNT).map((t) => (
                      <TransactionItem
                        key={t.id}
                        transaction={t}
                        isAmountHidden={isHidden}
                        onClick={() => openDetail(t)}
                      />
                    ))}
                  </ListCard>
                </section>
              </>
            ))}
        </div>
      )}

      {showCustomModal && (
        <CustomRangeModal
          initial={customRange}
          onApply={(range) => {
            setCustomRange(range)
            setPeriod('custom')
            setShowCustomModal(false)
          }}
          onClose={() => setShowCustomModal(false)}
        />
      )}
    </>
  )
}

function HomeHeader() {
  const name = useProfileStore((s) => s.name)
  const avatarColor = useProfileStore((s) => s.avatarColor)
  const avatarEmoji = useProfileStore((s) => s.avatarEmoji)
  const [now, setNow] = useState(new Date())

  // Moves on to the next day when the app stays open past midnight.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  return (
    <header className="flex items-center justify-between gap-3 px-4 pb-2.5 pt-[calc(0.875rem+env(safe-area-inset-top))]">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-btn text-white">
          <Wallet size={21} strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <h1 className="text-[19px] font-bold leading-tight">{tr('টাকাকড়ি', 'Takakori')}</h1>
          <p className="truncate text-[12.5px] text-textsecondary">{formatFullDate(now)}</p>
        </div>
      </div>
      <Link to="/settings" aria-label={tr('প্রোফাইল', 'Profile')} className="shrink-0 rounded-full">
        <ProfileAvatar name={name} avatarColor={avatarColor} avatarEmoji={avatarEmoji} size={44} />
      </Link>
    </header>
  )
}
