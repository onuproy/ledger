import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  message?: string
  children?: ReactNode
  role?: 'alert'
}

export function EmptyState({ icon: Icon, title, message, children, role }: EmptyStateProps) {
  return (
    <div role={role} className="panel flex flex-col items-center gap-1.5 px-[18px] pb-[18px] pt-[26px] text-center">
      <span className="flex h-[62px] w-[62px] items-center justify-center rounded-full bg-tint text-accent">
        <Icon size={28} strokeWidth={1.8} />
      </span>
      <p className="mt-1.5 break-words text-base font-semibold">{title}</p>
      {message && <p className="text-[13.5px] text-textsecondary">{message}</p>}
      {children && <div className="mt-2.5 w-full">{children}</div>}
    </div>
  )
}
