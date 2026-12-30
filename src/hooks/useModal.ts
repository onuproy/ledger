import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { openModal } from '../lib/modalStack'

/** Shared behaviour of every sheet and dialog. Put the returned ref on the panel. */
export function useModal<T extends HTMLElement = HTMLDivElement>(onClose: () => void): RefObject<T> {
  const panelRef = useRef<T>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    if (panel && !panel.contains(previousFocus)) panel.focus({ preventScroll: true })

    const release = openModal(() => onCloseRef.current())
    return () => {
      release()
      previousFocus?.focus?.({ preventScroll: true })
    }
  }, [])

  return panelRef
}
