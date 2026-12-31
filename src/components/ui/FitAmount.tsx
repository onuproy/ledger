interface FitAmountProps {
  value: string
  /** The normal text size in px. A long amount gets smaller, so it never breaks in the middle. */
  size: number
  className?: string
}

export function FitAmount({ value, size, className = '' }: FitAmountProps) {
  return (
    <span className={`block [container-type:inline-size] ${className}`}>
      <span
        className="block whitespace-nowrap leading-tight"
        style={{
          fontSize: `clamp(8px, calc(100cqw / ${(value.length * 0.6).toFixed(1)}), ${size}px)`,
        }}
      >
        {value}
      </span>
    </span>
  )
}
