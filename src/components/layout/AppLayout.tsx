import { useEffect, useLayoutEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { useAuthStore } from '../../store/authStore'
import { useProfileStore } from '../../store/profileStore'
import { formatHeaderDateTime } from '../../lib/formatters'
import { ProfileAvatar } from '../settings/ProfileAvatar'

export function AppLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const isSignedIn = useAuthStore((s) => s.user !== null)
  const name = useProfileStore((s) => s.name)
  const email = useProfileStore((s) => s.email)
  const avatarColor = useProfileStore((s) => s.avatarColor)
  const avatarEmoji = useProfileStore((s) => s.avatarEmoji)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  // Open each page at its top, but keep the position when going back.
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  if (!isAuthLoading && !isSignedIn) return <Navigate to="/login" replace />

  return (
    <div className="relative mx-auto min-h-screen max-w-[430px] bg-surface text-textprimary">
      <header className="sticky top-0 z-20 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center justify-between border-b border-border bg-surface/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur print:hidden">
        <span className="font-semibold text-textprimary">Ledger</span>
        <div className="flex items-center gap-1.5">
          <span className="max-w-[10rem] truncate whitespace-nowrap text-right text-xs text-textsecondary">
            {formatHeaderDateTime(now)}
          </span>
          <button
            onClick={() => navigate('/settings')}
            className="-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            aria-label="Open settings"
          >
            <ProfileAvatar
              name={name.trim() || email || 'U'}
              avatarColor={avatarColor}
              avatarEmoji={avatarEmoji}
              className="h-8 w-8 text-sm"
            />
          </button>
        </div>
      </header>
      <main className="pb-[calc(4rem+env(safe-area-inset-bottom))] print:pb-0">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
