import { useState } from 'react'
import { useProfileStore } from '../../store/profileStore'
import { PRIMARY_BUTTON, Sheet } from '../ui/Sheet'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import { SegmentedControl } from '../ui/SegmentedControl'
import { ProfileAvatar } from './ProfileAvatar'
import { SWATCH_COLORS } from '../../constants/colors'
import { AVATAR_EMOJI_OPTIONS } from '../../constants/icons'

interface EditProfileModalProps {
  onClose: () => void
  onSaved: () => void
}

type AvatarStyle = 'initial' | 'emoji'

export function EditProfileModal({ onClose, onSaved }: EditProfileModalProps) {
  const currentName = useProfileStore((s) => s.name)
  const currentColor = useProfileStore((s) => s.avatarColor)
  const currentEmoji = useProfileStore((s) => s.avatarEmoji)
  const saveProfile = useProfileStore((s) => s.saveProfile)

  const [name, setName] = useState(currentName)
  const [avatarColor, setAvatarColor] = useState(currentColor)
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>(currentEmoji ? 'emoji' : 'initial')
  const [emoji, setEmoji] = useState(currentEmoji ?? AVATAR_EMOJI_OPTIONS[0])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const previewEmoji = avatarStyle === 'emoji' ? emoji : null
  const isDirty =
    name !== currentName || avatarColor !== currentColor || previewEmoji !== currentEmoji

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError('Enter your name')
      return
    }

    setIsSaving(true)
    const result = await saveProfile({
      name: name.trim(),
      avatar_color: avatarColor,
      avatar_emoji: avatarStyle === 'emoji' ? emoji : null,
    })
    setIsSaving(false)

    if (result.error) {
      setError(result.error)
      return
    }

    onSaved()
    onClose()
  }

  return (
    <Sheet
      title={'Edit Profile'}
      onClose={onClose}
      isDirty={isDirty}
      isBusy={isSaving}
      error={error}
      footer={
        <button onClick={handleSave} disabled={isSaving} className={PRIMARY_BUTTON}>
          {isSaving ? 'Saving…' : 'Save'}
        </button>
      }
    >
      <div className="mb-4 flex justify-center">
        <ProfileAvatar
          name={name}
          avatarColor={avatarColor}
          avatarEmoji={previewEmoji}
          className="h-16 w-16 text-2xl"
        />
      </div>

      <input
        aria-label="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Avatar Color</h3>
      <div className="mb-4">
        <ColorPicker colors={SWATCH_COLORS} value={avatarColor} onChange={setAvatarColor} />
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Avatar Style</h3>
      <SegmentedControl
        label="Avatar style"
        options={[
          { value: 'initial', label: 'Initial' },
          { value: 'emoji', label: 'Emoji' },
        ]}
        value={avatarStyle}
        onChange={setAvatarStyle}
      />

      {avatarStyle === 'emoji' && (
        <div className="mt-4">
          <IconPicker icons={AVATAR_EMOJI_OPTIONS} value={emoji} onChange={setEmoji} columns={4} />
        </div>
      )}
    </Sheet>
  )
}
