import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { tr } from '../../lib/i18n'
import { ICON_BUTTON } from '../ui/styles'

const BAR = 'sticky top-0 z-20 bg-surface pt-[env(safe-area-inset-top)]'

interface HeaderProps {
  title: string
  backTo: string
  /** Handed back to the page, so it can open as it was left. */
  backState?: unknown
}

/** The title bar of a page that is opened from another one. */
export function Header({ title, backTo, backState }: HeaderProps) {
  const navigate = useNavigate()

  return (
    <header className={BAR}>
      <div className="flex items-center px-1.5 py-2">
        <button
          type="button"
          onClick={() => navigate(backTo, { state: backState })}
          className={ICON_BUTTON}
          aria-label={tr('পেছনে যান', 'Back')}
        >
          <ChevronLeft size={23} />
        </button>
        <h1 className="min-w-0 flex-1 truncate pr-11 text-center text-lg font-semibold">{title}</h1>
      </div>
    </header>
  )
}

interface TabHeaderProps {
  title: string
  /** Buttons on the right. */
  actions?: ReactNode
  /** Stays under the title while the page scrolls. */
  children?: ReactNode
}

/** The title bar of a page in the bottom menu. */
export function TabHeader({ title, actions, children }: TabHeaderProps) {
  return (
    <header className={BAR}>
      <div className="flex min-h-[64px] items-center justify-between gap-2 px-4 pt-1.5">
        <h1 className="min-w-0 truncate text-[21px] font-bold">{title}</h1>
        <div className="flex shrink-0 gap-1.5">{actions}</div>
      </div>
      {children && <div className="px-4 pb-1.5">{children}</div>}
    </header>
  )
}

/** A section title, with an optional link on the right. */
export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[28px] items-center justify-between gap-2">
      <h2 className="text-base font-semibold">{title}</h2>
      {action}
    </div>
  )
}

export const SECTION_LINK =
  '-my-3 inline-flex min-h-[44px] shrink-0 items-center text-[13px] font-medium text-accent'
export const HEADER_BUTTON = `${ICON_BUTTON} rounded-[14px] bg-card`
