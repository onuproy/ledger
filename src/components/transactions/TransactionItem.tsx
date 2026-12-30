import type { KeyboardEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { formatCurrency, formatDate, formatTime } from '../../lib/formatters'
import { REVEAL_WIDTH, useSwipeReveal } from '../../hooks/useSwipeReveal'
import type { TransactionWithCategory } from '../../types'

interface TransactionItemProps {
  transaction: TransactionWithCategory
  onClick?: () => void
  onDelete?: () => void
  /** Shows the category as the title and the note under it. */
  categoryFirst?: boolean
  /** Off when the row already sits under a date heading. */
  showDate?: boolean
}

export function TransactionItem({
  transaction,
  onClick,
  onDelete,
  categoryFirst = false,
  showDate = true,
}: TransactionItemProps) {
  const { category, note, type, amount, date, time } = transaction
  const categoryName = category?.name ?? 'Uncategorized'
  const primaryLabel = categoryFirst ? categoryName : note || categoryName
  const secondaryLabel = categoryFirst ? note : note && category?.name
  const when = [showDate && formatDate(date), time && formatTime(time)].filter(Boolean).join(' · ')
  const isIncome = type === 'income'

  const swipe = useSwipeReveal(Boolean(onDelete))
  const isTappable = Boolean(onClick)

  function handleRowClick() {
    if (swipe.isOpen) swipe.close()
    else onClick?.()
  }

  return (
    <div className="relative overflow-hidden">
      {onDelete && swipe.isRevealed && (
        <button
          onClick={() => {
            swipe.close()
            onDelete()
          }}
          className="absolute inset-y-0 right-0 flex items-center justify-center bg-red-600 text-white"
          style={{ width: REVEAL_WIDTH }}
          aria-label="Delete transaction"
        >
          <Trash2 size={18} />
        </button>
      )}

      <div
        {...swipe.handlers}
        onClick={handleRowClick}
        {...(isTappable && {
          role: 'button',
          tabIndex: 0,
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleRowClick()
            }
          },
        })}
        style={{ transform: `translateX(${swipe.offset}px)` }}
        className="relative flex touch-pan-y items-center gap-3 bg-card py-3 transition-transform duration-200 ease-out"
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
          style={{ backgroundColor: `${category?.color ?? '#94a3b8'}26` }}
        >
          {category?.icon ?? '💰'}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-textprimary">{primaryLabel}</p>
          {secondaryLabel && (
            <p className="truncate text-sm text-textsecondary">{secondaryLabel}</p>
          )}
        </div>

        <div className="shrink-0 text-right">
          <p className={`whitespace-nowrap font-medium ${isIncome ? 'text-income' : 'text-expense'}`}>
            {isIncome ? '+' : '-'}
            {formatCurrency(amount)}
          </p>
          <p className="text-xs text-textsecondary">
            {when}
          </p>
        </div>
      </div>
    </div>
  )
}
