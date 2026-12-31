import { ChevronLeft, ChevronRight } from 'lucide-react'
import { tr } from '../../lib/i18n'
import { ICON_BUTTON } from './styles'

interface PeriodStepperProps {
  title: string
  canStep: boolean
  isCurrent: boolean
  /** 1 goes one period back, -1 one forward. */
  onStep: (by: 1 | -1) => void
}

/** The dates on screen, with arrows to the period before and after. */
export function PeriodStepper({ title, canStep, isCurrent, onStep }: PeriodStepperProps) {
  return (
    <div className="flex min-h-[44px] items-center justify-between">
      {canStep && (
        <button
          type="button"
          onClick={() => onStep(1)}
          className={ICON_BUTTON}
          aria-label={tr('আগের সময়', 'Previous period')}
        >
          <ChevronLeft size={20} />
        </button>
      )}
      <h2 aria-live="polite" className="flex-1 text-center text-[15px] font-semibold">
        {title}
      </h2>
      {canStep && (
        <button
          type="button"
          onClick={() => onStep(-1)}
          disabled={isCurrent}
          className={`${ICON_BUTTON} disabled:text-textsecondary disabled:opacity-40`}
          aria-label={tr('পরের সময়', 'Next period')}
        >
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  )
}
