import { useState } from 'react'
import { useGoalStore } from '../../store/goalStore'
import { PRIMARY_BUTTON, Sheet } from '../ui/Sheet'
import { GOAL_GRADIENT_COLORS } from '../../constants/colors'
import { GOAL_ICON_OPTIONS } from '../../constants/icons'
import { toDateOnly } from '../../lib/helpers'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import type { Goal } from '../../types'

interface GoalSheetProps {
  goal?: Goal | null
  onClose: () => void
  onSaved: () => void
}

export function GoalSheet({ goal, onClose, onSaved }: GoalSheetProps) {
  const [name, setName] = useState(goal?.name ?? '')
  const [icon, setIcon] = useState(goal?.icon ?? GOAL_ICON_OPTIONS[0])
  const [color, setColor] = useState(goal?.color ?? GOAL_GRADIENT_COLORS[0].hex)
  const [targetStr, setTargetStr] = useState(goal ? String(goal.target_amount) : '')
  const [deadline, setDeadline] = useState(goal?.deadline.slice(0, 10) ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addGoal = useGoalStore((s) => s.addGoal)
  const updateGoal = useGoalStore((s) => s.updateGoal)

  const isDirty =
    name !== (goal?.name ?? '') ||
    icon !== (goal?.icon ?? GOAL_ICON_OPTIONS[0]) ||
    color !== (goal?.color ?? GOAL_GRADIENT_COLORS[0].hex) ||
    targetStr !== (goal ? String(goal.target_amount) : '') ||
    deadline !== (goal?.deadline.slice(0, 10) ?? '')

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError('Enter a goal name')
      return
    }
    const target = parseFloat(targetStr)
    if (!target || target <= 0) {
      setError('Enter a target amount')
      return
    }
    if (!deadline) {
      setError('Pick a deadline')
      return
    }

    setIsSaving(true)
    const input = { name: name.trim(), icon, color, target_amount: target, deadline }
    const result = goal
      ? await updateGoal(goal.id, { ...input, is_completed: goal.current_amount >= target })
      : await addGoal({ ...input, current_amount: 0 })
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
      title={goal ? 'Edit Goal' : 'New Goal'}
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
        aria-label="Goal name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Goal name"
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Icon</h3>
      <div className="mb-4">
        <IconPicker icons={GOAL_ICON_OPTIONS} value={icon} onChange={setIcon} />
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Color</h3>
      <div className="mb-4">
        <ColorPicker colors={GOAL_GRADIENT_COLORS} value={color} onChange={setColor} />
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Target Amount</h3>
      <input
        aria-label="Target amount"
        type="number"
        inputMode="decimal"
        value={targetStr}
        onChange={(e) => setTargetStr(e.target.value)}
        placeholder="0.00"
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Deadline</h3>
      <input
        aria-label="Deadline"
        type="date"
        value={deadline}
        onChange={(e) => setDeadline(e.target.value)}
        min={goal ? undefined : toDateOnly(new Date())}
        className="min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary"
      />
    </Sheet>
  )
}
