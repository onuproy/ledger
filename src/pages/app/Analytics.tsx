import { useEffect, useState } from 'react'
import { ChartPie } from 'lucide-react'
import { BarChart } from '../../components/charts/BarChart'
import { DonutChart } from '../../components/charts/DonutChart'
import { Header, SectionTitle } from '../../components/layout/Header'
import { TransactionItem } from '../../components/transactions/TransactionItem'
import { ChooseDatesButton } from '../../components/ui/ChooseDatesButton'
import { CustomRangeModal } from '../../components/ui/CustomRangeModal'
import { EmptyState } from '../../components/ui/EmptyState'
import { FitAmount } from '../../components/ui/FitAmount'
import { ListCard } from '../../components/ui/ListRow'
import { LoadError } from '../../components/ui/LoadError'
import { PeriodChips } from '../../components/ui/PeriodChips'
import { PeriodStepper } from '../../components/ui/PeriodStepper'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { formatPercent, formatSigned } from '../../lib/formatters'
import { tr } from '../../lib/i18n'
import { getAnalyticsWindow } from '../../lib/transactionPeriods'
import { useAnalyticsStore } from '../../store/analyticsStore'
import type { ChartUnit } from '../../store/analyticsStore'
import { useAuthStore } from '../../store/authStore'
import { useEntryStore } from '../../store/entryStore'
import type { AnalyticsPeriod, DateRange, TransactionType } from '../../types'

/** How a month's spending compares with the month before. */
function comparisonText(
  expense: number,
  previous: number | null,
  isCurrent: boolean
): string | undefined {
  if (!previous) return undefined
  const change = Math.round(((expense - previous) / previous) * 100)
  const percent = formatPercent(Math.abs(change), 100)
  if (isCurrent) {
    if (change === 0) return tr('গত মাসের এই সময়ের সমান', 'Same as this time last month')
    return change > 0
      ? tr(`গত মাসের এই সময়ের চেয়ে ${percent} বেশি`, `${percent} more than this time last month`)
      : tr(`গত মাসের এই সময়ের চেয়ে ${percent} কম`, `${percent} less than this time last month`)
  }
  if (change === 0) return tr('আগের মাসের সমান', 'Same as the month before')
  return change > 0
    ? tr(`আগের মাসের চেয়ে ${percent} বেশি`, `${percent} more than the month before`)
    : tr(`আগের মাসের চেয়ে ${percent} কম`, `${percent} less than the month before`)
}

function chartTitle(unit: ChartUnit, isExpense: boolean): string {
  switch (unit) {
    case 'day':
      return isExpense
        ? tr('কোন দিন কত খরচ', 'Spending by day')
        : tr('কোন দিন কত আয়', 'Income by day')
    case 'week':
      return isExpense
        ? tr('কোন সপ্তাহে কত খরচ', 'Spending by week')
        : tr('কোন সপ্তাহে কত আয়', 'Income by week')
    case 'month':
      return isExpense
        ? tr('কোন মাসে কত খরচ', 'Spending by month')
        : tr('কোন মাসে কত আয়', 'Income by month')
    case 'year':
      return isExpense
        ? tr('কোন বছরে কত খরচ', 'Spending by year')
        : tr('কোন বছরে কত আয়', 'Income by year')
  }
}

export function Analytics() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('month')
  const [type, setType] = useState<TransactionType>('expense')
  const [offset, setOffset] = useState(0)
  const [customRange, setCustomRange] = useState<DateRange | null>(null)
  const [showCustomModal, setShowCustomModal] = useState(false)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)

  const { start, end, title } = getAnalyticsWindow(period, offset, customRange)
  // The numbers on screen belong to other dates until these are the same.
  const windowKey = `${period}/${start}/${end}`

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const { openDetail, version } = useEntryStore()
  const {
    totalIncome,
    totalExpense,
    buckets,
    unit,
    slices,
    biggest,
    previousMonthExpense,
    loadError,
    fetchAnalytics,
  } = useAnalyticsStore()

  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    // Wait for auth to resolve — on a hard reload landing directly on this
    // route, authStore.initialize() hasn't finished yet, so fetching
    // immediately would read a not-yet-populated user id and silently
    // show all-zero totals with no retry once auth actually resolves.
    if (isAuthLoading) return
    let isStale = false
    fetchAnalytics(period, { start, end }).then(() => {
      if (!isStale) setLoadedKey(windowKey)
    })
    return () => {
      isStale = true
    }
  }, [isAuthLoading, userId, period, start, end, windowKey, fetchAnalytics, version, retryCount])

  const saved = totalIncome - totalExpense
  const isExpense = type === 'expense'

  function selectPeriod(next: AnalyticsPeriod) {
    setPeriod(next)
    setOffset(0)
  }

  return (
    <>
      <Header title={tr('বিশ্লেষণ', 'Analytics')} backTo="/settings" />
      <div className="flex flex-col gap-3.5 px-4 pt-1.5">
        <div className="flex gap-[7px]">
          <PeriodChips
            options={[
              { value: 'week', label: tr('৭ দিন', '7 days') },
              { value: 'month', label: tr('মাস', 'Month') },
              { value: '3months', label: tr('৩ মাস', '3 months') },
              { value: 'year', label: tr('বছর', 'Year') },
            ]}
            value={period}
            onSelect={selectPeriod}
            hasButtonAfter
          />
          <ChooseDatesButton
            isSelected={period === 'custom'}
            onClick={() => setShowCustomModal(true)}
          />
        </div>

        <div className="panel rounded-2xl px-2">
          <PeriodStepper
            title={title}
            canStep={period !== 'custom'}
            isCurrent={offset === 0}
            onStep={(by) => setOffset((o) => Math.max(0, o + by))}
          />
        </div>

        {isAuthLoading || loadedKey !== windowKey ? (
          <div className="flex animate-pulse flex-col gap-3.5">
            <div className="h-20 rounded-2xl bg-card" />
            <div className="h-[52px] rounded-2xl bg-card" />
            <div className="h-52 rounded-[20px] bg-card" />
            <div className="h-52 rounded-[20px] bg-card" />
          </div>
        ) : loadError ? (
          <LoadError
            title={tr('বিশ্লেষণ আনা যায়নি', "Couldn't load your analytics")}
            onRetry={() => {
              setLoadedKey(null)
              setRetryCount((c) => c + 1)
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <Stat
                label={saved < 0 ? tr('আয়ের চেয়ে বেশি খরচ', 'Overspent') : tr('জমা হয়েছে', 'Saved')}
                value={formatSigned(saved)}
                className={saved < 0 ? 'text-expense' : 'text-income'}
                detail={
                  totalIncome > 0 && saved >= 0
                    ? tr(
                        `আয়ের ${formatPercent(saved, totalIncome)}`,
                        `${formatPercent(saved, totalIncome)} of income`
                      )
                    : undefined
                }
              />
              <Stat
                label={tr('মোট খরচ', 'Spent')}
                value={formatSigned(totalExpense)}
                className="text-expense"
                detail={comparisonText(totalExpense, previousMonthExpense, offset === 0)}
              />
            </div>

            <SegmentedControl
              label={tr('ধরন', 'Type')}
              options={[
                { value: 'expense', label: tr('খরচ', 'Expense') },
                { value: 'income', label: tr('আয়', 'Income') },
              ]}
              value={type}
              onChange={setType}
              onPage
            />

            {slices[type].length === 0 ? (
              <EmptyState
                icon={ChartPie}
                title={
                  isExpense
                    ? tr('এই সময়ে কোনো খরচ নেই', 'No expenses in this period')
                    : tr('এই সময়ে কোনো আয় নেই', 'No income in this period')
                }
              />
            ) : (
              <>
                <section className="panel flex flex-col gap-2.5 px-3.5 py-3">
                  <SectionTitle title={chartTitle(unit, isExpense)} />
                  <BarChart
                    key={`${windowKey}-${type}`}
                    data={buckets.map((b) => ({ label: b.label, value: b[type] }))}
                  />
                </section>

                <section className="panel flex flex-col gap-3 px-3.5 py-3">
                  <SectionTitle
                    title={
                      isExpense
                        ? tr('কোথায় কত খরচ', 'Where it went')
                        : tr('আয় কোথা থেকে', 'Where it came from')
                    }
                  />
                  <DonutChart slices={slices[type]} />
                </section>

                <section className="flex flex-col gap-2">
                  <SectionTitle
                    title={
                      isExpense
                        ? tr('সবচেয়ে বড় খরচ', 'Biggest expenses')
                        : tr('সবচেয়ে বড় আয়', 'Biggest income')
                    }
                  />
                  <ListCard>
                    {biggest[type].map((t) => (
                      <TransactionItem key={t.id} transaction={t} onClick={() => openDetail(t)} />
                    ))}
                  </ListCard>
                </section>
              </>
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

interface StatProps {
  label: string
  value: string
  className: string
  detail?: string
}

function Stat({ label, value, className, detail }: StatProps) {
  return (
    <div className="panel min-w-0 rounded-2xl px-[13px] py-[11px]">
      <p className="text-[12.5px] text-textsecondary">{label}</p>
      <FitAmount value={value} size={18} className={`py-0.5 font-bold ${className}`} />
      {detail && <p className="text-xs text-textsecondary">{detail}</p>}
    </div>
  )
}
