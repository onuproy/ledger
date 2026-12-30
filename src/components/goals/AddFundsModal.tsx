import { useEffect, useState } from 'react'
import { useGoalStore } from '../../store/goalStore'
import { useAccountStore } from '../../store/accountStore'
import { PRIMARY_BUTTON, Sheet } from '../ui/Sheet'
import { formatCurrency } from '../../lib/formatters'
import type { Goal } from '../../types'

interface AddFundsModalProps {
  goal: Goal
  onClose: () => void
  onAdded: (completed: boolean) => void
}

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
      setError('Enter an amount')
      return
    }

    if (isLoadingAccount || accountLoadError) {
      setError("Couldn't load your account. Close this and try again.")
      return
    }

    setIsSaving(true)
    const result = await addFunds(goal.id, amount, note.trim(), account?.id ?? null)
    setIsSaving(false)

    if (result.error) {
      setError(result.error)
      return
    }

    onAdded(result.completed)
  }

  return (
    <Sheet
      title={`Add to ${goal.name}`}
      onClose={onClose}
      isDirty={amountStr !== '' || note !== ''}
      isBusy={isSaving}
      error={error}
      footer={
        <button onClick={handleSave} disabled={isSaving || isLoadingAccount} className={PRIMARY_BUTTON}>
          {isSaving ? 'Adding…' : 'Add Funds'}
        </button>
      }
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="text-3xl">{goal.icon}</span>
        <p className="text-sm text-textsecondary">
          {formatCurrency(goal.current_amount)} saved of {formatCurrency(goal.target_amount)}
        </p>
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">How much to add?</h3>
      <input
        aria-label="Amount to add"
        type="number"
        inputMode="decimal"
        autoFocus
        value={amountStr}
        onChange={(e) => setAmountStr(e.target.value)}
        placeholder="0.00"
        className="min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <p className="mb-4 mt-2 text-sm text-textsecondary">
        {isLoadingAccount
          ? 'Checking your account…'
          : account
          ? `Taken from ${account.name} and recorded as a Savings expense.`
          : 'You have no account, so only the goal will change.'}
      </p>

      <input
        aria-label="Note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        className="min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />
    </Sheet>
  )
}
