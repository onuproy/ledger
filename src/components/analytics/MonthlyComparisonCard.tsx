import { ArrowDown, ArrowUp } from 'lucide-react'
import { formatCurrency } from '../../lib/formatters'

interface MonthlyComparisonCardProps {
  thisMonth: number
  lastMonth: number
  formatAmount?: (n: number) => string
}

export function MonthlyComparisonCard({
  thisMonth,
  lastMonth,
  formatAmount = formatCurrency,
}: MonthlyComparisonCardProps) {
  const difference = thisMonth - lastMonth
  const pct = lastMonth > 0 ? Math.round((Math.abs(difference) / lastMonth) * 100) : null
  const isMore = difference > 0
  // A percentage of almost nothing says little, so show the amount instead.
  const change = pct === null || pct > 999 ? formatAmount(Math.abs(difference)) : `${pct}%`

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h2 className="mb-3 text-sm font-medium text-textprimary">Monthly Comparison</h2>

      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-textsecondary">This month</p>
          <p className="font-semibold text-textprimary">{formatAmount(thisMonth)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-textsecondary">Last month</p>
          <p className="font-semibold text-textprimary">{formatAmount(lastMonth)}</p>
        </div>
      </div>

      {difference === 0 ? (
        <p className="mt-3 text-sm font-medium text-textsecondary">Same as last month</p>
      ) : (
        <div
          className={`mt-3 flex items-center gap-1 text-sm font-medium ${
            isMore ? 'text-expense' : 'text-income'
          }`}
        >
          {isMore ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
          {change} {isMore ? 'more' : 'less'} than last month
        </div>
      )}
    </div>
  )
}
