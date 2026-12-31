import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthName } from '../../lib/formatters'
import { localDigits, tr } from '../../lib/i18n'
import { Sheet } from '../ui/Sheet'
import { ICON_BUTTON } from '../ui/styles'

interface MonthSheetProps {
  /** 1-12 */
  month: number
  year: number
  onSelect: (month: number, year: number) => void
  onClose: () => void
}

export function MonthSheet({ month, year, onSelect, onClose }: MonthSheetProps) {
  const [shownYear, setShownYear] = useState(year)

  return (
    <Sheet title={tr('মাস বাছুন', 'Choose a month')} onClose={onClose}>
      <div className="flex shrink-0 items-center justify-between">
        <button
          type="button"
          onClick={() => setShownYear((y) => y - 1)}
          className={ICON_BUTTON}
          aria-label={tr('আগের বছর', 'Previous year')}
        >
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite" className="text-[15.5px] font-semibold">
          {localDigits(shownYear)}
        </span>
        <button
          type="button"
          onClick={() => setShownYear((y) => y + 1)}
          className={ICON_BUTTON}
          aria-label={tr('পরের বছর', 'Next year')}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="grid shrink-0 grid-cols-3 gap-2">
        {Array.from({ length: 12 }, (_, i) => {
          const isSelected = i + 1 === month && shownYear === year
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                onSelect(i + 1, shownYear)
                onClose()
              }}
              aria-pressed={isSelected}
              className={`min-h-[48px] rounded-[14px] text-sm ${
                isSelected ? 'bg-accent font-semibold text-white' : 'bg-segment'
              }`}
            >
              {monthName(i)}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
