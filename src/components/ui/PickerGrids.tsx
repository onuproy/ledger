import type { ColorSwatch } from '../../types'

interface ColorPickerProps {
  colors: ColorSwatch[]
  value: string
  onChange: (hex: string) => void
}

export function ColorPicker({ colors, value, onChange }: ColorPickerProps) {
  return (
    <div className="grid grid-cols-6 justify-items-center">
      {colors.map((swatch) => (
        <button
          key={swatch.hex}
          type="button"
          onClick={() => onChange(swatch.hex)}
          aria-label={swatch.name}
          aria-pressed={value === swatch.hex}
          className="flex h-11 w-11 items-center justify-center"
        >
          <span
            className={`block h-8 w-8 rounded-full ${
              value === swatch.hex ? 'ring-2 ring-accent ring-offset-2 ring-offset-card' : ''
            }`}
            style={{ backgroundColor: swatch.hex }}
          />
        </button>
      ))}
    </div>
  )
}

interface IconPickerProps {
  icons: string[]
  value: string
  onChange: (icon: string) => void
  columns?: 4 | 5 | 6
}

const COLUMN_CLASS = { 4: 'grid-cols-4', 5: 'grid-cols-5', 6: 'grid-cols-6' }

export function IconPicker({ icons, value, onChange, columns = 5 }: IconPickerProps) {
  return (
    <div className={`grid justify-items-center gap-y-2 ${COLUMN_CLASS[columns]}`}>
      {icons.map((icon, i) => (
        <button
          key={`${icon}-${i}`}
          type="button"
          onClick={() => onChange(icon)}
          aria-label={`Icon ${icon}`}
          aria-pressed={value === icon}
          className={`flex h-11 w-11 items-center justify-center rounded-full bg-surface text-2xl leading-none ${
            value === icon ? 'ring-2 ring-inset ring-accent' : ''
          }`}
        >
          {icon}
        </button>
      ))}
    </div>
  )
}
