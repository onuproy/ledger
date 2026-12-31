import { useEffect, useState } from 'react'
import { formatCurrency } from '../../lib/formatters'
import { displayName, errorText, tr } from '../../lib/i18n'
import { useAccountStore } from '../../store/accountStore'
import { useGoalStore } from '../../store/goalStore'
import type { Goal } from '../../types'
import { AmountField, Field } from '../ui/Field'
import { ProgressBar } from '../ui/ProgressBar'
import { Sheet } from '../ui/Sheet'
import { PRIMARY_BUTTON } from '../ui/styles'

interface AddFundsModalProps {
  goal: Goal
  onClose: () => void
  onAdded: (completed: boolean) => void
}

const QUICK_AMOUNTS = [500, 1000, 2000, 5000]

export function AddFundsModal({ goal, onClose, onAdded }: AddFundsModalProps) {
  const [amountStr, setAmountStr] = useState('')
  const [note, setNote] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addFunds = useGoalStore((s) => s.addFunds)

  // The default account comes first in the list.
  const account = useAccountStore((s) => s.accounts[0])
  const fetchAccounts = useAccountStore((s) => s.fetchAccounts)
  const [isLoadingAccount, setIsLoadingAccount] = useState(true)
  const accountLoadError = useAccountStore((s) => s.loadError)

  useEffect(() => {
    fetchAccounts().finally(() => setIsLoadingAccount(false))
  }, [fetchAccounts])

  async function handleSave() {
    setError(null)
    const amount = parseFloat(amountStr)
    if (!amount || amount <= 0) {
      setError(tr('কত টাকা, সেটা লিখুন', 'Enter an amount'))
      return
    }

    if (isLoadingAccount || accountLoadError) {
      setError(
        tr(
          'আপনার অ্যাকাউন্ট আনা যায়নি। এটা বন্ধ করে আবার চেষ্টা করুন।',
          "Couldn't load your account. Close this and try again."
        )
      )
      return
    }

    setIsSaving(true)
    const result = await addFunds(goal.id, amount, note.trim(), account?.id ?? null)
    setIsSaving(false)

    if (result.error) {
      setError(errorText(result.error))
      return
    }
    onAdded(result.completed)
  }

  const saved = formatCurrency(goal.current_amount)
  const left = formatCurrency(Math.max(0, goal.target_amount - goal.current_amount))

  return (
    <Sheet
      title={tr(`${goal.name}: টাকা জমান`, `Save for ${goal.name}`)}
      onClose={onClose}
      isDirty={amountStr !== '' || note !== ''}
      isBusy={isSaving}
      error={error}
      footer={
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || isLoadingAccount}
          className={PRIMARY_BUTTON}
        >
          {isSaving ? tr('জমা হচ্ছে…', 'Adding…') : tr('জমা করুন', 'Add money')}
        </button>
      }
    >
      <div className="flex shrink-0 flex-col gap-[7px]">
        <ProgressBar percentage={(goal.current_amount / goal.target_amount) * 100} height={8} />
        <p className="text-[13px] text-textsecondary">
          {tr(`জমেছে ${saved}, আর লাগবে ${left}`, `${saved} saved, ${left} to go`)}
        </p>
      </div>

      <AmountField
        label={tr('কত জমাবেন', 'How much to add')}
        value={amountStr}
        onChange={setAmountStr}
        autoFocus
      />
      <div className="flex shrink-0 gap-2">
        {QUICK_AMOUNTS.map((amount) => {
          const isSelected = parseFloat(amountStr) === amount
          return (
            <button
              key={amount}
              type="button"
              onClick={() => setAmountStr(String(amount))}
              aria-pressed={isSelected}
              className={`h-11 min-w-0 flex-1 rounded-[14px] text-sm ${
                isSelected ? 'bg-tint font-semibold text-accent' : 'bg-segment text-textsecondary'
              }`}
            >
              {formatCurrency(amount)}
            </button>
          )
        })}
      </div>

      <Field
        label={tr('নোট (না দিলেও হবে)', 'Note (optional)')}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={tr('যেমন: বেতন থেকে', 'e.g. From my salary')}
      />

      <p className="shrink-0 text-[13px] text-textsecondary">
        {isLoadingAccount
          ? tr('অ্যাকাউন্ট দেখা হচ্ছে…', 'Checking your account…')
          : account
            ? tr(
                `${displayName(account.name)} অ্যাকাউন্ট থেকে কাটা হবে, আর সঞ্চয় খাতে খরচ হিসেবে লেখা থাকবে।`,
                `Taken from ${account.name} and recorded as a Savings expense.`
              )
            : tr(
                'আপনার কোনো অ্যাকাউন্ট নেই, তাই শুধু লক্ষ্যের হিসাব বদলাবে।',
                'You have no account, so only the goal will change.'
              )}
      </p>
    </Sheet>
  )
}
