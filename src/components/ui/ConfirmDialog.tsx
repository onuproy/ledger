import { useModal } from '../../hooks/useModal'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  isDestructive?: boolean
  /** The action is running: blocks a second tap and closing. */
  isBusy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = true,
  isBusy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  function cancel() {
    if (!isBusy) onCancel()
  }

  const panelRef = useModal(cancel)

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-6"
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) cancel()
      }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-sm rounded-2xl bg-card p-6 outline-none"
      >
        <h2 className="text-lg font-semibold text-textprimary">{title}</h2>
        <p className="mt-2 text-sm text-textsecondary">{message}</p>

        <div className="mt-5 flex gap-3">
          <button
            onClick={cancel}
            disabled={isBusy}
            className="min-h-[48px] flex-1 rounded-lg border border-border px-2 font-medium text-textprimary disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={isBusy}
            className={`min-h-[48px] flex-1 rounded-lg px-2 font-medium text-white disabled:opacity-60 ${
              isDestructive ? 'bg-red-600' : 'bg-accent hover:bg-accent-hover'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
