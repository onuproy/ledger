import { Check } from 'lucide-react'
import { findIcon } from '../../lib/icons'
import { localDigits, tr } from '../../lib/i18n'
import { LABEL } from './styles'

interface ColorPickerProps {
  label?: string
  colors: string[]
  value: string
  onChange: (hex: string) => void
}

export function ColorPicker({
  label = tr('রং', 'Color'),
  colors,
  value,
  onChange,
}: ColorPickerProps) {
  // A colour saved by an older version stays available.
  const options = colors.includes(value) ? colors : [value, ...colors.slice(1)]
  return (
    <div className="flex shrink-0 flex-col gap-1">
      <span className={LABEL}>{label}</span>
      <div className="grid grid-cols-6 justify-items-center">
        {options.map((hex, i) => (
          <button
            key={hex}
            type="button"
            onClick={() => onChange(hex)}
            aria-label={`${label} ${localDigits(i + 1)}`}
            aria-pressed={value === hex}
            className="flex h-11 w-11 items-center justify-center"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: hex }}
            >
              {value === hex && <Check size={17} strokeWidth={2.8} />}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

interface IconPickerProps {
  label?: string
  icons: string[]
  value: string
  onChange: (icon: string) => void
  /** Shows the emoji itself instead of the line icon. */
  asEmoji?: boolean
}

const sameIcon = (a: string, b: string) => a.replace(/\uFE0F/g, '') === b.replace(/\uFE0F/g, '')

export function IconPicker({
  label = tr('আইকন', 'Icon'),
  icons,
  value,
  onChange,
  asEmoji = false,
}: IconPickerProps) {
  // An icon saved by an older version stays available.
  const options = icons.some((i) => sameIcon(i, value)) ? icons : [value, ...icons]
  return (
    <div className="flex shrink-0 flex-col gap-2">
      <span className={LABEL}>{label}</span>
      <div className="grid max-h-[232px] grid-cols-6 gap-2 overflow-y-auto">
        {options.map((icon, i) => {
          const Icon = asEmoji ? undefined : findIcon(icon)
          const isSelected = sameIcon(icon, value)
          return (
            <button
              key={icon}
              type="button"
              onClick={() => onChange(icon)}
              aria-label={`${label} ${localDigits(i + 1)}`}
              aria-pressed={isSelected}
              className={`flex h-[50px] items-center justify-center rounded-[14px] border text-xl leading-none ${
                isSelected
                  ? 'border-accent bg-tint text-accent'
                  : 'border-transparent bg-segment text-textsecondary'
              }`}
            >
              {Icon ? <Icon size={21} strokeWidth={1.8} /> : icon}
            </button>
          )
        })}
      </div>
    </div>
  )
}
