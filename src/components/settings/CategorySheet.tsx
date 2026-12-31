import { useState } from 'react'
import { SWATCH_COLORS } from '../../constants/colors'
import { CATEGORY_ICON_OPTIONS } from '../../constants/icons'
import { errorText, tr } from '../../lib/i18n'
import { useCategoryStore } from '../../store/categoryStore'
import type { Category, CategoryInput, TransactionType } from '../../types'
import { Field } from '../ui/Field'
import { IconTile } from '../ui/IconTile'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Sheet } from '../ui/Sheet'
import { DELETE_BUTTON, PRIMARY_BUTTON } from '../ui/styles'

interface CategorySheetProps {
  category: Category | null
  defaultType: TransactionType
  onClose: () => void
  onSaved: (saved: CategoryInput) => void
  onDelete?: () => void
}

export function CategorySheet({
  category,
  defaultType,
  onClose,
  onSaved,
  onDelete,
}: CategorySheetProps) {
  const initial: CategoryInput = {
    name: category?.name ?? '',
    type: category?.type ?? defaultType,
    icon: category?.icon ?? CATEGORY_ICON_OPTIONS[0],
    color: category?.color ?? SWATCH_COLORS[0],
  }
  const [name, setName] = useState(initial.name)
  const [type, setType] = useState(initial.type)
  const [icon, setIcon] = useState(initial.icon)
  const [color, setColor] = useState(initial.color)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addCategory = useCategoryStore((s) => s.addCategory)
  const updateCategory = useCategoryStore((s) => s.updateCategory)

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError(tr('ক্যাটাগরির নাম লিখুন', 'Enter a category name'))
      return
    }

    setIsSaving(true)
    const input = { name: name.trim(), type, icon, color }
    const result = category ? await updateCategory(category.id, input) : await addCategory(input)
    setIsSaving(false)

    if (result.error) {
      setError(errorText(result.error))
      return
    }
    onSaved(input)
    onClose()
  }

  return (
    <Sheet
      title={category ? tr('ক্যাটাগরি বদলান', 'Edit category') : tr('নতুন ক্যাটাগরি', 'New category')}
      isFullScreen
      onClose={onClose}
      isDirty={
        name !== initial.name ||
        icon !== initial.icon ||
        color !== initial.color ||
        type !== initial.type
      }
      isBusy={isSaving}
      error={error}
      footer={
        <>
          <button type="button" onClick={handleSave} disabled={isSaving} className={PRIMARY_BUTTON}>
            {isSaving ? tr('সেভ হচ্ছে…', 'Saving…') : tr('সেভ করুন', 'Save')}
          </button>
          {onDelete && (
            <button type="button" onClick={onDelete} disabled={isSaving} className={DELETE_BUTTON}>
              {tr('ক্যাটাগরি মুছুন', 'Delete category')}
            </button>
          )}
        </>
      }
    >
      <div className="flex shrink-0 justify-center">
        <IconTile icon={icon} color={color} size={68} />
      </div>
      <SegmentedControl
        label={tr('ধরন', 'Type')}
        options={[
          {
            value: 'expense',
            label: tr('খরচ', 'Expense'),
            activeClassName: 'bg-expense-tint text-expense',
          },
          {
            value: 'income',
            label: tr('আয়', 'Income'),
            activeClassName: 'bg-income-tint text-income',
          },
        ]}
        value={type}
        onChange={setType}
      />
      <Field
        label={tr('নাম', 'Name')}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={tr('যেমন: মরিচ চাষ', 'e.g. Groceries')}
      />
      <IconPicker icons={CATEGORY_ICON_OPTIONS} value={icon} onChange={setIcon} />
      <ColorPicker colors={SWATCH_COLORS} value={color} onChange={setColor} />
    </Sheet>
  )
}
