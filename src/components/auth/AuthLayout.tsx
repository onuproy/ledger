import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

interface AuthLayoutProps {
  icon: LucideIcon
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

/** The frame of the sign-in, sign-up and password pages. */
export function AuthLayout({ icon: Icon, title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-[430px] flex-col justify-center gap-6 bg-surface px-6 py-8 text-textprimary">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <span className="mb-2 flex h-16 w-16 items-center justify-center rounded-[20px] bg-btn text-white">
          <Icon size={31} strokeWidth={1.8} />
        </span>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="text-[15px] text-textsecondary">{subtitle}</p>}
      </div>
      {children}
      {footer && <div className="text-center text-sm text-textsecondary">{footer}</div>}
    </main>
  )
}

export function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1.5 text-sm font-semibold text-accent"
    >
      {children}
    </Link>
  )
}

export function AuthError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-2xl bg-expense-tint px-3.5 py-3 text-sm text-expense">
      {message}
    </p>
  )
}
