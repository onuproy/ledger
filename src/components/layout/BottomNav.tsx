import { NavLink, useLocation } from 'react-router-dom'
import { House, LayoutGrid, Plus, ReceiptText, Target } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { tr } from '../../lib/i18n'
import { useEntryStore } from '../../store/entryStore'

// Pages that are opened from "More".
const MORE_PATHS = ['/settings', '/goals', '/analytics']

export function BottomNav() {
  const { pathname } = useLocation()
  const openForm = useEntryStore((s) => s.openForm)
  const isUnder = (path: string) => pathname === path || pathname.startsWith(`${path}/`)

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto grid max-w-[430px] grid-cols-5 border-t border-border bg-nav px-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1 print:hidden">
      <Tab to="/dashboard" label={tr('হোম', 'Home')} icon={House} isActive={isUnder('/dashboard')} />
      <Tab
        to="/transactions"
        label={tr('লেনদেন', 'History')}
        icon={ReceiptText}
        isActive={isUnder('/transactions')}
      />
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => openForm()}
          aria-label={tr('নতুন লেনদেন যোগ করুন', 'Add transaction')}
          className="-mt-6 flex h-[66px] w-[66px] items-center justify-center rounded-full border-4 border-surface bg-btn text-white"
        >
          <Plus size={26} strokeWidth={2.2} />
        </button>
      </div>
      <Tab to="/budget" label={tr('বাজেট', 'Budget')} icon={Target} isActive={isUnder('/budget')} />
      <Tab
        to="/settings"
        label={tr('আরও', 'More')}
        icon={LayoutGrid}
        isActive={MORE_PATHS.some(isUnder)}
      />
    </nav>
  )
}

interface TabProps {
  to: string
  label: string
  icon: LucideIcon
  isActive: boolean
}

function Tab({ to, label, icon: Icon, isActive }: TabProps) {
  return (
    <NavLink
      to={to}
      className={`flex h-[60px] min-w-0 flex-col items-center justify-center gap-[3px] text-xs ${
        isActive ? 'font-semibold text-accent' : 'text-textsecondary'
      }`}
    >
      <Icon size={22} strokeWidth={isActive ? 2.1 : 1.7} />
      <span className="max-w-full truncate">{label}</span>
    </NavLink>
  )
}
