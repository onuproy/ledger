import type { CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { findIcon } from '../../lib/icons'

const DEFAULT_COLOR = '#6b7280'

interface IconTileProps {
  /** A saved emoji, or a line icon. */
  icon: string | LucideIcon
  color?: string | null
  size?: number
}

/** An icon on a soft square of its own colour. */
export function IconTile({ icon, color, size = 44 }: IconTileProps) {
  const Icon = typeof icon === 'string' ? findIcon(icon) : icon

  return (
    <span
      aria-hidden="true"
      className="icon-tile flex shrink-0 items-center justify-center leading-none"
      style={
        {
          '--c': color ?? DEFAULT_COLOR,
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          fontSize: Math.round(size * 0.46),
        } as CSSProperties
      }
    >
      {Icon ? <Icon size={Math.round(size * 0.48)} strokeWidth={1.8} /> : (icon as string)}
    </span>
  )
}
