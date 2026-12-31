import { useEffect, useRef } from 'react'

interface PeriodChipsProps<T extends string> {
  options: { value: T; label: string }[]
  value: string
  onSelect: (value: T) => void
  /** One row that scrolls sideways, for more options than fit. */
  isScrollable?: boolean
}

export function PeriodChips<T extends string>({
  options,
  value,
  onSelect,
  isScrollable = false,
}: PeriodChipsProps<T>) {
  const rowRef = useRef<HTMLDivElement>(null)

  // Keeps the chosen one in view, also when it was chosen on another page.
  useEffect(() => {
    if (!isScrollable) return
    const row = rowRef.current
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (row && chip) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.clientWidth) / 2
  }, [isScrollable, value])

  return (
    <div
      ref={rowRef}
      className={
        isScrollable
          ? 'relative -mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]'
          : 'flex min-w-0 flex-1 gap-[7px]'
      }
    >
      {options.map((option) => {
        const isSelected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onSelect(option.value)}
            aria-pressed={isSelected}
            className={`h-11 min-w-[44px] whitespace-nowrap rounded-[14px] text-sm ${
              isScrollable ? 'shrink-0 px-[11px]' : 'flex-1 px-1'
            } ${isSelected ? 'bg-accent font-semibold text-white' : 'bg-card text-textsecondary'}`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
