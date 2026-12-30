import { useState } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useModal } from '../../hooks/useModal'
import { ConfirmDialog } from './ConfirmDialog'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Stays visible under the scrolling content, for the main button. */
  footer?: ReactNode
  /** Shown just above the footer. */
  error?: string | null
  /** Something was typed, so closing asks first. */
  isDirty?: boolean
  /** A save is running, so the sheet can't be closed. */
  isBusy?: boolean
}

export const PRIMARY_BUTTON =
  'min-h-[48px] w-full rounded-lg bg-accent py-3 font-medium text-white hover:bg-accent-hover disabled:opacity-60'

/** The bottom sheet that every form and detail view uses. */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  error,
  isDirty = false,
  isBusy = false,
}: SheetProps) {
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false)

  function requestClose() {
    if (isBusy) return
    if (isDirty) setIsConfirmingDiscard(true)
    else onClose()
  }

  const panelRef = useModal(requestClose)
  const hasFooter = Boolean(footer || error)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) requestClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="flex max-h-[92vh] w-full max-w-[430px] animate-slide-up flex-col rounded-t-2xl bg-card outline-none supports-[height:1dvh]:max-h-[92dvh]"
      >
        <div className="shrink-0 px-5 pt-3">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-border" />
          <div className="-mr-2 flex min-h-[48px] items-center justify-between gap-2">
            <h2 className="min-w-0 truncate text-lg font-semibold text-textprimary">{title}</h2>
            <button
              type="button"
              onClick={requestClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-textsecondary hover:bg-surface"
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 ${
            hasFooter ? 'pb-4' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]'
          }`}
        >
          {children}
        </div>

        {hasFooter && (
          <div className="shrink-0 border-t border-border px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
            {error && (
              <p role="alert" className="mb-2 text-sm font-medium text-expense">
                {error}
              </p>
            )}
            {footer}
          </div>
        )}
      </div>

      {isConfirmingDiscard && (
        <ConfirmDialog
          title="Discard what you entered?"
          message="It hasn't been saved yet."
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onConfirm={onClose}
          onCancel={() => setIsConfirmingDiscard(false)}
        />
      )}
    </div>
  )
}
