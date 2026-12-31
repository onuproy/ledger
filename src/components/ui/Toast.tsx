import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { CircleAlert, CircleCheck } from 'lucide-react'

export type ToastType = 'success' | 'error'

interface ToastProps {
  message: string
  type: ToastType
  onDismiss: () => void
}

export function Toast({ message, type, onDismiss }: ToastProps) {
  const onDismissRef = useRef(onDismiss)
  const Icon = type === 'success' ? CircleCheck : CircleAlert

  useEffect(() => {
    onDismissRef.current = onDismiss
  })

  useEffect(() => {
    const timer = setTimeout(() => onDismissRef.current(), type === 'error' ? 5000 : 3000)
    return () => clearTimeout(timer)
  }, [message, type])

  return createPortal(
    <div
      role={type === 'error' ? 'alert' : 'status'}
      onClick={(e) => {
        e.stopPropagation()
        onDismiss()
      }}
      // Centred with margins: the entry animation sets transform, so a translate would be lost.
      className={`fixed inset-x-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-[70] mx-auto flex max-w-[398px] animate-toast-in items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-lg print:hidden ${
        type === 'success' ? 'bg-hero' : 'bg-danger'
      }`}
    >
      <Icon size={19} className="shrink-0" />
      <span className="min-w-0 break-words">{message}</span>
    </div>,
    document.body
  )
}
