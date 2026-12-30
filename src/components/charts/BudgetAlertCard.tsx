import { Link } from 'react-router-dom'
import { formatCurrency } from '../../lib/formatters'
import type { BudgetOverviewItem } from '../../types'

interface BudgetAlertCardProps {
  items: BudgetOverviewItem[]
}

// Same point at which the Budget page starts to warn.
const NEAR_LIMIT = 0.8
const MAX_ROWS = 4

/** Lists this month's budgets that are over, or nearly over. Hidden when there are none. */
export function BudgetAlertCard({ items }: BudgetAlertCardProps) {
  const alerts = items
    .filter((i) => i.amount > 0 && i.spent / i.amount >= NEAR_LIMIT)
    .sort((a, b) => b.spent / b.amount - a.spent / a.amount)
  if (alerts.length === 0) return null

  const overCount = alerts.filter((i) => i.spent > i.amount).length
  const count = overCount || alerts.length
  const title = `${count} ${count === 1 ? 'budget is' : 'budgets are'} ${
    overCount > 0 ? 'over the limit' : 'almost used up'
  }`
  const hiddenCount = alerts.length - MAX_ROWS

  return (
    <Link
      to="/budget"
      className={`block rounded-2xl border bg-card p-4 ${
        overCount > 0 ? 'border-expense' : 'border-amber'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className={`font-semibold ${overCount > 0 ? 'text-expense' : 'text-amber'}`}>
          {title}
        </h2>
        <span className="shrink-0 text-sm text-accent">Open →</span>
      </div>

      <ul className="mt-3 flex flex-col gap-3">
        {alerts.slice(0, MAX_ROWS).map((item) => {
          const left = item.amount - item.spent
          return (
            <li key={item.category.id} className="flex items-center gap-3">
              <span className="text-lg">{item.category.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-textprimary">
                  {item.category.name}
                </span>
                <span className="block text-xs text-textsecondary">
                  {formatCurrency(item.spent)} of {formatCurrency(item.amount)}
                </span>
              </span>
              <span
                className={`shrink-0 text-sm font-semibold ${
                  left < 0 ? 'text-expense' : 'text-amber'
                }`}
              >
                {formatCurrency(left)} {left < 0 ? 'over' : 'left'}
              </span>
            </li>
          )
        })}
      </ul>

      {hiddenCount > 0 && (
        <p className="mt-3 text-xs text-textsecondary">and {hiddenCount} more</p>
      )}
    </Link>
  )
}
