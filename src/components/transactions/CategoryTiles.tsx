import { formatCurrencyShort } from '../../lib/formatters'
import type { CategoryTotal } from '../../lib/transactionGroups'

interface CategoryTilesProps {
  title: string
  items: CategoryTotal[]
  selectedKeys: Set<string>
  onToggle: (item: CategoryTotal) => void
}

/** Every category used in the period with its total. Tapping one filters the history. */
export function CategoryTiles({ title, items, selectedKeys, onToggle }: CategoryTilesProps) {
  if (items.length === 0) return null

  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-medium text-textprimary">{title}</h2>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => {
          const isSelected = selectedKeys.has(item.key)
          return (
            <button
              key={item.key}
              onClick={() => onToggle(item)}
              aria-pressed={isSelected}
              className={`flex min-h-[56px] min-w-0 items-center gap-2.5 rounded-2xl border-2 px-2 py-1.5 text-left ${
                isSelected ? 'border-accent bg-accent/20' : 'border-border bg-card'
              }`}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg"
                style={{ backgroundColor: `${item.color}26` }}
              >
                {item.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-textprimary">{item.name}</span>
                <span
                  className={`block text-[13px] font-semibold tabular-nums tracking-tight [overflow-wrap:anywhere] min-[360px]:text-sm ${
                    item.type === 'income' ? 'text-income' : 'text-textprimary'
                  }`}
                >
                  {item.type === 'income' ? '+' : ''}
                  {formatCurrencyShort(item.amount)}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
