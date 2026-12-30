/**
 * Tracks the open sheets and dialogs so that the page behind doesn't scroll,
 * and Escape or the phone's Back button closes the top one instead of leaving
 * the page. One extra history entry is kept while anything is open.
 */
interface OpenModal {
  close: () => void
}

const stack: OpenModal[] = []
let hasGuardEntry = false
let isRemovingGuard = false
let isSyncQueued = false
let isListening = false

function isOnGuardEntry(): boolean {
  return Boolean(window.history.state?.modalGuard)
}

function sync(): void {
  isSyncQueued = false
  if (isRemovingGuard) return

  if (stack.length > 0 && !hasGuardEntry) {
    window.history.pushState({ ...window.history.state, modalGuard: true }, '')
    hasGuardEntry = true
  } else if (stack.length === 0 && hasGuardEntry) {
    hasGuardEntry = false
    // If the app moved to another page meanwhile, going back would undo that.
    if (isOnGuardEntry()) {
      isRemovingGuard = true
      window.history.back()
    }
  }
}

// Waits a tick, so replacing one sheet with another doesn't touch the history.
function queueSync(): void {
  if (isSyncQueued) return
  isSyncQueued = true
  setTimeout(sync, 0)
}

function handlePopState(): void {
  if (isRemovingGuard) {
    isRemovingGuard = false
    hasGuardEntry = isOnGuardEntry()
    queueSync()
    return
  }
  if (!hasGuardEntry) return
  hasGuardEntry = isOnGuardEntry()
  if (hasGuardEntry) return
  stack[stack.length - 1]?.close()
  queueSync()
}

function handleKeyDown(e: KeyboardEvent): void {
  if (e.key === 'Escape') stack[stack.length - 1]?.close()
}

export function openModal(close: () => void): () => void {
  if (!isListening) {
    isListening = true
    window.addEventListener('popstate', handlePopState)
    window.addEventListener('keydown', handleKeyDown)
  }

  const modal: OpenModal = { close }
  stack.push(modal)
  document.body.style.overflow = 'hidden'
  queueSync()

  return () => {
    stack.splice(stack.indexOf(modal), 1)
    if (stack.length === 0) document.body.style.overflow = ''
    queueSync()
  }
}
