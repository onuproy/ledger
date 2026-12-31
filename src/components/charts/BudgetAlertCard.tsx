import { Link } from 'react-router-dom'
import { ChevronRight, TriangleAlert } from 'lucide-react'
import { displayName, localDigits, tr } from '../../lib/i18n'
import type { BudgetOverviewItem } from '../../types'

interface BudgetAlertCardProps {
  items: BudgetOverviewItem[]
  formatAmount: (amount: number) => string
}

// Same point at which the Budget page starts to warn.
const NEAR_LIMIT = 0.8

/** Names this month's worst budget, once one is over or nearly over. */
export function BudgetAlertCard({ items, formatAmount }: BudgetAlertCardProps) {
  const alerts = items
    .filter((i) => i.amount > 0 && i.spent / i.amount >= NEAR_LIMIT)
    .sort((a, b) => b.spent / b.amount - a.spent / a.amount)
  if (alerts.length === 0) return null

  const [worst, ...others] = alerts
  const isOver = worst.spent > worst.amount
  const name = displayName(worst.category.name)
  const difference = formatAmount(Math.abs(worst.amount - worst.spent))
  const othersOver = others.some((i) => i.spent > i.amount)
  const count = others.length

  const title = isOver
    ? tr(`${name}: বাজেটের বেশি খরচ`, `${name}: over budget`)
    : tr(`${name}: বাজেট শেষের দিকে`, `${name}: budget almost used`)
  const detail = [
    isOver
      ? tr(`${difference} বেশি হয়েছে।`, `${difference} over.`)
      : tr(`আর ${difference} বাকি।`, `${difference} left.`),
    count > 0 &&
      (othersOver
        ? tr(`আরও ${localDigits(count)}টি বাজেট দেখুন`, `${count} more to check`)
        : tr(`আরও ${localDigits(count)}টি বাজেট শেষের দিকে`, `${count} more almost used`)),
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Link
      to="/budget"
      className="flex items-center gap-3 rounded-[18px] border border-warn-line bg-warn-tint px-3.5 py-3"
    >
      <TriangleAlert size={22} strokeWidth={1.8} className="shrink-0 text-warn" />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[14.5px] font-semibold">{title}</span>
        <span className="block text-[12.5px] text-warn">{detail}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-warn" />
    </Link>
  )
}
