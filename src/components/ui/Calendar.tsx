import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDate, formatMonthYear, weekdayShort } from '../../lib/formatters'
import { parseDateOnly, toDateOnly } from '../../lib/helpers'
import { localDigits, tr } from '../../lib/i18n'
import { ICON_BUTTON } from './styles'

// Weeks start on Saturday.
const WEEK = [6, 0, 1, 2, 3, 4, 5]

interface CalendarProps {
  /** YYYY-MM-DD. The same as `end` for a single day. */
  start: string
  end: string
  min?: string
  max?: string
  onPick: (date: string) => void
}

/** One month of days. The days from `start` to `end` are marked. */
export function Calendar({ start, end, min, max, onPick }: CalendarProps) {
  const [month, setMonth] = useState(() => {
    const d = end ? parseDateOnly(end) : new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const monthStart = toDateOnly(month)
  const monthEnd = toDateOnly(new Date(month.getFullYear(), month.getMonth() + 1, 0))
  const dayCount = parseDateOnly(monthEnd).getDate()
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))

  return (
    <div className="shrink-0">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={min !== undefined && min >= monthStart}
          aria-label={tr('আগের মাস', 'Previous month')}
          className={`${ICON_BUTTON} disabled:opacity-40`}
        >
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite" className="text-[15.5px] font-semibold">
          {formatMonthYear(month)}
        </span>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={max !== undefined && max <= monthEnd}
          aria-label={tr('পরের মাস', 'Next month')}
          className={`${ICON_BUTTON} disabled:opacity-40`}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {WEEK.map((day) => (
          <span key={day} className="pb-1 text-xs text-textsecondary">
            {weekdayShort(day)}
          </span>
        ))}
        {Array.from({ length: (month.getDay() + 1) % 7 }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: dayCount }, (_, i) => {
          const date = toDateOnly(new Date(month.getFullYear(), month.getMonth(), i + 1))
          const isEdge = date === start || date === end
          const isInside = date >= start && date <= end
          const isDisabled = (min !== undefined && date < min) || (max !== undefined && date > max)
          return (
            <button
              key={date}
              type="button"
              onClick={() => onPick(date)}
              disabled={isDisabled}
              aria-pressed={isInside}
              aria-label={formatDate(date, true)}
              className={`h-11 text-[15px] disabled:opacity-35 ${
                isEdge ? 'bg-accent font-bold text-white' : isInside ? 'bg-tint text-accent' : ''
              } ${date === start ? 'rounded-l-[14px]' : ''} ${date === end ? 'rounded-r-[14px]' : ''}`}
            >
              {localDigits(i + 1)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
