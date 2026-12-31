import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { formatCount, formatCurrency, formatGroupDate } from '../../lib/formatters'
import { displayName } from '../../lib/i18n'
import { isTransfer } from '../../lib/transactionGroups'
import type { CategoryGroup, DayGroup } from '../../lib/transactionGroups'
import type { TransactionWithCategory } from '../../types'
import { IconTile } from '../ui/IconTile'
import { ListCard } from '../ui/ListRow'
import { TransactionItem } from './TransactionItem'

interface DayHistoryProps {
  day: DayGroup
  /** Only one category is shown, so its transactions are listed one by one. */
  isSingleCategory: boolean
  onOpen: (transaction: TransactionWithCategory) => void
  onDelete: (transaction: TransactionWithCategory) => void
}

/** One day's transactions, grouped by category. */
export function DayHistory({ day, isSingleCategory, onOpen, onDelete }: DayHistoryProps) {
  const item = (t: TransactionWithCategory, showCategory: boolean) => (
    <TransactionItem
      key={t.id}
      transaction={t}
      showDate={false}
      showCategory={showCategory}
      onClick={() => onOpen(t)}
      onDelete={() => onDelete(t)}
    />
  )

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold">{formatGroupDate(day.date)}</h2>
        <p className="flex shrink-0 flex-wrap justify-end gap-x-2 whitespace-nowrap text-[13px] font-medium text-textsecondary">
          {day.expense > 0 && <span>−{formatCurrency(day.expense)}</span>}
          {day.income > 0 && <span>+{formatCurrency(day.income)}</span>}
        </p>
      </div>

      <ListCard>
        {day.categories.flatMap((group) =>
          isSingleCategory || group.items.length === 1 ? (
            group.items.map((t) => item(t, !isSingleCategory))
          ) : (
            <CategoryRow key={group.key} group={group} renderItem={(t) => item(t, false)} />
          )
        )}
      </ListCard>
    </section>
  )
}

interface CategoryRowProps {
  group: CategoryGroup
  renderItem: (transaction: TransactionWithCategory) => JSX.Element
}

/** Several transactions of one category on one day. Opens to show each of them. */
function CategoryRow({ group, renderItem }: CategoryRowProps) {
  const [isOpen, setIsOpen] = useState(false)
  const isIncome = group.type === 'income'
  const notes = group.items
    .map((t) => (t.note === t.category?.name ? '' : t.note))
    .filter(Boolean)
    .join(', ')

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="flex min-h-[64px] w-full items-center gap-3 px-3.5 py-2.5 text-left"
      >
        <IconTile icon={group.icon} color={group.color} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{displayName(group.name)}</span>
          <span className="flex items-center gap-1 text-[12.5px] text-textsecondary">
            <span className="min-w-0 truncate">
              {formatCount(group.items.length)}
              {notes && ` · ${notes}`}
            </span>
            <ChevronDown
              size={14}
              className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
          </span>
        </span>
        <span
          className={`shrink-0 whitespace-nowrap text-[15px] font-semibold ${
            group.items.every(isTransfer) ? '' : isIncome ? 'text-income' : 'text-expense'
          }`}
        >
          {isIncome ? '+' : '−'}
          {formatCurrency(group.amount)}
        </span>
      </button>

      {isOpen && (
        <div className="ml-3.5 divide-y divide-border border-l-2 border-t border-border border-l-accent">
          {group.items.map(renderItem)}
        </div>
      )}
    </div>
  )
}
