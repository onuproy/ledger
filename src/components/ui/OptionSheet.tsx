import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Sheet } from './Sheet'

interface OptionSheetProps<T extends string> {
  title: string
  options: { value: T; label: string; detail?: string; icon?: ReactNode }[]
  value: T | null
  onSelect: (value: T) => void
  onClose: () => void
}

/** A list to pick one thing from. Picking closes it. */
export function OptionSheet<T extends string>({
  title,
  options,
  value,
  onSelect,
  onClose,
}: OptionSheetProps<T>) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="flex flex-col gap-1.5">
        {options.map((option) => {
          const isSelected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onSelect(option.value)
                onClose()
              }}
              aria-pressed={isSelected}
              className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left ${
                isSelected ? 'border-accent bg-tint text-accent' : 'border-transparent'
              }`}
            >
              {option.icon}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{option.label}</span>
                {option.detail && (
                  <span className="block truncate text-[12.5px] text-textsecondary">{option.detail}</span>
                )}
              </span>
              {isSelected && <Check size={19} strokeWidth={2.4} className="shrink-0" />}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
