import { useState } from 'react'
import { useCategoryStore } from '../../store/categoryStore'
import { PRIMARY_BUTTON, Sheet } from '../ui/Sheet'
import { SWATCH_COLORS } from '../../constants/colors'
import { CATEGORY_ICON_OPTIONS } from '../../constants/icons'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import { SegmentedControl } from '../ui/SegmentedControl'
import type { Category, TransactionType } from '../../types'

interface CategorySheetProps {
  category?: Category | null
  defaultType?: TransactionType
  onClose: () => void
  onSaved: () => void
}

export function CategorySheet({
  category,
  defaultType,
  onClose,
  onSaved,
}: CategorySheetProps) {
  const isEdit = Boolean(category)
  const [name, setName] = useState(category?.name ?? '')
  const [type, setType] = useState<TransactionType>(category?.type ?? defaultType ?? 'expense')
  const [icon, setIcon] = useState(category?.icon ?? CATEGORY_ICON_OPTIONS[0])
  const [color, setColor] = useState(category?.color ?? SWATCH_COLORS[0].hex)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isDirty =
    name !== (category?.name ?? '') ||
    icon !== (category?.icon ?? CATEGORY_ICON_OPTIONS[0]) ||
    color !== (category?.color ?? SWATCH_COLORS[0].hex) ||
    type !== (category?.type ?? defaultType ?? 'expense')

  const addCategory = useCategoryStore((s) => s.addCategory)
  const updateCategory = useCategoryStore((s) => s.updateCategory)

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError('Enter a category name')
      return
    }

    setIsSaving(true)
    const input = { name: name.trim(), type, icon, color }
    const result = isEdit
      ? await updateCategory(category!.id, input)
      : await addCategory(input)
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
      title={isEdit ? 'Edit Category' : 'Add Category'}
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
      <input
        aria-label="Category name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Category name"
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <div className="mb-4">
        <SegmentedControl
          label="Type"
          options={[
            { value: 'expense', label: 'Expense', activeClassName: 'bg-red-600' },
            { value: 'income', label: 'Income', activeClassName: 'bg-green-700' },
          ]}
          value={type}
          onChange={setType}
        />
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Icon</h3>
      <div className="mb-4 max-h-60 overflow-y-auto">
        <IconPicker icons={CATEGORY_ICON_OPTIONS} value={icon} onChange={setIcon} />
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Color</h3>
      <ColorPicker colors={SWATCH_COLORS} value={color} onChange={setColor} />
    </Sheet>
  )
}
