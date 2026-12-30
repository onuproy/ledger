import { useModal } from '../../hooks/useModal'

interface ActionSheetOption {
  label: string
  onClick: () => void
  destructive?: boolean
}

interface ActionSheetProps {
  title: string
  options: ActionSheetOption[]
  onClose: () => void
}

export function ActionSheet({ title, options, onClose }: ActionSheetProps) {
  const panelRef = useModal(onClose)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-[430px] animate-slide-up rounded-t-2xl bg-card p-2 pb-[calc(env(safe-area-inset-bottom)+8px)] outline-none"
      >
        <p className="truncate px-4 py-3 text-center text-sm text-textsecondary">{title}</p>
        {options.map((option) => (
          <button
            key={option.label}
            onClick={() => {
              option.onClick()
              onClose()
            }}
            className={`flex min-h-[52px] w-full items-center justify-center rounded-xl text-base font-medium ${
              option.destructive ? 'text-expense' : 'text-textprimary'
            }`}
          >
            {option.label}
          </button>
        ))}

        <button
          onClick={onClose}
          className="mt-2 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-surface text-base font-medium text-textprimary"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
