import { formatCompact, formatCurrency, formatPercent } from '../../lib/formatters'
import { displayName, tr } from '../../lib/i18n'
import type { CategorySlice } from '../../store/analyticsStore'

const RADIUS = 52
const LENGTH = 2 * Math.PI * RADIUS
const GAP = 2.5

/** The share of each category, with its amount in the list beside it. */
export function DonutChart({ slices }: { slices: CategorySlice[] }) {
  const total = slices.reduce((sum, s) => sum + s.amount, 0)
  let before = 0

  return (
    <div className="flex flex-wrap items-center justify-center gap-3.5">
      <svg aria-hidden="true" width="128" height="128" viewBox="0 0 136 136" className="shrink-0">
        {slices.map((slice) => {
          const length = (slice.amount / total) * LENGTH
          const offset = -before
          before += length
          return (
            <circle
              key={slice.key}
              cx="68"
              cy="68"
              r={RADIUS}
              fill="none"
              stroke={slice.color}
              strokeWidth="19"
              strokeDasharray={`${
                slices.length > 1 ? Math.max(1, length - GAP) : LENGTH
              } ${LENGTH}`}
              strokeDashoffset={offset}
              transform="rotate(-90 68 68)"
            />
          )
        })}
        <text x="68" y="63" textAnchor="middle" className="fill-textsecondary text-xs">
          {tr('মোট', 'Total')}
        </text>
        <text x="68" y="82" textAnchor="middle" className="fill-textprimary text-base font-bold">
          {total < 100000 ? formatCurrency(Math.round(total)) : formatCompact(total)}
        </text>
      </svg>
      <ul className="flex min-w-[170px] flex-1 flex-col gap-1.5">
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center gap-[7px] text-[13px]">
            <span
              className="h-[9px] w-[9px] shrink-0 rounded-[3px]"
              style={{ backgroundColor: slice.color }}
            />
            <span className="min-w-0 flex-1 truncate">{displayName(slice.name)}</span>
            <span className="shrink-0 font-semibold">{formatCurrency(slice.amount)}</span>
            <span className="w-[30px] shrink-0 text-right text-textsecondary">
              {formatPercent(slice.amount, total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
