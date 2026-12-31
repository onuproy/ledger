import { useCallback, useEffect, useState } from 'react'
import { CircleCheck, Pencil, Target } from 'lucide-react'
import { AddFundsModal } from '../../components/goals/AddFundsModal'
import { CorrectSavingsSheet } from '../../components/goals/CorrectSavingsSheet'
import { GoalSheet } from '../../components/goals/GoalSheet'
import { Header } from '../../components/layout/Header'
import { ConfettiCelebration } from '../../components/ui/ConfettiCelebration'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { FitAmount } from '../../components/ui/FitAmount'
import { IconTile } from '../../components/ui/IconTile'
import { AddRowButton } from '../../components/ui/ListRow'
import { LoadError } from '../../components/ui/LoadError'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ICON_BUTTON } from '../../components/ui/styles'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { formatCurrency, formatDate } from '../../lib/formatters'
import { toDateOnly } from '../../lib/helpers'
import { localDigits, tr } from '../../lib/i18n'
import { useAuthStore } from '../../store/authStore'
import { useEntryStore } from '../../store/entryStore'
import { useGoalStore } from '../../store/goalStore'
import type { Goal } from '../../types'

export function Goals() {
  const [form, setForm] = useState<{ goal: Goal | null } | null>(null)
  const [isCorrecting, setIsCorrecting] = useState(false)
  const [fundsTarget, setFundsTarget] = useState<Goal | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const markChanged = useEntryStore((s) => s.markChanged)

  const { goals, loadError, fetchGoals, deleteGoal } = useGoalStore()

  const load = useCallback(() => {
    setIsLoading(true)
    fetchGoals().finally(() => setIsLoading(false))
  }, [fetchGoals])

  useEffect(() => {
    if (!isAuthLoading) load()
  }, [isAuthLoading, userId, load])

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return
    setIsDeleting(true)
    const result = await deleteGoal(deleteTarget.id)
    setIsDeleting(false)
    setDeleteTarget(null)
    if (result.error) {
      setToast({
        message: tr('মোছা যায়নি। আবার চেষ্টা করুন।', "Couldn't delete it. Try again."),
        type: 'error',
      })
      return
    }
    setForm(null)
    setToast({ message: tr('লক্ষ্য মোছা হয়েছে', 'Goal deleted'), type: 'success' })
  }

  // The newest version, as its savings can be corrected while the form is open.
  const editedGoal = goals.find((g) => g.id === form?.goal?.id) ?? form?.goal ?? null

  const completedCount = goals.filter((g) => g.is_completed).length
  const sorted = [...goals].sort((a, b) => Number(a.is_completed) - Number(b.is_completed))

  return (
    <>
      <Header title={tr('লক্ষ্য', 'Goals')} backTo="/settings" />
      <div className="flex flex-col gap-3.5 px-4 pt-1.5">
        {isAuthLoading || isLoading ? (
          <div className="flex animate-pulse flex-col gap-3.5">
            <div className="h-[98px] rounded-[22px] bg-card" />
            <div className="h-[148px] rounded-[20px] bg-card" />
            <div className="h-[148px] rounded-[20px] bg-card" />
          </div>
        ) : loadError ? (
          <LoadError title={tr('লক্ষ্য আনা যায়নি', "Couldn't load your goals")} onRetry={load} />
        ) : (
          <>
            {goals.length > 0 ? (
              <section className="rounded-[22px] bg-hero px-4 py-3.5 text-white">
                <h2 className="text-[13px] text-[#c3cbf0]">{tr('মোট জমেছে', 'Saved in total')}</h2>
                <FitAmount
                  value={formatCurrency(goals.reduce((sum, g) => sum + g.current_amount, 0))}
                  size={27}
                  className="font-bold"
                />
                <p className="text-[13px] text-[#c3cbf0]">
                  {tr(
                    `${localDigits(goals.length)}টি লক্ষ্য`,
                    `${goals.length} goal${goals.length === 1 ? '' : 's'}`
                  )}
                  {completedCount > 0 &&
                    tr(
                      `, ${localDigits(completedCount)}টি পূরণ হয়েছে`,
                      `, ${completedCount} reached`
                    )}
                </p>
              </section>
            ) : (
              <EmptyState
                icon={Target}
                title={tr('এখনো কোনো লক্ষ্য নেই', 'No goals yet')}
                message={tr(
                  'কিছু কেনার বা করার জন্য টাকা জমাতে চাইলে একটা লক্ষ্য ঠিক করুন।',
                  'Set a goal for something you want to save up for.'
                )}
              />
            )}

            {sorted.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onEdit={() => setForm({ goal })}
                onAddFunds={() => setFundsTarget(goal)}
              />
            ))}

            <AddRowButton
              label={tr('নতুন লক্ষ্য', 'New goal')}
              onClick={() => setForm({ goal: null })}
            />
          </>
        )}
      </div>

      {form && (
        <GoalSheet
          goal={editedGoal}
          onClose={() => setForm(null)}
          onDelete={() => setDeleteTarget(form.goal)}
          onCorrectSavings={() => setIsCorrecting(true)}
          onSaved={() => {
            fetchGoals()
            setToast({
              message: form.goal
                ? tr('লক্ষ্য বদলানো হয়েছে', 'Goal updated')
                : tr('লক্ষ্য যোগ হয়েছে', 'Goal added'),
              type: 'success',
            })
          }}
        />
      )}

      {isCorrecting && editedGoal && (
        <CorrectSavingsSheet
          goal={editedGoal}
          onClose={() => setIsCorrecting(false)}
          onCorrected={(isBalanceWrong) => {
            setIsCorrecting(false)
            fetchGoals()
            markChanged()
            setToast(
              isBalanceWrong
                ? {
                    message: tr(
                      'জমা ঠিক হয়েছে, কিন্তু অ্যাকাউন্টের টাকা বদলানো যায়নি। আরও → অ্যাকাউন্ট থেকে মিলিয়ে নিন।',
                      "Savings corrected, but the account balance wasn't. Fix it under More → Accounts."
                    ),
                    type: 'error',
                  }
                : { message: tr('জমা টাকা ঠিক হয়েছে', 'Savings corrected'), type: 'success' }
            )
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={tr(`${deleteTarget.name}: লক্ষ্য মুছবেন?`, `Delete ${deleteTarget.name}?`)}
          message={tr(
            'এত দিন যা জমিয়েছেন, সেই লেনদেনগুলো সঞ্চয় খাতে থেকে যাবে।',
            'Money you already added stays recorded as Savings expenses.'
          )}
          isBusy={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {fundsTarget && (
        <AddFundsModal
          goal={fundsTarget}
          onClose={() => setFundsTarget(null)}
          onAdded={(completed) => {
            fetchGoals()
            markChanged()
            setFundsTarget(null)
            if (completed) setShowConfetti(true)
            else setToast({ message: tr('টাকা জমা হয়েছে', 'Money added'), type: 'success' })
          }}
        />
      )}

      {showConfetti && <ConfettiCelebration onDone={() => setShowConfetti(false)} />}

      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </>
  )
}

interface GoalCardProps {
  goal: Goal
  onEdit: () => void
  onAddFunds: () => void
}

function GoalCard({ goal, onEdit, onAddFunds }: GoalCardProps) {
  const percent =
    goal.target_amount > 0 ? Math.min(100, (goal.current_amount / goal.target_amount) * 100) : 0
  const deadline = goal.deadline.slice(0, 10)
  const isOverdue = !goal.is_completed && deadline < toDateOnly(new Date())
  const date = formatDate(deadline, true)

  return (
    <section className="panel flex flex-col gap-[11px] p-3.5">
      <div className="flex items-center gap-3">
        <IconTile icon={goal.icon} color={goal.color} size={46} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 break-words text-[15.5px] font-semibold leading-snug">
            {goal.name}
          </h3>
          <p className={`text-[12.5px] ${isOverdue ? 'text-warn' : 'text-textsecondary'}`}>
            {goal.is_completed
              ? date
              : isOverdue
                ? tr(`${date} পার হয়ে গেছে`, `Was due ${date}`)
                : tr(`${date} পর্যন্ত`, `Until ${date}`)}
          </p>
        </div>
        {/* Rounded down, so it never says 100% before the goal is reached. */}
        <span className="shrink-0 text-[17px] font-bold">{localDigits(Math.floor(percent))}%</span>
        <button
          type="button"
          onClick={onEdit}
          aria-label={tr(`${goal.name}: বদলান`, `Edit ${goal.name}`)}
          className={`${ICON_BUTTON} -ml-1.5 -mr-2 text-textsecondary`}
        >
          <Pencil size={17} strokeWidth={1.8} />
        </button>
      </div>
      <ProgressBar
        percentage={percent}
        height={8}
        className={goal.is_completed ? 'bg-income-bar' : 'bg-bar'}
      />
      <div className="flex min-h-[44px] items-center justify-between gap-3">
        <p className="min-w-0 text-[13.5px] text-textsecondary">
          <span className="font-semibold text-textprimary">
            {formatCurrency(goal.current_amount)}
          </span>{' '}
          / {formatCurrency(goal.target_amount)}
        </p>
        {goal.is_completed ? (
          <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-income">
            <CircleCheck size={18} />
            {tr('পূরণ হয়েছে', 'Reached')}
          </span>
        ) : (
          <button
            type="button"
            onClick={onAddFunds}
            className="min-h-[44px] shrink-0 rounded-[14px] bg-tint px-[15px] text-sm font-semibold text-accent"
          >
            {tr('টাকা জমান', 'Add money')}
          </button>
        )}
      </div>
    </section>
  )
}
