import type { KeyboardEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { currencySymbol, formatCurrency, formatDay, formatTime } from '../../lib/formatters'
import { displayName, tr } from '../../lib/i18n'
import { isTransfer } from '../../lib/transactionGroups'
import { REVEAL_WIDTH, useSwipeReveal } from '../../hooks/useSwipeReveal'
import type { TransactionWithCategory } from '../../types'
import { IconTile } from '../ui/IconTile'

interface TransactionItemProps {
  transaction: TransactionWithCategory
  onClick?: () => void
  onDelete?: () => void
  /** Off when the category is already clear from what is above. */
  showCategory?: boolean
  /** Off when the row already sits under a date heading. */
  showDate?: boolean
  /** Shows dots in place of the amount. */
  isAmountHidden?: boolean
}

export function TransactionItem({
  transaction,
  onClick,
  onDelete,
  showCategory = true,
  showDate = true,
  isAmountHidden = false,
}: TransactionItemProps) {
  const { category, account, note, type, amount, date, time } = transaction
  const categoryName = displayName(category?.name)
  const isIncome = type === 'income'
  const transfer = isTransfer(transaction)

  const title = transfer || !note ? categoryName : note
  const details = [
    transfer ? account && displayName(account.name) : note && showCategory && categoryName,
    [showDate && formatDay(date), time && formatTime(time)].filter(Boolean).join(', '),
  ]

  const swipe = useSwipeReveal(Boolean(onDelete))

  function handleRowClick() {
    if (swipe.isOpen) swipe.close()
    else onClick?.()
  }

  return (
    <div className="relative overflow-hidden">
      {onDelete && swipe.isRevealed && (
        <button
          type="button"
          onClick={() => {
            swipe.close()
            onDelete()
          }}
          className="absolute inset-y-0 right-0 flex items-center justify-center bg-danger text-white"
          style={{ width: REVEAL_WIDTH }}
          aria-label={tr('লেনদেন মুছুন', 'Delete transaction')}
        >
          <Trash2 size={18} />
        </button>
      )}

      <div
        {...swipe.handlers}
        onClick={handleRowClick}
        {...(onClick && {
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
        className="relative flex min-h-[64px] touch-pan-y items-center gap-3 bg-card px-3.5 py-2.5 transition-transform duration-200 ease-out"
      >
        <IconTile icon={category?.icon ?? '💰'} color={category?.color} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium">{title}</p>
          <p className="truncate text-[12.5px] text-textsecondary">
            {details.filter(Boolean).join(' · ')}
          </p>
        </div>
        <p
          className={`shrink-0 whitespace-nowrap text-[15px] font-semibold ${
            transfer ? '' : isIncome ? 'text-income' : 'text-expense'
          }`}
        >
          {isIncome ? '+' : '−'}
          {isAmountHidden ? `${currencySymbol()}••••` : formatCurrency(amount)}
        </p>
      </div>
    </div>
  )
}
