import { useLayoutEffect } from 'react'
import { Navigate, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { EntryHost } from '../transactions/EntryHost'
import { useAuthStore } from '../../store/authStore'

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

  if (!isAuthLoading && !isSignedIn) return <Navigate to="/login" replace />

  return (
    <div className="relative mx-auto min-h-screen max-w-[430px] bg-surface text-textprimary">
      <main className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] print:pb-0">
        <Outlet />
      </main>
      <BottomNav />
      <EntryHost />
    </div>
  )
}
