interface PeriodChipsProps<T extends string> {
  options: { value: T; label: string }[]
  value: string
  onSelect: (value: T) => void
}

const COLUMNS = 5

/** One row of choices, or rows of five when there are more, so none is out of sight. */
export function PeriodChips<T extends string>({ options, value, onSelect }: PeriodChipsProps<T>) {
  const isGrid = options.length > COLUMNS

  return (
    <div
      className={
        isGrid ? 'grid grid-cols-5 gap-1.5' : 'flex min-w-0 flex-1 gap-[7px]'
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
            className={`h-11 min-w-[44px] flex-1 whitespace-nowrap rounded-[14px] ${isGrid ? 'text-[13px]' : 'px-1 text-sm'} ${
              isSelected ? 'bg-accent font-semibold text-white' : 'bg-card text-textsecondary'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
