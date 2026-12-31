import { createPortal } from 'react-dom'
import type { LucideIcon } from 'lucide-react'
import { CircleHelp, Trash2 } from 'lucide-react'
import { useModal } from '../../hooks/useModal'
import { tr } from '../../lib/i18n'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  isDestructive?: boolean
  icon?: LucideIcon
  /** The action is running: blocks a second tap and closing. */
  isBusy?: boolean
  /** Something is still being checked. Closing stays possible. */
  isConfirmDisabled?: boolean
  onConfirm: () => void
  /** A second, stronger choice, shown in red under the first. */
  secondAction?: { label: string; onClick: () => void }
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = tr('হ্যাঁ, মুছুন', 'Yes, delete'),
  cancelLabel = tr('না, থাক', 'Cancel'),
  isDestructive = true,
  icon: Icon = isDestructive ? Trash2 : CircleHelp,
  isBusy = false,
  isConfirmDisabled = false,
  onConfirm,
  secondAction,
  onCancel,
}: ConfirmDialogProps) {
  function cancel() {
    if (!isBusy) onCancel()
  }

  const panelRef = useModal(cancel)
  const button = 'min-h-[50px] w-full rounded-2xl px-3 text-[15px] font-semibold disabled:opacity-60'

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#04060f]/70 px-5 light:bg-[#101632]/50 print:hidden"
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
        className="flex max-h-[92vh] w-full max-w-[350px] flex-col gap-2.5 overflow-y-auto rounded-3xl bg-card px-[18px] pb-4 pt-6 text-center text-textprimary outline-none"
      >
        <span
          className={`flex h-[58px] w-[58px] shrink-0 items-center justify-center self-center rounded-full ${
            isDestructive ? 'bg-expense-tint text-expense' : 'bg-tint text-accent'
          }`}
        >
          <Icon size={26} strokeWidth={1.8} />
        </span>
        <h2 className="mt-1 break-words text-lg font-semibold">{title}</h2>
        <p className="mb-2 break-words text-sm text-textsecondary">{message}</p>

        <button
          type="button"
          onClick={onConfirm}
          disabled={isBusy || isConfirmDisabled}
          className={`${button} text-white ${isDestructive && !secondAction ? 'bg-danger' : 'bg-btn'}`}
        >
          {confirmLabel}
        </button>
        {secondAction && (
          <button
            type="button"
            onClick={secondAction.onClick}
            disabled={isBusy}
            className={`${button} bg-expense-tint text-expense`}
          >
            {secondAction.label}
          </button>
        )}
        <button
          type="button"
          onClick={cancel}
          disabled={isBusy}
          className="min-h-[48px] w-full text-[15px] text-textsecondary disabled:opacity-60"
        >
          {cancelLabel}
        </button>
      </div>
    </div>,
    document.body
  )
}
