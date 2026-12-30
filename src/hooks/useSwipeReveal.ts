import { useRef, useState } from 'react'
import type { TouchEvent } from 'react'

export const REVEAL_WIDTH = 72
const OPEN_THRESHOLD = REVEAL_WIDTH / 2
const START_DISTANCE = 10

/** Swipe left on a row to reveal the button behind it. Vertical drags are left to scrolling. */
export function useSwipeReveal(enabled = true) {
  const [offset, setOffset] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const isSwiping = useRef(false)

  function settle(open: boolean) {
    setOffset(open ? -REVEAL_WIDTH : 0)
    setIsOpen(open)
    start.current = null
    isSwiping.current = false
  }

  function onTouchStart(e: TouchEvent) {
    if (!enabled) return
    start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    isSwiping.current = false
  }

  function onTouchMove(e: TouchEvent) {
    if (!enabled || !start.current) return
    const dx = e.touches[0].clientX - start.current.x
    const dy = e.touches[0].clientY - start.current.y

    if (!isSwiping.current) {
      if (Math.abs(dy) > START_DISTANCE && Math.abs(dy) >= Math.abs(dx)) {
        start.current = null
        return
      }
      if (Math.abs(dx) < START_DISTANCE) return
      isSwiping.current = true
    }

    const base = isOpen ? -REVEAL_WIDTH : 0
    setOffset(Math.min(0, Math.max(-REVEAL_WIDTH, base + dx)))
  }

  function onTouchEnd() {
    if (isSwiping.current) settle(offset < -OPEN_THRESHOLD)
  }

  function onTouchCancel() {
    if (isSwiping.current) settle(isOpen)
  }

  return {
    offset,
    isOpen,
    /** The hidden button is only drawn while it can be seen. */
    isRevealed: offset !== 0 || isOpen,
    close: () => settle(false),
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel },
  }
}
