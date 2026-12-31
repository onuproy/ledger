import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { formatDate } from '../../lib/formatters'
import { getMonthRange, parseDateOnly, toDateOnly } from '../../lib/helpers'
import { localDigits, tr } from '../../lib/i18n'
import type { DateRange } from '../../types'
import { Calendar } from './Calendar'
import { PickButton } from './Field'
import { Sheet } from './Sheet'
import { PRIMARY_BUTTON } from './styles'

interface CustomRangeModalProps {
  initial: DateRange | null
  onApply: (range: DateRange) => void
  onClose: () => void
}

export function CustomRangeModal({ initial, onApply, onClose }: CustomRangeModalProps) {
  const now = new Date()
  const today = toDateOnly(now)
  const [range, setRange] = useState<DateRange>(
    initial ?? { start: getMonthRange(now.getMonth() + 1, now.getFullYear()).start, end: today }
  )
  // Which of the two the next tap on a day sets.
  const [active, setActive] = useState<'start' | 'end'>('start')

  function handlePick(date: string) {
    if (active === 'start') {
      setRange(({ end }) => ({ start: date, end: end < date ? date : end }))
      setActive('end')
    } else if (date < range.start) {
      setRange(({ end }) => ({ start: date, end }))
    } else {
      setRange(({ start }) => ({ start, end: date }))
      setActive('start')
    }
  }

  const days =
    Math.round(
      (parseDateOnly(range.end).getTime() - parseDateOnly(range.start).getTime()) / 86400000
    ) + 1

  return (
    <Sheet
      title={tr('তারিখ বাছুন', 'Choose dates')}
      onClose={onClose}
      footer={
        <button type="button" onClick={() => onApply(range)} className={PRIMARY_BUTTON}>
          {tr(`${localDigits(days)} দিনের হিসাব দেখুন`, `Show ${days} day${days === 1 ? '' : 's'}`)}
        </button>
      }
    >
      <div className="grid shrink-0 grid-cols-2 gap-2.5">
        <PickButton
          label={tr('শুরু', 'From')}
          value={formatDate(range.start)}
          icon={CalendarDays}
          isActive={active === 'start'}
          onClick={() => setActive('start')}
        />
        <PickButton
          label={tr('শেষ', 'To')}
          value={formatDate(range.end)}
          icon={CalendarDays}
          isActive={active === 'end'}
          onClick={() => setActive('end')}
        />
      </div>
      <Calendar start={range.start} end={range.end} max={today} onPick={handlePick} />
    </Sheet>
  )
}
