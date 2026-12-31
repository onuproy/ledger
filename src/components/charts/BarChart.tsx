import { useState } from 'react'
import { formatCompact, formatCurrency } from '../../lib/formatters'

interface BarChartProps {
  data: { label: string; value: number }[]
}

const BAR_AREA = 104
// With more bars than this, amounts above every bar would overlap.
const MAX_LABELLED = 5
const MAX_LABEL_LENGTH = 8
// The names of twelve months only fit side by side when they are smaller.
const MAX_WIDE_LABELS = 7

/** Bars with their amounts. Tapping one shows its amount when there is no room for all. */
export function BarChart({ data }: BarChartProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const largest = Math.max(...data.map((d) => d.value))
  const active = selected ?? data.findIndex((d) => d.value === largest)
  const amounts = data.map((d) =>
    data.length <= 3 ? formatCurrency(d.value) : formatCompact(d.value)
  )
  const showAll =
    data.length <= 3 ||
    (data.length <= MAX_LABELLED && amounts.every((a) => a.length <= MAX_LABEL_LENGTH))

  return (
    <div className="flex">
      {data.map(({ label, value }, i) => {
        const isActive = showAll || i === active
        return (
          <button
            key={i}
            type="button"
            onClick={() => setSelected(i)}
            aria-label={`${label}: ${formatCurrency(value)}`}
            className="flex min-w-0 flex-1 flex-col items-center"
          >
            <span
              className="flex w-full flex-col items-center justify-end gap-1 border-b border-border"
              style={{ height: BAR_AREA + 24 }}
            >
              {isActive && value > 0 && (
                <span className="whitespace-nowrap text-xs font-semibold">{amounts[i]}</span>
              )}
              <span
                className={`block w-[62%] max-w-[30px] shrink-0 rounded-t-md bg-bar ${
                  isActive ? '' : 'opacity-50'
                }`}
                style={{
                  height: value > 0 ? Math.max(3, (value / largest) * BAR_AREA) : 0,
                }}
              />
            </span>
            <span
              className={`whitespace-nowrap pt-1.5 ${data.length > MAX_WIDE_LABELS ? 'text-[10px]' : 'text-xs'} ${
                !showAll && isActive ? 'font-semibold' : 'text-textsecondary'
              }`}
            >
              {label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
