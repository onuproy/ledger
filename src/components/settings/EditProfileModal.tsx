import { useState } from 'react'
import { User } from 'lucide-react'
import { SWATCH_COLORS } from '../../constants/colors'
import { AVATAR_EMOJI_OPTIONS } from '../../constants/icons'
import { errorText, tr } from '../../lib/i18n'
import { useProfileStore } from '../../store/profileStore'
import { Field } from '../ui/Field'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Sheet } from '../ui/Sheet'
import { LABEL, PRIMARY_BUTTON } from '../ui/styles'
import { ProfileAvatar } from './ProfileAvatar'

interface EditProfileModalProps {
  onClose: () => void
  onSaved: () => void
}

type AvatarStyle = 'initial' | 'emoji'

export function EditProfileModal({ onClose, onSaved }: EditProfileModalProps) {
  const {
    name: currentName,
    avatarColor: currentColor,
    avatarEmoji: currentEmoji,
    saveProfile,
  } = useProfileStore()

  const [name, setName] = useState(currentName)
  const [avatarColor, setAvatarColor] = useState(currentColor)
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>(currentEmoji ? 'emoji' : 'initial')
  const [emoji, setEmoji] = useState(currentEmoji ?? AVATAR_EMOJI_OPTIONS[0])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const avatarEmoji = avatarStyle === 'emoji' ? emoji : null

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError(tr('আপনার নাম লিখুন', 'Enter your name'))
      return
    }

    setIsSaving(true)
    const result = await saveProfile({
      name: name.trim(),
      avatar_color: avatarColor,
      avatar_emoji: avatarEmoji,
    })
    setIsSaving(false)

    if (result.error) {
      setError(errorText(result.error))
      return
    }
    onSaved()
    onClose()
  }

  const styleLabel = tr('ছবির ধরন', 'Picture')

  return (
    <Sheet
      title={tr('প্রোফাইল', 'Profile')}
      isFullScreen
      onClose={onClose}
      isDirty={
        name !== currentName || avatarColor !== currentColor || avatarEmoji !== currentEmoji
      }
      isBusy={isSaving}
      error={error}
      footer={
        <button type="button" onClick={handleSave} disabled={isSaving} className={PRIMARY_BUTTON}>
          {isSaving ? tr('সেভ হচ্ছে…', 'Saving…') : tr('সেভ করুন', 'Save')}
        </button>
      }
    >
      <div className="flex shrink-0 justify-center">
        <ProfileAvatar name={name} avatarColor={avatarColor} avatarEmoji={avatarEmoji} size={84} />
      </div>
      <Field
        label={tr('নাম', 'Name')}
        icon={User}
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={tr('আপনার নাম', 'Your name')}
      />
      <div className="flex shrink-0 flex-col gap-1.5">
        <span className={LABEL}>{styleLabel}</span>
        <SegmentedControl
          label={styleLabel}
          options={[
            { value: 'initial', label: tr('নামের অক্ষর', 'Initial') },
            { value: 'emoji', label: tr('ইমোজি', 'Emoji') },
          ]}
          value={avatarStyle}
          onChange={setAvatarStyle}
        />
      </div>
      {avatarStyle === 'emoji' && (
        <IconPicker
          label={tr('ইমোজি', 'Emoji')}
          icons={AVATAR_EMOJI_OPTIONS}
          value={emoji}
          onChange={setEmoji}
          asEmoji
        />
      )}
      <ColorPicker
        label={tr('ছবির রং', 'Picture color')}
        colors={SWATCH_COLORS}
        value={avatarColor}
        onChange={setAvatarColor}
      />
    </Sheet>
  )
}
