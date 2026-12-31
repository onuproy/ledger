import { useState } from 'react'
import { Clock } from 'lucide-react'
import { toDateOnly } from '../../lib/helpers'
import { tr } from '../../lib/i18n'
import { Calendar } from './Calendar'
import { Field } from './Field'
import { Sheet } from './Sheet'
import { PRIMARY_BUTTON } from './styles'

interface DateSheetProps {
  title: string
  date: string
  /** Leave out to pick only a day. Empty when no time was saved. */
  time?: string
  min?: string
  max?: string
  onApply: (date: string, time: string) => void
  onClose: () => void
}

export function DateSheet({ title, date, time, min, max, onApply, onClose }: DateSheetProps) {
  const [day, setDay] = useState(date || toDateOnly(new Date()))
  const [clock, setClock] = useState(time ?? '')

  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={
        <button
          type="button"
          disabled={Boolean(time) && !clock}
          onClick={() => {
            onApply(day, clock)
            onClose()
          }}
          className={PRIMARY_BUTTON}
        >
          {tr('ঠিক আছে', 'Done')}
        </button>
      }
    >
      <Calendar start={day} end={day} min={min} max={max} onPick={setDay} />
      {time !== undefined && (
        <Field
          label={tr('সময়', 'Time')}
          icon={Clock}
          type="time"
          value={clock}
          onChange={(e) => setClock(e.target.value)}
        />
      )}
    </Sheet>
  )
}
