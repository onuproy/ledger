interface SegmentedControlProps<T extends string> {
  label: string
  options: { value: T; label: string; activeClassName?: string }[]
  value: T
  onChange: (value: T) => void
  /** The track sits on a card (default) or directly on the page. */
  onPage?: boolean
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  onPage = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex rounded-full p-1 ${onPage ? 'bg-card' : 'bg-surface'}`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`min-h-[44px] flex-1 rounded-full px-1 text-sm font-medium ${
            value === option.value
              ? `${option.activeClassName ?? 'bg-accent'} text-white`
              : 'text-textsecondary'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
