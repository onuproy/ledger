import type { ReactNode } from 'react'
import { ChevronRight, Plus } from 'lucide-react'

interface ListRowProps {
  icon: ReactNode
  title: ReactNode
  detail?: string
  /** Replaces the arrow at the end. */
  end?: ReactNode
  onClick?: () => void
}

/** A row of a list card. The whole row is the button when it has an onClick. */
export function ListRow({ icon, title, detail, end, onClick }: ListRowProps) {
  const className = 'flex min-h-[58px] w-full items-center gap-3 px-3.5 py-2 text-left'
  const content = (
    <>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[15px] font-medium leading-snug">{title}</span>
        {detail && <span className="block truncate text-[12.5px] text-textsecondary">{detail}</span>}
      </span>
      {end ?? <ChevronRight size={18} className="shrink-0 text-textsecondary" />}
    </>
  )

  return onClick ? (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  )
}

/** A card of rows, with a line between them that starts after the icon. */
export function ListCard({ children }: { children: ReactNode }) {
  return (
    <div className="panel overflow-hidden py-1 [&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:left-[70px] [&>*+*]:before:right-3.5 [&>*+*]:before:top-0 [&>*+*]:before:z-[1] [&>*+*]:before:h-px [&>*+*]:before:bg-border [&>*+*]:before:content-['']">
      {children}
    </div>
  )
}

export function AddRowButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-accent text-[15px] font-semibold text-accent"
    >
      <Plus size={18} />
      {label}
    </button>
  )
}
