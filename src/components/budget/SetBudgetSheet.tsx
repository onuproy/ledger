import { useState } from 'react'
import { useBudgetStore } from '../../store/budgetStore'
import { PRIMARY_BUTTON, Sheet } from '../ui/Sheet'
import { formatMonthYear } from '../../lib/formatters'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Switch } from '../ui/Switch'
import type { BudgetPeriod, Category } from '../../types'

interface SetBudgetSheetProps {
  month: number
  year: number
  categories: Category[]
  initialCategoryId?: string
  initialAmount?: number
  initialPeriod?: BudgetPeriod
  initialIsRecurring?: boolean
  onClose: () => void
  onSaved: () => void
}

export function SetBudgetSheet({
  month,
  year,
  categories,
  initialCategoryId,
  initialAmount,
  initialPeriod,
  initialIsRecurring,
  onClose,
  onSaved,
}: SetBudgetSheetProps) {
  const isEdit = initialAmount !== undefined
  const [categoryId, setCategoryId] = useState(initialCategoryId ?? categories[0]?.id ?? '')
  const [amountStr, setAmountStr] = useState(initialAmount !== undefined ? String(initialAmount) : '')
  const [period, setPeriod] = useState<BudgetPeriod>(initialPeriod ?? 'monthly')
  const [isRecurring, setIsRecurring] = useState(initialIsRecurring ?? false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isDirty =
    amountStr !== (initialAmount !== undefined ? String(initialAmount) : '') ||
    period !== (initialPeriod ?? 'monthly') ||
    isRecurring !== (initialIsRecurring ?? false)

  const setBudget = useBudgetStore((s) => s.setBudget)

  async function handleSave() {
    setError(null)
    if (!categoryId) {
      setError('Select a category')
      return
    }
    const amount = parseFloat(amountStr)
    if (!amount || amount <= 0) {
      setError('Enter an amount')
      return
    }

    setIsSaving(true)
    const result = await setBudget(
      { category_id: categoryId, amount, period, is_recurring: isRecurring },
      month,
      year
    )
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
      title={isEdit ? 'Edit Budget' : 'Set Budget'}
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
      <p className="mb-4 text-sm text-textsecondary">
        {formatMonthYear(new Date(year, month - 1, 1))}
      </p>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Category</h3>
      <select
        aria-label="Category"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value)}
        disabled={isEdit}
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary disabled:opacity-60"
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.icon} {c.name}
          </option>
        ))}
      </select>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Amount</h3>
      <input
        aria-label="Amount"
        type="number"
        inputMode="decimal"
        value={amountStr}
        onChange={(e) => setAmountStr(e.target.value)}
        placeholder="0.00"
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Period</h3>
      <div className="mb-5">
        <SegmentedControl
          label="Period"
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'weekly', label: 'Weekly' },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </div>

      <div className="flex min-h-[48px] items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-1.5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-textprimary">🔁 Repeat every month</p>
          <p className="text-xs text-textsecondary">Auto-applies to upcoming months</p>
        </div>
        <Switch label="Repeat every month" checked={isRecurring} onChange={setIsRecurring} />
      </div>
    </Sheet>
  )
}
