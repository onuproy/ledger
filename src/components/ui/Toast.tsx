import { useEffect, useRef } from 'react'

export type ToastType = 'success' | 'error'

interface ToastProps {
  message: string
  type: ToastType
  onDismiss: () => void
}

export function Toast({ message, type, onDismiss }: ToastProps) {
  const onDismissRef = useRef(onDismiss)

  useEffect(() => {
    onDismissRef.current = onDismiss
  })

  useEffect(() => {
    const timer = setTimeout(() => onDismissRef.current(), type === 'error' ? 5000 : 3000)
    return () => clearTimeout(timer)
  }, [message, type])

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      onClick={(e) => {
        e.stopPropagation()
        onDismiss()
      }}
      // Centred with margins: the entry animation sets transform, so a translate would be lost.
      className={`fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[70] mx-auto max-w-[398px] animate-toast-in break-words rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${
        type === 'success' ? 'bg-green-700' : 'bg-red-600'
      }`}
    >
      {message}
    </div>
  )
}
