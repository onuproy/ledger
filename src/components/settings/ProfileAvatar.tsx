import { User } from 'lucide-react'

interface ProfileAvatarProps {
  name: string
  avatarColor: string
  avatarEmoji: string | null
  size: number
}

export function ProfileAvatar({ name, avatarColor, avatarEmoji, size }: ProfileAvatarProps) {
  const initial = name.trim() ? Array.from(name.trim())[0].toUpperCase() : null
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) }

  if (!avatarEmoji && !initial) {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full bg-tint text-accent"
        style={style}
      >
        <User size={Math.round(size * 0.48)} strokeWidth={1.8} />
      </span>
    )
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full font-semibold leading-none text-white"
      style={{ ...style, backgroundColor: avatarColor }}
    >
      {avatarEmoji || initial}
    </span>
  )
}
