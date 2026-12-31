import { CalendarDays } from 'lucide-react'
import { tr } from '../../lib/i18n'

interface ChooseDatesButtonProps {
  isSelected: boolean
  onClick: () => void
}

/** Ends a row of period chips, and has their height. */
export function ChooseDatesButton({ isSelected, onClick }: ChooseDatesButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={tr('তারিখ বাছুন', 'Choose dates')}
      className="-my-1 flex h-11 w-11 shrink-0 items-center"
    >
      <span
        className={`flex h-9 w-full items-center justify-center rounded-xl ${
          isSelected ? 'bg-accent text-white' : 'bg-card text-textsecondary'
        }`}
      >
        <CalendarDays size={18} strokeWidth={1.8} />
      </span>
    </button>
  )
}
