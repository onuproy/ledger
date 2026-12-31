import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, LayoutGrid, Pencil, Plus, Repeat, Target } from 'lucide-react'
import { MonthSheet } from '../../components/budget/MonthSheet'
import { SetBudgetSheet } from '../../components/budget/SetBudgetSheet'
import { SectionTitle, TabHeader } from '../../components/layout/Header'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { FitAmount } from '../../components/ui/FitAmount'
import { IconTile } from '../../components/ui/IconTile'
import { LoadError } from '../../components/ui/LoadError'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ICON_BUTTON, SOFT_BUTTON } from '../../components/ui/styles'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { formatCurrency, formatMonthYear, formatPercent, monthName } from '../../lib/formatters'
import { displayName, errorText, localDigits, tr } from '../../lib/i18n'
import { TRANSFER_NAME } from '../../lib/transactionGroups'
import { useAuthStore } from '../../store/authStore'
import { useBudgetStore } from '../../store/budgetStore'
import { useEntryStore } from '../../store/entryStore'
import type { Budget as BudgetRow, BudgetCategoryItem } from '../../types'

const NEAR_LIMIT = 80

const usedPercent = (spent: number, amount: number) => (amount > 0 ? (spent / amount) * 100 : 0)

function daysLeftInMonth(month: number, year: number): number | null {
  const today = new Date()
  if (today.getMonth() + 1 !== month || today.getFullYear() !== year) return null
  return new Date(year, month, 0).getDate() - today.getDate()
}

export function Budget() {
  const navigate = useNavigate()
  const now = new Date()
  const [{ month, year }, setShown] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  })
  const [isChoosingMonth, setIsChoosingMonth] = useState(false)
  // The category whose budget form is open.
  const [formItem, setFormItem] = useState<BudgetCategoryItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BudgetCategoryItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  // The month on screen. Another one shows the placeholder until it has loaded.
  const [loadedMonth, setLoadedMonth] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const version = useEntryStore((s) => s.version)

  const {
    items,
    totalBudgeted,
    totalSpent,
    screenError,
    fetchBudgets,
    deleteBudget,
    stopRecurringAndDelete,
    ensureRecurringBudgets,
  } = useBudgetStore()

  const monthKey = `${year}-${month}`

  useEffect(() => {
    if (isAuthLoading) return
    let isStale = false
    async function load() {
      await ensureRecurringBudgets(month, year)
      if (isStale) return
      await fetchBudgets(month, year)
      if (!isStale) setLoadedMonth(`${year}-${month}`)
    }
    load()
    return () => {
      isStale = true
    }
  }, [
    isAuthLoading,
    userId,
    month,
    year,
    retryCount,
    version,
    fetchBudgets,
    ensureRecurringBudgets,
  ])

  async function handleDelete(
    remove: (budget: BudgetRow) => Promise<{ error: string | null }>,
    successMessage: string
  ) {
    if (!deleteTarget?.budget || isDeleting) return
    setIsDeleting(true)
    const result = await remove(deleteTarget.budget)
    setIsDeleting(false)
    setDeleteTarget(null)

    if (result.error) {
      setToast({ message: errorText(result.error), type: 'error' })
      return
    }
    setFormItem(null)
    fetchBudgets(month, year)
    setToast({ message: successMessage, type: 'success' })
  }

  const withBudget = items
    .filter((i): i is BudgetCategoryItem & { budget: BudgetRow } => i.budget !== null)
    .sort((a, b) => usedPercent(b.spent, b.budget.amount) - usedPercent(a.spent, a.budget.amount))
  const withoutBudget = items.filter((i) => !i.budget && i.category.name !== TRANSFER_NAME)

  const remaining = totalBudgeted - totalSpent
  const daysLeft = daysLeftInMonth(month, year)
  const isThisYear = year === now.getFullYear()
  const isFuture = new Date(year, month - 1, 1) > now

  return (
    <>
      <TabHeader
        title={tr('বাজেট', 'Budget')}
        actions={
          <button
            type="button"
            onClick={() => setIsChoosingMonth(true)}
            aria-label={tr(
              `মাস বাছুন, এখন ${formatMonthYear(new Date(year, month - 1, 1))}`,
              `Choose a month, now ${formatMonthYear(new Date(year, month - 1, 1))}`
            )}
            className="flex h-11 items-center gap-2 rounded-[14px] bg-card px-3.5 text-sm font-medium"
          >
            <CalendarDays size={18} strokeWidth={1.8} />
            {isThisYear ? monthName(month - 1) : formatMonthYear(new Date(year, month - 1, 1))}
          </button>
        }
      />

      <div className="flex flex-col gap-4 px-4 pt-2">
        {isAuthLoading || loadedMonth !== monthKey ? (
          <div className="flex animate-pulse flex-col gap-4">
            <div className="h-[132px] rounded-[20px] bg-card" />
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[84px] rounded-[20px] bg-card" />
            ))}
          </div>
        ) : screenError ? (
          <LoadError
            title={tr('বাজেট আনা যায়নি', "Couldn't load your budgets")}
            onRetry={() => {
              setLoadedMonth(null)
              setRetryCount((c) => c + 1)
            }}
          />
        ) : (
          <>
            {withBudget.length > 0 ? (
              <>
                <section className="panel flex flex-col gap-2.5 p-4">
                  <div className="grid grid-cols-[3fr_2fr] items-end gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[13px] text-textsecondary">
                        {tr('বাজেটের ক্যাটাগরিতে খরচ', 'Spent in budgeted categories')}
                      </h2>
                      <FitAmount value={formatCurrency(totalSpent)} size={27} className="font-bold" />
                    </div>
                    <div className="min-w-0 text-right">
                      <p className="text-[13px] text-textsecondary">
                        {tr('মোট বাজেট', 'Total budget')}
                      </p>
                      <FitAmount
                        value={formatCurrency(totalBudgeted)}
                        size={17}
                        className="font-semibold"
                      />
                    </div>
                  </div>
                  <ProgressBar
                    percentage={usedPercent(totalSpent, totalBudgeted)}
                    height={10}
                    className={remaining < 0 ? 'bg-expense-bar' : 'bg-bar'}
                  />
                  <div className="flex justify-between gap-3 text-[13px]">
                    <span className="text-textsecondary">
                      {formatPercent(totalSpent, totalBudgeted)} {tr('খরচ হয়েছে', 'used')}
                      {daysLeft !== null &&
                        daysLeft > 0 &&
                        ` · ${tr(`আর ${localDigits(daysLeft)} দিন`, `${daysLeft} days left`)}`}
                    </span>
                    <span
                      className={`text-right font-semibold ${remaining < 0 ? 'text-expense' : 'text-income'}`}
                    >
                      {formatCurrency(remaining)}{' '}
                      {remaining < 0 ? tr('বেশি', 'over') : tr('বাকি', 'left')}
                    </span>
                  </div>
                </section>

                <section className="flex flex-col gap-2.5">
                  <SectionTitle title={tr('ক্যাটাগরির বাজেট', 'By category')} />
                  {withBudget.map((item) => (
                    <BudgetRowCard
                      key={item.category.id}
                      item={item}
                      budget={item.budget}
                      onEdit={() => setFormItem(item)}
                    />
                  ))}
                </section>
              </>
            ) : (
              withoutBudget.length > 0 && (
                <EmptyState
                  icon={Target}
                  title={tr(
                    `${monthName(month - 1)} মাসে কোনো বাজেট নেই`,
                    `No budgets for ${monthName(month - 1)}`
                  )}
                  message={
                    isFuture
                      ? tr(
                          'প্রতি মাসে চালু রাখা বাজেটগুলো মাস শুরু হলে নিজে থেকে বসবে।',
                          'Budgets that repeat every month are added when the month starts.'
                        )
                      : tr(
                          'নিচ থেকে একটা ক্যাটাগরি বেছে ঠিক করুন, কত টাকার মধ্যে রাখবেন।',
                          'Choose a category below and set how much you want to spend.'
                        )
                  }
                />
              )
            )}

            {withoutBudget.length > 0 && (
              <section className="flex flex-col gap-2">
                <SectionTitle title={tr('বাজেট দেওয়া হয়নি', 'Without a budget')} />
                <div className="flex flex-wrap gap-2">
                  {withoutBudget.map((item) => (
                    <button
                      key={item.category.id}
                      type="button"
                      onClick={() => setFormItem(item)}
                      aria-label={tr(
                        `${displayName(item.category.name)}: বাজেট দিন`,
                        `Set a budget for ${item.category.name}`
                      )}
                      className="flex min-h-[46px] max-w-full items-center gap-2 rounded-[15px] border border-border bg-card py-1.5 pl-2 pr-3.5 text-sm"
                    >
                      <IconTile icon={item.category.icon} color={item.category.color} size={30} />
                      <span className="min-w-0 truncate">{displayName(item.category.name)}</span>
                      <Plus size={17} className="shrink-0 text-accent" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {items.length === 0 && (
              <EmptyState
                icon={LayoutGrid}
                title={tr('খরচের কোনো ক্যাটাগরি নেই', 'No expense categories yet')}
                message={tr('আগে একটা ক্যাটাগরি যোগ করুন।', 'Add a category first.')}
              >
                <button
                  type="button"
                  onClick={() => navigate('/settings/categories')}
                  className={SOFT_BUTTON}
                >
                  {tr('ক্যাটাগরি যোগ করুন', 'Add a category')}
                </button>
              </EmptyState>
            )}
          </>
        )}
      </div>

      {isChoosingMonth && (
        <MonthSheet
          month={month}
          year={year}
          onSelect={(nextMonth, nextYear) => setShown({ month: nextMonth, year: nextYear })}
          onClose={() => setIsChoosingMonth(false)}
        />
      )}

      {formItem && (
        <SetBudgetSheet
          month={month}
          year={year}
          items={formItem.budget ? [formItem] : withoutBudget}
          initialCategoryId={formItem.category.id}
          onClose={() => setFormItem(null)}
          onDelete={() => setDeleteTarget(formItem)}
          onSaved={() => {
            fetchBudgets(month, year)
            setToast({
              message: formItem.budget
                ? tr('বাজেট বদলানো হয়েছে', 'Budget updated')
                : tr('বাজেট সেভ হয়েছে', 'Budget saved'),
              type: 'success',
            })
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={tr(
            `${displayName(deleteTarget.category.name)}: বাজেট মুছবেন?`,
            `Delete the ${deleteTarget.category.name} budget?`
          )}
          message={
            deleteTarget.budget?.is_recurring
              ? tr(
                  'এই বাজেট প্রতি মাসে চালু থাকে। আপনার লেনদেন মুছবে না।',
                  'This budget repeats every month. Your transactions stay.'
                )
              : tr('আপনার লেনদেন মুছবে না।', 'Your transactions stay.')
          }
          isBusy={isDeleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => handleDelete(deleteBudget, tr('বাজেট মোছা হয়েছে', 'Budget deleted'))}
          {...(deleteTarget.budget?.is_recurring && {
            icon: Repeat,
            confirmLabel: tr('শুধু এই মাসেরটা মুছুন', 'Delete only this month'),
            secondAction: {
              label: tr('সব মাসের জন্য বন্ধ করুন', 'Stop it for every month'),
              onClick: () =>
                handleDelete(
                  stopRecurringAndDelete,
                  tr('বাজেট বন্ধ করা হয়েছে', 'Budget stopped')
                ),
            },
          })}
        />
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </>
  )
}

interface BudgetRowCardProps {
  item: BudgetCategoryItem
  budget: BudgetRow
  onEdit: () => void
}

function BudgetRowCard({ item: { category, spent }, budget, onEdit }: BudgetRowCardProps) {
  const percent = usedPercent(spent, budget.amount)
  const isOver = spent > budget.amount
  const isNear = !isOver && percent >= NEAR_LIMIT
  const name = displayName(category.name)
  const amount = formatCurrency(budget.amount)

  return (
    <div className="panel flex items-center gap-3 py-3 pl-3.5 pr-1.5">
      <IconTile icon={category.icon} color={category.color} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h3 className="min-w-0 break-words text-[15px] font-medium">{name}</h3>
          <span
            className={`shrink-0 text-[13.5px] font-semibold ${
              isOver ? 'text-expense' : isNear ? 'text-warn' : ''
            }`}
          >
            {formatCurrency(budget.amount - spent)}{' '}
            {isOver ? tr('বেশি', 'over') : tr('বাকি', 'left')}
          </span>
        </div>
        <ProgressBar
          percentage={percent}
          className={isOver ? 'bg-expense-bar' : isNear ? 'bg-warn-bar' : 'bg-bar'}
        />
        <p className="flex items-center gap-1 text-[12.5px] text-textsecondary">
          <span className="min-w-0">
            {budget.period === 'weekly'
              ? tr(
                  `সাপ্তাহিক ${amount} · মাসে খরচ ${formatCurrency(spent)}`,
                  `${amount} a week · ${formatCurrency(spent)} in the month`
                )
              : tr(
                  `${amount}-এর মধ্যে ${formatCurrency(spent)}`,
                  `${formatCurrency(spent)} of ${amount}`
                )}
          </span>
          {budget.is_recurring && (
            <Repeat
              size={13}
              role="img"
              aria-label={tr('প্রতি মাসে চালু', 'Repeats every month')}
              className="shrink-0"
            />
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={onEdit}
        aria-label={tr(`${name}: বাজেট বদলান`, `Edit the ${name} budget`)}
        className={`${ICON_BUTTON} text-textsecondary`}
      >
        <Pencil size={17} strokeWidth={1.8} />
      </button>
    </div>
  )
}
