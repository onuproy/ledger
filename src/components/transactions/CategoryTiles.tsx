import { formatCurrency, formatPercent } from '../../lib/formatters'
import { displayName } from '../../lib/i18n'
import type { CategoryTotal } from '../../lib/transactionGroups'
import { IconTile } from '../ui/IconTile'
import { ProgressBar } from '../ui/ProgressBar'
import { fitAmount } from '../ui/styles'

interface CategoryTilesProps {
  /** Largest first. */
  items: CategoryTotal[]
  onSelect: (item: CategoryTotal) => void
}

/** Every category used in the period with its total and share. Tapping one shows only its history. */
export function CategoryTiles({ items, onSelect }: CategoryTilesProps) {
  const total = items.reduce((sum, item) => sum + item.amount, 0)
  const largest = items[0]?.amount ?? 0

  return (
    <div className="grid grid-cols-2 gap-[9px]">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onSelect(item)}
          className="flex min-h-[66px] min-w-0 items-center gap-2.5 rounded-2xl bg-card px-[11px] py-2.5 text-left shadow-panel"
        >
          <IconTile icon={item.icon} color={item.color} size={38} />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-1 text-[13px] text-textsecondary">
              <span className="min-w-0 truncate">{displayName(item.name)}</span>
              <span className="shrink-0 text-xs">{formatPercent(item.amount, total)}</span>
            </span>
            <span
              className="mb-[5px] block font-semibold leading-tight [overflow-wrap:anywhere]"
              style={fitAmount(formatCurrency(item.amount), 15, '50vw - 91px')}
            >
              {formatCurrency(item.amount)}
            </span>
            <ProgressBar percentage={(item.amount / largest) * 100} height={4} />
          </span>
        </button>
      ))}
    </div>
  )
}
