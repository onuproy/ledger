import { useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useModal } from '../../hooks/useModal'
import { tr } from '../../lib/i18n'
import { ConfirmDialog } from './ConfirmDialog'
import { ICON_BUTTON } from './styles'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Fills the screen, for the longer forms. */
  isFullScreen?: boolean
  /** The title is only read out, because the content shows its own. */
  hideTitle?: boolean
  /** Stays visible under the scrolling content, for the main button. */
  footer?: ReactNode
  /** Shown just above the footer. */
  error?: string | null
  /** Something was typed, so closing asks first. */
  isDirty?: boolean
  /** A save is running, so the sheet can't be closed. */
  isBusy?: boolean
}

/** The bottom sheet or full-screen form that everything on top of a page uses. */
export function Sheet({
  title,
  onClose,
  children,
  isFullScreen = false,
  hideTitle = false,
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
  const closeButton = (
    <button
      type="button"
      onClick={requestClose}
      className={`${ICON_BUTTON} rounded-full ${
        isFullScreen ? 'text-textprimary' : 'text-textsecondary'
      }`}
      aria-label={tr('বন্ধ করুন', 'Close')}
    >
      <X size={isFullScreen ? 22 : 20} />
    </button>
  )

  // Drawn at the end of the page, so a sheet opened from another one covers it.
  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-center print:hidden ${
        isFullScreen ? 'bg-ground' : 'items-end bg-[#04060f]/70 light:bg-[#101632]/50'
      }`}
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget && !isFullScreen) requestClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`flex w-full max-w-[430px] animate-slide-up flex-col text-textprimary outline-none ${
          isFullScreen
            ? 'h-full bg-ground'
            : 'max-h-[92vh] rounded-t-[26px] bg-card supports-[height:1dvh]:max-h-[92dvh]'
        }`}
      >
        {isFullScreen ? (
          <div className="flex shrink-0 items-center px-1.5 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
            {closeButton}
            <h2 className="min-w-0 flex-1 truncate pr-11 text-center text-lg font-semibold">{title}</h2>
          </div>
        ) : (
          <div className="shrink-0 px-4 pt-2.5">
            <div className="mx-auto h-1 w-10 rounded-full bg-edge" />
            <div className={`-mr-2.5 flex items-center justify-between gap-2 ${hideTitle ? '-mb-8' : ''}`}>
              <h2 className="min-w-0 truncate text-lg font-semibold">{hideTitle ? '' : title}</h2>
              {closeButton}
            </div>
          </div>
        )}

        <div
          className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-1.5 ${
            hasFooter ? 'pb-4' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]'
          }`}
        >
          {children}
        </div>

        {hasFooter && (
          <div className="shrink-0 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2">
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
          title={tr('যা লিখেছেন বাদ দেবেন?', 'Discard what you entered?')}
          message={tr('এখনো সেভ হয়নি।', "It hasn't been saved yet.")}
          confirmLabel={tr('বাদ দিন', 'Discard')}
          cancelLabel={tr('লেখা চালিয়ে যান', 'Keep editing')}
          onConfirm={onClose}
          onCancel={() => setIsConfirmingDiscard(false)}
        />
      )}
    </div>,
    document.body
  )
}
