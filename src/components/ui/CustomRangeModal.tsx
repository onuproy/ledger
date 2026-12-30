import { useState } from 'react'
import { getMonthRange, toDateOnly } from '../../lib/helpers'
import type { DateRange } from '../../types'
import { PRIMARY_BUTTON, Sheet } from './Sheet'

interface CustomRangeModalProps {
  initial: DateRange | null
  onApply: (range: DateRange) => void
  onClose: () => void
}

const DATE_INPUT =
  'mt-1 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary'

export function CustomRangeModal({ initial, onApply, onClose }: CustomRangeModalProps) {
  const now = new Date()
  const today = toDateOnly(now)
  const [start, setStart] = useState(
    initial?.start ?? getMonthRange(now.getMonth() + 1, now.getFullYear()).start
  )
  const [end, setEnd] = useState(initial?.end ?? today)

  return (
    <Sheet
      title="Choose dates"
      onClose={onClose}
      footer={
        <button
          disabled={!start || !end}
          onClick={() => onApply(start <= end ? { start, end } : { start: end, end: start })}
          className={PRIMARY_BUTTON}
        >
          Show these dates
        </button>
      }
    >
      <div className="flex flex-col gap-3">
        <label className="text-sm text-textsecondary">
          Start date
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            max={today}
            className={DATE_INPUT}
          />
        </label>
        <label className="text-sm text-textsecondary">
          End date
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            max={today}
            className={DATE_INPUT}
          />
        </label>
      </div>
    </Sheet>
  )
}
