import { useCallback, useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Percent, PiggyBank } from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { IncomeExpenseChart } from '../../components/charts/IncomeExpenseChart'
import { CategoryDonutChart } from '../../components/charts/CategoryDonutChart'
import { SpendingTrendChart } from '../../components/charts/SpendingTrendChart'
import { TopCategoriesList } from '../../components/analytics/TopCategoriesList'
import { CategoryBreakdownList } from '../../components/analytics/CategoryBreakdownList'
import { MonthlyComparisonCard } from '../../components/analytics/MonthlyComparisonCard'
import { LoadError } from '../../components/ui/LoadError'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { TransactionItem } from '../../components/transactions/TransactionItem'
import { useAnalyticsStore } from '../../store/analyticsStore'
import { useAuthStore } from '../../store/authStore'
import type { AnalyticsPeriod, TransactionType } from '../../types'

const PERIOD_TABS: { value: AnalyticsPeriod; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: '3months', label: '3 Months' },
  { value: 'year', label: 'Year' },
]

// Analytics-only compact currency format, e.g. ৳360.7K — kept local so the
// rest of the app keeps using the full formatCurrency() from formatters.ts.
const shortAmount = (n: number): string => {
  if (n < 0) return '-' + shortAmount(-n)
  if (n >= 1000000) return '৳' + (n / 1000000).toFixed(1) + 'M'
  if (n >= 1000) return '৳' + (n / 1000).toFixed(1) + 'K'
  return '৳' + n.toFixed(0)
}

export function Analytics() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('month')
  const [activeTab, setActiveTab] = useState<TransactionType>('expense')
  const [isLoading, setIsLoading] = useState(true)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)

  const totalIncome = useAnalyticsStore((s) => s.totalIncome)
  const totalExpense = useAnalyticsStore((s) => s.totalExpense)
  const incomeVsExpense = useAnalyticsStore((s) => s.incomeVsExpense)
  const expenseCategoryBreakdown = useAnalyticsStore((s) => s.expenseCategoryBreakdown)
  const incomeCategoryBreakdown = useAnalyticsStore((s) => s.incomeCategoryBreakdown)
  const dailyTotals = useAnalyticsStore((s) => s.dailyTotals)
  const topCategories = useAnalyticsStore((s) => s.topCategories)
  const biggestTransactions = useAnalyticsStore((s) => s.biggestTransactions)
  const thisMonthExpense = useAnalyticsStore((s) => s.thisMonthExpense)
  const lastMonthExpense = useAnalyticsStore((s) => s.lastMonthExpense)
  const loadError = useAnalyticsStore((s) => s.loadError)
  const fetchAnalytics = useAnalyticsStore((s) => s.fetchAnalytics)
  const fetchMonthlyComparison = useAnalyticsStore((s) => s.fetchMonthlyComparison)

  const load = useCallback(() => {
    setIsLoading(true)
    return fetchAnalytics(period)
  }, [fetchAnalytics, period])

  useEffect(() => {
    // Wait for auth to resolve — on a hard reload landing directly on this
    // route, authStore.initialize() hasn't finished yet, so fetching
    // immediately would read a not-yet-populated user id and silently
    // show all-zero totals with no retry once auth actually resolves.
    if (isAuthLoading) return
    let isStale = false
    load().finally(() => {
      if (!isStale) setIsLoading(false)
    })
    return () => {
      isStale = true
    }
  }, [isAuthLoading, userId, load])

  useEffect(() => {
    if (isAuthLoading) return
    fetchMonthlyComparison()
  }, [isAuthLoading, userId, fetchMonthlyComparison])

  const netSavings = totalIncome - totalExpense
  const savingsRate = totalIncome > 0 ? `${Math.round((netSavings / totalIncome) * 100)}%` : '–'
  const topFiveCategories = topCategories.slice(0, 5)
  const topFiveTransactions = biggestTransactions.slice(0, 5)

  const activeCategoryBreakdown =
    activeTab === 'expense' ? expenseCategoryBreakdown : incomeCategoryBreakdown

  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <Header title="Analytics" backTo="/settings" />

      <SegmentedControl
        label="Type"
        options={[
          { value: 'expense', label: 'Expenses' },
          { value: 'income', label: 'Income' },
        ]}
        value={activeTab}
        onChange={setActiveTab}
        onPage
      />

      <div className="flex gap-2">
        {PERIOD_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setPeriod(tab.value)}
            aria-pressed={period === tab.value}
            className={`min-h-[44px] flex-1 whitespace-nowrap rounded-full px-1 text-sm font-medium ${
              period === tab.value ? 'bg-accent text-white' : 'bg-card text-textsecondary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loadError && !isLoading ? (
        <LoadError
          message="Couldn't load your analytics"
          onRetry={() => load().finally(() => setIsLoading(false))}
        />
      ) : isAuthLoading || isLoading ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-card" />
            ))}
          </div>
          <div className="h-48 animate-pulse rounded-2xl bg-card" />
          <div className="h-72 animate-pulse rounded-2xl bg-card" />
          <div className="h-40 animate-pulse rounded-2xl bg-card" />
          <div className="h-40 animate-pulse rounded-2xl bg-card" />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-card p-4">
              <ArrowUpRight size={16} className="text-income" />
              <p className="mt-2 text-xs text-textsecondary">Total Income</p>
              <p className="truncate text-lg font-bold text-income">{shortAmount(totalIncome)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <ArrowDownRight size={16} className="text-expense" />
              <p className="mt-2 text-xs text-textsecondary">Total Expense</p>
              <p className="truncate text-lg font-bold text-expense">
                {shortAmount(totalExpense)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <PiggyBank size={16} className="text-accent" />
              <p className="mt-2 text-xs text-textsecondary">Net Savings</p>
              <p
                className={`truncate text-lg font-bold ${
                  netSavings < 0 ? 'text-expense' : 'text-accent'
                }`}
              >
                {shortAmount(netSavings)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <Percent size={16} className="text-purple" />
              <p className="mt-2 text-xs text-textsecondary">Savings Rate</p>
              <p className="truncate text-lg font-bold text-purple">
                {savingsRate}
              </p>
            </div>
          </div>

          <IncomeExpenseChart data={incomeVsExpense} />

          <CategoryDonutChart
            data={activeCategoryBreakdown}
            title={activeTab === 'expense' ? 'Spending by Category' : 'Income by Category'}
            emptyMessage={
              activeTab === 'expense' ? 'No expenses this period' : 'No income this period'
            }
            formatAmount={shortAmount}
          />

          {activeCategoryBreakdown.length > 0 && (
            <CategoryBreakdownList items={activeCategoryBreakdown} formatAmount={shortAmount} />
          )}

          <SpendingTrendChart data={dailyTotals} formatAmount={shortAmount} />

          <TopCategoriesList items={topFiveCategories} />

          <div>
            <h2 className="mb-2 text-sm font-medium text-textprimary">Biggest Transactions</h2>
            {topFiveTransactions.length === 0 ? (
              <p className="rounded-2xl border border-border bg-card px-4 py-6 text-center text-sm text-textsecondary">
                No transactions this period
              </p>
            ) : (
              <div className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
                {topFiveTransactions.map((t) => (
                  <TransactionItem key={t.id} transaction={t} />
                ))}
              </div>
            )}
          </div>

          <MonthlyComparisonCard
            thisMonth={thisMonthExpense}
            lastMonth={lastMonthExpense}
            formatAmount={shortAmount}
          />
        </>
      )}
    </div>
  )
}
