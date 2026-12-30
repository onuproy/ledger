import { ChevronLeft, ChevronRight } from 'lucide-react'
import { TRANSACTION_PERIODS } from '../../lib/transactionPeriods'
import type { TransactionPeriod } from '../../types'

interface PeriodPickerProps {
  period: TransactionPeriod
  title: string
  subtitle: string
  isCurrent: boolean
  onSelect: (period: TransactionPeriod) => void
  onPrevious: () => void
  onNext: () => void
}

const STEP_BUTTON =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-textprimary disabled:opacity-30'

export function PeriodPicker({
  period,
  title,
  subtitle,
  isCurrent,
  onSelect,
  onPrevious,
  onNext,
}: PeriodPickerProps) {
  const canStep = period !== 'custom'

  return (
    <div className="flex flex-col gap-2">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {TRANSACTION_PERIODS.map(({ value, label }) => (
          <button
            key={value}
            onClick={(e) => {
              e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' })
              onSelect(value)
            }}
            aria-pressed={period === value}
            className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium ${
              period === value ? 'bg-accent text-white' : 'bg-card text-textsecondary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex min-h-[44px] items-center justify-between gap-2">
        {canStep && (
          <button onClick={onPrevious} className={STEP_BUTTON} aria-label="Previous period">
            <ChevronLeft size={20} />
          </button>
        )}
        <div className="flex-1 text-center" aria-live="polite">
          <p className="font-semibold text-textprimary">{title}</p>
          <p className="text-xs text-textsecondary">{subtitle}</p>
        </div>
        {canStep && (
          <button
            onClick={onNext}
            disabled={isCurrent}
            className={STEP_BUTTON}
            aria-label="Next period"
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>
    </div>
  )
}
