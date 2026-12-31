import { useEffect, useLayoutEffect } from 'react'
import { Navigate, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { EntryHost } from '../transactions/EntryHost'
import { useAuthStore } from '../../store/authStore'
import { useEntryStore } from '../../store/entryStore'

// Coming back to the app fires more than one event at once.
const REFRESH_GAP_MS = 2000

export function AppLayout() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const isSignedIn = useAuthStore((s) => s.user !== null)

  // Open each page at its top, but keep the position when going back.
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  // Coming back to the app shows today's date and what was added on another device.
  useEffect(() => {
    let last = 0
    function refresh() {
      if (document.visibilityState !== 'visible' || Date.now() - last < REFRESH_GAP_MS) return
      last = Date.now()
      useEntryStore.getState().markChanged()
    }

    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  if (!isAuthLoading && !isSignedIn) return <Navigate to="/login" replace />

  return (
    <div className="relative mx-auto min-h-screen max-w-[430px] bg-surface text-textprimary print:max-w-none print:bg-white">
      <main className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] print:pb-0">
        <Outlet />
      </main>
      <BottomNav />
      <EntryHost />
    </div>
  )
}
