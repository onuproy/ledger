interface LoadErrorProps {
  message: string
  onRetry: () => void
}

/** Shown in place of empty data when a load fails. */
export function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-card px-4 py-8 text-center"
    >
      <p className="text-sm text-textsecondary">{message}</p>
      <button onClick={onRetry} className="min-h-[44px] px-4 text-sm font-medium text-accent">
        Try again
      </button>
    </div>
  )
}
