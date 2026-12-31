import { useEffect, useState } from 'react'
import { formatCurrency, formatDay } from '../../lib/formatters'
import { errorText, tr } from '../../lib/i18n'
import { useGoalStore } from '../../store/goalStore'
import type { SaveResult } from '../../store/transactionStore'
import type { Goal, GoalDeposit } from '../../types'
import { AmountField } from '../ui/Field'
import { Sheet } from '../ui/Sheet'
import { LABEL, PRIMARY_BUTTON } from '../ui/styles'

interface CorrectSavingsSheetProps {
  goal: Goal
  onClose: () => void
  onCorrected: (isBalanceWrong: boolean) => void
}

/** Puts a wrong deposit right, or only the total when the mistake is not in a deposit. */
export function CorrectSavingsSheet({ goal, onClose, onCorrected }: CorrectSavingsSheetProps) {
  // null while they are loading
  const [deposits, setDeposits] = useState<GoalDeposit[] | null>(null)
  const [didLoadFail, setDidLoadFail] = useState(false)
  // null when only the total is corrected
  const [selected, setSelected] = useState<GoalDeposit | null>(null)
  const [amountStr, setAmountStr] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchDeposits = useGoalStore((s) => s.fetchDeposits)
  const correctDeposit = useGoalStore((s) => s.correctDeposit)
  const correctTotal = useGoalStore((s) => s.correctTotal)

  const before = selected ? selected.amount : goal.current_amount

  function choose(deposit: GoalDeposit | null) {
    setSelected(deposit)
    setAmountStr(String(deposit ? deposit.amount : goal.current_amount))
    setError(null)
  }

  useEffect(() => {
    let isStale = false
    fetchDeposits(goal).then((rows) => {
      if (isStale) return
      setDidLoadFail(rows === null)
      setDeposits(rows ?? [])
      // The newest deposit is the likeliest mistake.
      const newest = rows?.[0] ?? null
      setSelected(newest)
      setAmountStr(String(newest ? newest.amount : goal.current_amount))
    })
    return () => {
      isStale = true
    }
    // Only when it opens: a refresh of the goal must not undo what was typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal.id, fetchDeposits])

  async function handleSave() {
    setError(null)
    const amount = parseFloat(amountStr)
    if (Number.isNaN(amount)) {
      setError(tr('সঠিক অঙ্কটা লিখুন', 'Enter the right amount'))
      return
    }
    if (amount === before) {
      onClose()
      return
    }
    if (selected && goal.current_amount - selected.amount + amount < 0) {
      setError(
        tr(
          'এই লক্ষ্যে এত টাকা জমা নেই। জমাটা হয়তো অন্য লক্ষ্যের।',
          'This goal has less than that saved. The deposit may belong to another goal.'
        )
      )
      return
    }

    setIsSaving(true)
    const result: SaveResult = selected
      ? await correctDeposit(goal.id, selected, amount)
      : await correctTotal(goal.id, amount)
    setIsSaving(false)

    if (result.error) {
      setError(errorText(result.error))
      return
    }
    onCorrected(result.isBalanceWrong ?? false)
  }

  const isRemoving = selected !== null && parseFloat(amountStr) === 0

  return (
    <Sheet
      title={tr('জমা টাকা ঠিক করুন', 'Correct the savings')}
      onClose={onClose}
      isDirty={deposits !== null && amountStr !== String(before)}
      isBusy={isSaving}
      error={error}
      footer={
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || deposits === null}
          className={PRIMARY_BUTTON}
        >
          {isSaving
            ? tr('ঠিক হচ্ছে…', 'Correcting…')
            : isRemoving
              ? tr('জমাটা মুছে দিন', 'Remove this deposit')
              : tr('ঠিক করুন', 'Correct it')}
        </button>
      }
    >
      {deposits === null ? (
        <div className="h-32 shrink-0 animate-pulse rounded-[16px] bg-surface" />
      ) : (
        <>
          <div className="flex shrink-0 flex-col gap-1.5">
            <span className={LABEL}>{tr('কোথায় ভুল হয়েছে?', 'What is wrong?')}</span>
            {didLoadFail && (
              <p className="text-[13px] text-warn">
                {tr(
                  'আগের জমাগুলো আনা যায়নি, তাই এখন শুধু মোট অঙ্ক ঠিক করা যাবে।',
                  "Couldn't load the deposits, so only the total can be corrected now."
                )}
              </p>
            )}
            {deposits.map((deposit) => (
              <Choice
                key={deposit.id}
                title={deposit.note || tr('টাকা জমা', 'Deposit')}
                detail={formatDay(deposit.date)}
                amount={deposit.amount}
                isSelected={selected?.id === deposit.id}
                onSelect={() => choose(deposit)}
              />
            ))}
            <Choice
              title={tr('শুধু মোট জমার অঙ্ক', 'Only the total saved')}
              detail={tr('অ্যাকাউন্টের টাকা বদলাবে না', "Your account won't change")}
              amount={goal.current_amount}
              isSelected={selected === null}
              onSelect={() => choose(null)}
            />
          </div>

          <AmountField
            label={
              selected
                ? tr('আসলে কত জমা করার কথা ছিল', 'What it should have been')
                : tr('আসলে মোট কত জমেছে', 'How much is really saved')
            }
            value={amountStr}
            onChange={setAmountStr}
          />

          <p className="shrink-0 text-[13px] text-textsecondary">
            {selected
              ? tr(
                  'লক্ষ্য, অ্যাকাউন্টের টাকা আর সঞ্চয়ের লেনদেন, তিনটাই ঠিক হয়ে যাবে। ০ লিখলে জমাটা মুছে যাবে।',
                  'The goal, your account and the Savings transaction are all corrected. Enter 0 to remove the deposit.'
                )
              : tr(
                  'শুধু লক্ষ্যের হিসাব বদলাবে, কোনো লেনদেন বদলাবে না।',
                  'Only the goal changes. No transaction is touched.'
                )}
          </p>
        </>
      )}
    </Sheet>
  )
}

interface ChoiceProps {
  title: string
  detail: string
  amount: number
  isSelected: boolean
  onSelect: () => void
}

function Choice({ title, detail, amount, isSelected, onSelect }: ChoiceProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`flex min-h-[54px] w-full items-center gap-3 rounded-[14px] border px-3 py-2 text-left ${
        isSelected ? 'border-accent bg-tint' : 'border-transparent bg-surface'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-medium">{title}</span>
        <span className="block truncate text-[12.5px] text-textsecondary">{detail}</span>
      </span>
      <span className="shrink-0 text-[14.5px] font-semibold">{formatCurrency(amount)}</span>
    </button>
  )
}
