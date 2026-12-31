import { useEffect, useRef } from 'react'

interface PeriodChipsProps<T extends string> {
  options: { value: T; label: string }[]
  value: string
  onSelect: (value: T) => void
  /** Another button follows on the same line, so the row stops before it. */
  hasButtonAfter?: boolean
}

const MAX_THAT_FIT = 5

/** One row of choices. With more than fit, the row is moved sideways with a finger. */
export function PeriodChips<T extends string>({
  options,
  value,
  onSelect,
  hasButtonAfter = false,
}: PeriodChipsProps<T>) {
  const isScrollable = options.length > MAX_THAT_FIT
  const rowRef = useRef<HTMLDivElement>(null)
  const isFirstRun = useRef(true)

  // Brings the chosen one to the middle, which also shows the choices next to it.
  useEffect(() => {
    const row = rowRef.current
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!isScrollable || !row || !chip) return
    row.scrollTo({
      left: chip.offsetLeft - (row.clientWidth - chip.clientWidth) / 2,
      behavior: isFirstRun.current ? 'auto' : 'smooth',
    })
    isFirstRun.current = false
  }, [isScrollable, value])

  return (
    <div
      ref={rowRef}
      className={
        isScrollable
          ? `relative -ml-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto overscroll-x-contain pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              hasButtonAfter ? '' : '-mr-4 pr-4'
            }`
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
              isScrollable ? 'shrink-0 px-3' : 'flex-1 px-1'
            } ${isSelected ? 'bg-accent font-semibold text-white' : 'bg-card text-textsecondary'}`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
