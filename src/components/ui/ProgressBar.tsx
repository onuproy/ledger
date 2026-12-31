interface ProgressBarProps {
  /** 0-100; anything outside is clamped. */
  percentage: number
  className?: string
  height?: number
}

export function ProgressBar({ percentage, className = 'bg-bar', height = 6 }: ProgressBarProps) {
  const width = percentage > 0 ? Math.min(100, Math.max(2, percentage)) : 0
  return (
    <span className="block w-full overflow-hidden rounded-full bg-track" style={{ height }}>
      <span
        className={`block h-full rounded-full transition-[width] duration-500 ${className}`}
        style={{ width: `${width}%` }}
      />
    </span>
  )
}
