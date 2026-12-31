import { useState } from 'react'
import { Repeat } from 'lucide-react'
import { formatCurrency } from '../../lib/formatters'
import { displayName, errorText, tr } from '../../lib/i18n'
import { useBudgetStore } from '../../store/budgetStore'
import type { BudgetCategoryItem, BudgetPeriod } from '../../types'
import { AmountField } from '../ui/Field'
import { IconTile } from '../ui/IconTile'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Sheet } from '../ui/Sheet'
import { DELETE_BUTTON, LABEL, PRIMARY_BUTTON } from '../ui/styles'
import { Switch } from '../ui/Switch'

interface SetBudgetSheetProps {
  month: number
  year: number
  /** The categories to choose from. One with a budget is edited, so it is the only one. */
  items: BudgetCategoryItem[]
  initialCategoryId: string
  onClose: () => void
  onSaved: () => void
  onDelete: () => void
}

export function SetBudgetSheet({
  month,
  year,
  items,
  initialCategoryId,
  onClose,
  onSaved,
  onDelete,
}: SetBudgetSheetProps) {
  const [categoryId, setCategoryId] = useState(initialCategoryId)
  const item = items.find((i) => i.category.id === categoryId)
  const budget = item?.budget ?? null

  const initialAmount = budget ? String(budget.amount) : ''
  const initialPeriod = budget?.period ?? 'monthly'
  const initialIsRecurring = budget?.is_recurring ?? false
  const [amountStr, setAmountStr] = useState(initialAmount)
  const [period, setPeriod] = useState<BudgetPeriod>(initialPeriod)
  const [isRecurring, setIsRecurring] = useState(initialIsRecurring)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setBudget = useBudgetStore((s) => s.setBudget)

  async function handleSave() {
    setError(null)
    const amount = parseFloat(amountStr)
    if (!amount || amount <= 0) {
      setError(tr('কত টাকা, সেটা লিখুন', 'Enter an amount'))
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
      setError(errorText(result.error))
      return
    }
    onSaved()
    onClose()
  }

  const repeatLabel = tr('প্রতি মাসে চালু রাখুন', 'Repeat every month')

  return (
    <Sheet
      title={budget ? tr('বাজেট বদলান', 'Edit budget') : tr('বাজেট দিন', 'Set a budget')}
      isFullScreen
      onClose={onClose}
      isDirty={
        amountStr !== initialAmount ||
        period !== initialPeriod ||
        isRecurring !== initialIsRecurring
      }
      isBusy={isSaving}
      error={error}
      footer={
        <>
          <button type="button" onClick={handleSave} disabled={isSaving} className={PRIMARY_BUTTON}>
            {isSaving ? tr('সেভ হচ্ছে…', 'Saving…') : tr('সেভ করুন', 'Save')}
          </button>
          {budget && (
            <button type="button" onClick={onDelete} disabled={isSaving} className={DELETE_BUTTON}>
              {tr('বাজেট মুছুন', 'Delete budget')}
            </button>
          )}
        </>
      }
    >
      <div className="flex shrink-0 flex-col gap-2">
        <span className={LABEL}>{tr('ক্যাটাগরি', 'Category')}</span>
        <div className="flex flex-wrap gap-2">
          {items.map(({ category }) => {
            const isSelected = category.id === categoryId
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                aria-pressed={isSelected}
                className={`flex min-h-[46px] max-w-full items-center gap-2 rounded-[15px] border py-1.5 pl-2 pr-3.5 text-sm ${
                  isSelected ? 'border-accent bg-tint font-semibold text-accent' : 'border-edge'
                }`}
              >
                <IconTile icon={category.icon} color={category.color} size={30} />
                <span className="min-w-0 truncate">{displayName(category.name)}</span>
              </button>
            )
          })}
        </div>
      </div>

      <AmountField
        label={tr('কত টাকার মধ্যে রাখবেন', 'Spend no more than')}
        value={amountStr}
        onChange={setAmountStr}
      />
      {item && (
        <p className="-mt-2 shrink-0 text-[13px] text-textsecondary">
          {tr(
            `${displayName(item.category.name)}: এ পর্যন্ত খরচ ${formatCurrency(item.spent)}`,
            `${displayName(item.category.name)}: ${formatCurrency(item.spent)} spent so far`
          )}
        </p>
      )}

      <div className="flex shrink-0 flex-col gap-1.5">
        <span className={LABEL}>{tr('কোন মেয়াদে', 'For each')}</span>
        <SegmentedControl
          label={tr('কোন মেয়াদে', 'For each')}
          options={[
            { value: 'weekly', label: tr('সাপ্তাহিক', 'Week') },
            { value: 'monthly', label: tr('মাসিক', 'Month') },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </div>

      <div className="flex min-h-[62px] shrink-0 items-center gap-3 rounded-[17px] border border-edge px-3.5 py-2">
        <Repeat size={20} strokeWidth={1.8} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">{repeatLabel}</span>
          <span className="block text-[12.5px] text-textsecondary">
            {tr('পরের মাসগুলোতেও বসবে', 'Also set for the coming months')}
          </span>
        </span>
        <Switch label={repeatLabel} checked={isRecurring} onChange={setIsRecurring} />
      </div>
    </Sheet>
  )
}
