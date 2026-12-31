import { Delete, Fingerprint } from 'lucide-react'
import { localDigits, tr } from '../../lib/i18n'

export const PIN_LENGTH = 4

interface PinPadProps {
  value: string
  onChange: (value: string) => void
  isWrong?: boolean
  /** Shows a fingerprint key in the empty place. */
  onFingerprint?: () => void
  /** The keys sit on a sheet instead of on the page. */
  onSheet?: boolean
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'fingerprint', '0', 'delete']

/** The dots and number keys, for setting a PIN and for unlocking. */
export function PinPad({ value, onChange, isWrong, onFingerprint, onSheet }: PinPadProps) {
  const key = 'flex h-[72px] w-[72px] items-center justify-center rounded-full'

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        role="img"
        aria-label={tr(
          `${localDigits(PIN_LENGTH)} সংখ্যার মধ্যে ${localDigits(value.length)}টি দেওয়া হয়েছে`,
          `${value.length} of ${PIN_LENGTH} digits entered`
        )}
        className="flex gap-4"
      >
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span
            key={i}
            className={`h-[15px] w-[15px] rounded-full border-2 ${
              i >= value.length
                ? 'border-textsecondary'
                : isWrong
                  ? 'border-danger bg-danger'
                  : 'border-accent bg-accent'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-x-6 gap-y-3.5">
        {KEYS.map((k) => {
          if (k === 'fingerprint') {
            return onFingerprint ? (
              <button
                key={k}
                type="button"
                onClick={onFingerprint}
                aria-label={tr('আঙুলের ছাপ দিয়ে খুলুন', 'Unlock with fingerprint')}
                className={`${key} text-accent`}
              >
                <Fingerprint size={28} strokeWidth={1.8} />
              </button>
            ) : (
              <span key={k} />
            )
          }
          if (k === 'delete') {
            return (
              <button
                key={k}
                type="button"
                onClick={() => onChange(value.slice(0, -1))}
                aria-label={tr('শেষ সংখ্যা মুছুন', 'Delete last digit')}
                className={key}
              >
                <Delete size={25} strokeWidth={1.8} />
              </button>
            )
          }
          return (
            <button
              key={k}
              type="button"
              onClick={() => value.length < PIN_LENGTH && onChange(value + k)}
              className={`${key} text-[25px] font-medium ${onSheet ? 'bg-surface' : 'bg-card'}`}
            >
              {localDigits(k)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
