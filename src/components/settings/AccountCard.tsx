import { Star, Trash2 } from 'lucide-react'
import { REVEAL_WIDTH, useSwipeReveal } from '../../hooks/useSwipeReveal'
import { formatCurrencyShort } from '../../lib/formatters'
import type { Account } from '../../types'

interface AccountCardProps {
  account: Account
  count: number
  onClick: () => void
  onDelete: () => void
}

const TYPE_LABELS: Record<string, string> = {
  cash: 'Cash',
  bank: 'Bank',
  card: 'Card',
  wallet: 'Wallet',
}

export function AccountCard({ account, count, onClick, onDelete }: AccountCardProps) {
  const swipe = useSwipeReveal()
  const isNegative = account.balance < 0

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {swipe.isRevealed && (
        <button
          onClick={() => {
            swipe.close()
            onDelete()
          }}
          className="absolute inset-y-0 right-0 flex items-center justify-center rounded-2xl bg-red-600 text-white"
          style={{ width: REVEAL_WIDTH }}
          aria-label="Delete account"
        >
          <Trash2 size={18} />
        </button>
      )}

      <button
        {...swipe.handlers}
        onClick={() => (swipe.isOpen ? swipe.close() : onClick())}
        style={{ transform: `translateX(${swipe.offset}px)` }}
        className="relative flex w-full touch-pan-y items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-transform duration-200 ease-out"
      >
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl"
          style={{ backgroundColor: `${account.color}26` }}
        >
          {account.icon}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="line-clamp-2 break-words font-medium leading-tight text-textprimary">{account.name}</p>
            {account.is_default && (
              <Star size={14} className="shrink-0 fill-amber text-amber" />
            )}
          </div>
          <span className="mt-1 inline-block rounded-full bg-surface px-2 py-0.5 text-xs text-textsecondary">
            {TYPE_LABELS[account.type] ?? account.type}
          </span>
        </div>

        <div className="shrink-0 text-right">
          <p
            className={`whitespace-nowrap font-bold min-[360px]:text-lg ${
              isNegative ? 'text-expense' : 'text-textprimary'
            }`}
          >
            {isNegative ? '-' : ''}
            {formatCurrencyShort(account.balance)}
          </p>
          <p className="text-xs text-textsecondary">
            {count} transaction{count === 1 ? '' : 's'}
          </p>
        </div>
      </button>
    </div>
  )
}
