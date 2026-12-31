import { useState } from 'react'
import { CalendarDays, PiggyBank } from 'lucide-react'
import { SWATCH_COLORS } from '../../constants/colors'
import { GOAL_ICON_OPTIONS } from '../../constants/icons'
import { formatCurrency, formatDate } from '../../lib/formatters'
import { toDateOnly } from '../../lib/helpers'
import { errorText, tr } from '../../lib/i18n'
import { useGoalStore } from '../../store/goalStore'
import type { Goal } from '../../types'
import { DateSheet } from '../ui/DateSheet'
import { AmountField, Field, PickButton } from '../ui/Field'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import { Sheet } from '../ui/Sheet'
import { DELETE_BUTTON, PRIMARY_BUTTON } from '../ui/styles'

interface GoalSheetProps {
  goal: Goal | null
  onClose: () => void
  onSaved: () => void
  onDelete: () => void
  onCorrectSavings: () => void
}

export function GoalSheet({ goal, onClose, onSaved, onDelete, onCorrectSavings }: GoalSheetProps) {
  const initial = {
    name: goal?.name ?? '',
    icon: goal?.icon ?? GOAL_ICON_OPTIONS[0],
    color: goal?.color ?? SWATCH_COLORS[0],
    target: goal ? String(goal.target_amount) : '',
    deadline: goal?.deadline.slice(0, 10) ?? '',
  }
  const [name, setName] = useState(initial.name)
  const [icon, setIcon] = useState(initial.icon)
  const [color, setColor] = useState(initial.color)
  const [targetStr, setTargetStr] = useState(initial.target)
  const [deadline, setDeadline] = useState(initial.deadline)
  const [isChoosingDate, setIsChoosingDate] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addGoal = useGoalStore((s) => s.addGoal)
  const updateGoal = useGoalStore((s) => s.updateGoal)

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError(tr('কিসের জন্য জমাবেন, সেটা লিখুন', 'Enter what you are saving for'))
      return
    }
    const target = parseFloat(targetStr)
    if (!target || target <= 0) {
      setError(tr('কত টাকা লাগবে, সেটা লিখুন', 'Enter how much you need'))
      return
    }
    if (!deadline) {
      setError(tr('কবের মধ্যে লাগবে, সেই তারিখ বাছুন', 'Choose the date you need it by'))
      return
    }

    setIsSaving(true)
    const input = { name: name.trim(), icon, color, target_amount: target, deadline }
    const result = goal
      ? await updateGoal(goal.id, { ...input, is_completed: goal.current_amount >= target })
      : await addGoal({ ...input, current_amount: 0 })
    setIsSaving(false)

    if (result.error) {
      setError(errorText(result.error))
      return
    }
    onSaved()
    onClose()
  }

  return (
    <>
      <Sheet
        title={goal ? tr('লক্ষ্য বদলান', 'Edit goal') : tr('নতুন লক্ষ্য', 'New goal')}
        isFullScreen
        onClose={onClose}
        isDirty={
          name !== initial.name ||
          icon !== initial.icon ||
          color !== initial.color ||
          targetStr !== initial.target ||
          deadline !== initial.deadline
        }
        isBusy={isSaving}
        error={error}
        footer={
          <>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className={PRIMARY_BUTTON}
            >
              {isSaving ? tr('সেভ হচ্ছে…', 'Saving…') : tr('সেভ করুন', 'Save')}
            </button>
            {goal && (
              <button
                type="button"
                onClick={onDelete}
                disabled={isSaving}
                className={DELETE_BUTTON}
              >
                {tr('লক্ষ্য মুছুন', 'Delete goal')}
              </button>
            )}
          </>
        }
      >
        <Field
          label={tr('কিসের জন্য জমাবেন', 'What are you saving for?')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={tr('যেমন: নতুন ল্যাপটপ', 'e.g. New laptop')}
        />
        <AmountField
          label={tr('কত টাকা লাগবে', 'How much do you need?')}
          value={targetStr}
          onChange={setTargetStr}
        />
        {goal && (
          <PickButton
            label={tr(
              'এ পর্যন্ত জমেছে (ভুল হলে চাপ দিয়ে ঠিক করুন)',
              'Saved so far (tap to correct a mistake)'
            )}
            value={formatCurrency(goal.current_amount)}
            icon={PiggyBank}
            onClick={onCorrectSavings}
          />
        )}
        <PickButton
          label={tr('কবের মধ্যে', 'By when?')}
          value={deadline ? formatDate(deadline, true) : tr('তারিখ বাছুন', 'Choose a date')}
          icon={CalendarDays}
          onClick={() => setIsChoosingDate(true)}
        />
        <IconPicker icons={GOAL_ICON_OPTIONS} value={icon} onChange={setIcon} />
        <ColorPicker colors={SWATCH_COLORS} value={color} onChange={setColor} />
      </Sheet>

      {isChoosingDate && (
        <DateSheet
          title={tr('কবের মধ্যে', 'By when?')}
          date={deadline}
          min={goal ? undefined : toDateOnly(new Date())}
          onApply={setDeadline}
          onClose={() => setIsChoosingDate(false)}
        />
      )}
    </>
  )
}
