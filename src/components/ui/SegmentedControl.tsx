interface SegmentedControlProps<T extends string> {
  label: string
  options: { value: T; label: string; activeClassName?: string }[]
  value: T
  onChange: (value: T) => void
  /** The track sits directly on the page instead of on a card or form. */
  onPage?: boolean
  /** The track sits on a card, where the usual colour is too close in the dark theme. */
  onCard?: boolean
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  onPage = false,
  onCard = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex shrink-0 gap-1 rounded-2xl p-1 ${
        onPage ? 'bg-card shadow-panel' : onCard ? 'bg-surface' : 'bg-segment'
      }`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`min-h-[44px] min-w-0 flex-1 rounded-xl px-1 text-[14.5px] ${
            value === option.value
              ? `font-semibold ${option.activeClassName ?? 'bg-tint text-accent'}`
              : 'text-textsecondary'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
