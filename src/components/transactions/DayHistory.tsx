import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { TransactionItem } from './TransactionItem'
import { formatCurrency, formatGroupDate } from '../../lib/formatters'
import type { CategoryGroup, DayGroup } from '../../lib/transactionGroups'
import type { TransactionWithCategory } from '../../types'

interface DayHistoryProps {
  day: DayGroup
  onOpen: (transaction: TransactionWithCategory) => void
  onDelete: (transaction: TransactionWithCategory) => void
}

/** One day's transactions, grouped by category. */
export function DayHistory({ day, onOpen, onDelete }: DayHistoryProps) {
  return (
    <section>
      <div className="mb-1 flex items-center justify-between gap-2 px-1">
        <h3 className="text-sm font-medium text-textsecondary">{formatGroupDate(day.date)}</h3>
        <div className="flex shrink-0 flex-wrap justify-end gap-x-2 whitespace-nowrap text-sm font-medium">
          {day.expense > 0 && (
            <span className="text-expense">-{formatCurrency(day.expense)}</span>
          )}
          {day.income > 0 && <span className="text-income">+{formatCurrency(day.income)}</span>}
        </div>
      </div>

      <div className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
        {day.categories.map((group) =>
          group.items.length === 1 ? (
            <TransactionItem
              key={group.key}
              transaction={group.items[0]}
              categoryFirst
              showDate={false}
              onClick={() => onOpen(group.items[0])}
              onDelete={() => onDelete(group.items[0])}
            />
          ) : (
            <CategoryRow key={group.key} group={group} onOpen={onOpen} onDelete={onDelete} />
          )
        )}
      </div>
    </section>
  )
}

interface CategoryRowProps extends Omit<DayHistoryProps, 'day'> {
  group: CategoryGroup
}

function CategoryRow({ group, onOpen, onDelete }: CategoryRowProps) {
  const [isOpen, setIsOpen] = useState(false)
  const isIncome = group.type === 'income'
  const notes = group.items
    .map((t) => t.note)
    .filter(Boolean)
    .join(', ')

  return (
    <div>
      <button
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-3 py-3 text-left"
      >
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
          style={{ backgroundColor: `${group.color}26` }}
        >
          {group.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-textprimary">{group.name}</span>
          <span className="block truncate text-sm text-textsecondary">
            {group.items.length} transactions{notes && ` · ${notes}`}
          </span>
        </span>
        <span className={`shrink-0 whitespace-nowrap font-medium ${isIncome ? 'text-income' : 'text-expense'}`}>
          {isIncome ? '+' : '-'}
          {formatCurrency(group.amount)}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-textsecondary transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="divide-y divide-border border-t border-border pl-4">
          {group.items.map((t) => (
            <TransactionItem
              key={t.id}
              transaction={t}
              showDate={false}
              onClick={() => onOpen(t)}
              onDelete={() => onDelete(t)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
