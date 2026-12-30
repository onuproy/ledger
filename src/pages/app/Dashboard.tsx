import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  CalendarDays,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { BalanceCard } from '../../components/charts/BalanceCard'
import { IncomeExpenseChart } from '../../components/charts/IncomeExpenseChart'
import { MiniCategoryDonut } from '../../components/charts/MiniCategoryDonut'
import { BudgetAlertCard } from '../../components/charts/BudgetAlertCard'
import { BudgetOverviewCard } from '../../components/charts/BudgetOverviewCard'
import { TopCategoriesList } from '../../components/analytics/TopCategoriesList'
import { TransactionItem } from '../../components/transactions/TransactionItem'
import { LoadError } from '../../components/ui/LoadError'
import { CustomRangeModal } from '../../components/ui/CustomRangeModal'
import { useTransactionStore } from '../../store/transactionStore'
import { useBudgetStore } from '../../store/budgetStore'
import { useAuthStore } from '../../store/authStore'
import { groupByCategory, toCategorySlices } from '../../lib/categoryAggregation'
import { formatDate } from '../../lib/formatters'
import type { DashboardPeriod, DateRange, TransactionPeriod } from '../../types'

const PERIOD_TABS: { value: DashboardPeriod; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]

// The same periods as the Transactions page names them.
const TRANSACTIONS_PERIOD: Record<DashboardPeriod, TransactionPeriod> = {
  today: 'today',
  '7d': '7d',
  month: 'month',
  year: 'year',
  custom: 'custom',
}

const SEE_ALL_LINK =
  '-my-3 inline-flex min-h-[44px] shrink-0 items-center text-sm text-accent'

export function Dashboard() {
  const navigate = useNavigate()
  const [selectedPeriod, setSelectedPeriod] = useState<DashboardPeriod>('month')
  const [customRange, setCustomRange] = useState<DateRange | null>(null)
  const [showCustomModal, setShowCustomModal] = useState(false)
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)

  const {
    transactions,
    income,
    expense,
    weeklyIncomeExpense,
    allTimeBalance,
    isLoading,
    dashboardError,
    balanceError,
    fetchDashboardData,
    fetchAllTimeBalance,
  } = useTransactionStore()
  const { overview, fetchBudgetOverview } = useBudgetStore()

  const load = useCallback(
    () =>
      Promise.all([
        fetchDashboardData(selectedPeriod, customRange ?? undefined),
        fetchBudgetOverview(),
        fetchAllTimeBalance(),
      ]),
    [selectedPeriod, customRange, fetchDashboardData, fetchBudgetOverview, fetchAllTimeBalance]
  )

  useEffect(() => {
    // Wait for auth to resolve first — on a hard reload landing directly on
    // this route, authStore.initialize() hasn't finished yet, so fetching
    // immediately would read a not-yet-populated user id and silently zero
    // everything out with no retry once auth actually resolves.
    if (isAuthLoading) return
    load().finally(() => setHasLoadedOnce(true))
  }, [isAuthLoading, userId, load])

  useEffect(() => {
    function handleFocus() {
      if (!isAuthLoading) load()
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [isAuthLoading, load])

  function handleApplyCustomRange(range: DateRange) {
    setCustomRange(range)
    setSelectedPeriod('custom')
    setShowCustomModal(false)
  }

  function handleAddTransaction(type?: 'income' | 'expense' | 'transfer') {
    navigate('/transactions', { state: { openAdd: true, type } })
  }

  const recentTransactions = transactions.slice(0, 5)

  // Derived purely from the already-fetched period transactions — no extra
  // Supabase calls, matches the same data the "Recent" list below reads.
  const topCategories = useMemo(() => groupByCategory(transactions), [transactions])
  const categorySlices = useMemo(() => toCategorySlices(topCategories, 3), [topCategories])

  if (isAuthLoading || !hasLoadedOnce) {
    return (
      <div className="flex animate-pulse flex-col gap-6 px-4 py-4">
        <div className="h-40 rounded-2xl bg-card" />
        <div className="flex gap-2">
          <div className="h-9 w-20 rounded-full bg-card" />
          <div className="h-9 w-20 rounded-full bg-card" />
          <div className="h-9 w-20 rounded-full bg-card" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="h-20 rounded-2xl bg-card" />
          <div className="h-20 rounded-2xl bg-card" />
          <div className="h-20 rounded-2xl bg-card" />
        </div>
        <div className="h-36 rounded-2xl bg-card" />
        <div className="h-48 rounded-2xl bg-card" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <BalanceCard
        balance={balanceError ? null : allTimeBalance}
        income={dashboardError ? null : income}
        expense={dashboardError ? null : expense}
        isLoading={isLoading}
      />

      <div>
        <div className="flex gap-2">
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setSelectedPeriod(tab.value)}
              aria-pressed={selectedPeriod === tab.value}
              className={`min-h-[44px] flex-1 whitespace-nowrap rounded-full px-1 text-sm font-medium ${
                selectedPeriod === tab.value
                  ? 'bg-accent text-white'
                  : 'bg-card text-textsecondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            onClick={() => setShowCustomModal(true)}
            aria-pressed={selectedPeriod === 'custom'}
            aria-label="Choose dates"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              selectedPeriod === 'custom' ? 'bg-accent text-white' : 'bg-card text-textsecondary'
            }`}
          >
            <CalendarDays size={20} />
          </button>
        </div>
        {selectedPeriod === 'custom' && customRange && (
          <p className="mt-2 px-1 text-xs text-textsecondary">
            {formatDate(customRange.start)} – {formatDate(customRange.end)}
          </p>
        )}
      </div>

      {(dashboardError || balanceError) && (
        <LoadError message="Couldn't load your data. Check your internet." onRetry={load} />
      )}

      <BudgetAlertCard items={overview} />

      <div className="grid grid-cols-3 gap-3">
        <QuickAction
          label="Expense"
          icon={<TrendingDown size={20} className="text-expense" />}
          onClick={() => handleAddTransaction('expense')}
        />
        <QuickAction
          label="Income"
          icon={<TrendingUp size={20} className="text-income" />}
          onClick={() => handleAddTransaction('income')}
        />
        <QuickAction
          label="Transfer"
          icon={<ArrowLeftRight size={20} className="text-transfer" />}
          onClick={() => handleAddTransaction('transfer')}
        />
      </div>

      {!dashboardError && (
        <>
          <TopCategoriesList
            items={topCategories.slice(0, 3)}
            action={
              <Link
                to="/transactions"
                state={{ period: TRANSACTIONS_PERIOD[selectedPeriod], customRange }}
                className={SEE_ALL_LINK}
              >
                See all →
              </Link>
            }
          />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-medium text-textprimary">Recent</h2>
              <Link
                to="/transactions"
                state={{ period: TRANSACTIONS_PERIOD[selectedPeriod], customRange }}
                className={SEE_ALL_LINK}
              >
                See all →
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-4 py-8 text-center">
                <p className="text-sm text-textsecondary">No transactions in this period</p>
                <button
                  onClick={() => handleAddTransaction()}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white hover:bg-accent-hover"
                  aria-label="Add transaction"
                >
                  <Plus size={20} />
                </button>
              </div>
            ) : (
              <div className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
                {recentTransactions.map((t) => (
                  <TransactionItem key={t.id} transaction={t} />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <BudgetOverviewCard items={overview} />

      {!dashboardError && (
        <>
          <IncomeExpenseChart
            title="Income vs Expense · This month"
            data={weeklyIncomeExpense}
            action={
              <Link to="/analytics" className={SEE_ALL_LINK}>
                See all →
              </Link>
            }
          />

          <MiniCategoryDonut slices={categorySlices} />
        </>
      )}

      {showCustomModal && (
        <CustomRangeModal
          initial={customRange}
          onApply={handleApplyCustomRange}
          onClose={() => setShowCustomModal(false)}
        />
      )}
    </div>
  )
}

interface QuickActionProps {
  label: string
  icon: ReactNode
  onClick: () => void
}

function QuickAction({ label, icon, onClick }: QuickActionProps) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-[48px] flex-col items-center gap-2 rounded-2xl border border-border bg-card py-4 text-textprimary"
    >
      {icon}
      <span className="text-xs font-medium">
        {label === 'Transfer' ? label : `+ ${label}`}
      </span>
    </button>
  )
}
