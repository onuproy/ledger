import { Check } from 'lucide-react'
import { formatCurrencyShort } from '../../lib/formatters'
import { parseDateOnly, toDateOnly } from '../../lib/helpers'
import type { Goal } from '../../types'

interface GoalCardProps {
  goal: Goal
  onClick: () => void
}

function daysLeftLabel(deadline: string): string {
  const today = parseDateOnly(toDateOnly(new Date()))
  const target = parseDateOnly(deadline)
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return 'Overdue'
  if (diffDays === 0) return 'Due today'
  return `${diffDays} day${diffDays === 1 ? '' : 's'} left`
}

export function GoalCard({ goal, onClick }: GoalCardProps) {
  const pct =
    goal.target_amount > 0 ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) : 0

  return (
    <button
      onClick={onClick}
      className="relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl p-4 text-left text-white"
      // Darkened, so white text stays readable on the light colours too.
      style={{
        backgroundColor: goal.color,
        backgroundImage: 'linear-gradient(135deg, rgb(0 0 0 / 0.42), rgb(0 0 0 / 0.55))',
      }}
    >
      {goal.is_completed && (
        <div className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
          <Check size={18} />
        </div>
      )}

      <span className="text-3xl">{goal.icon}</span>
      <p className="w-full truncate font-semibold">{goal.name}</p>

      <div className="h-2 w-full rounded-full bg-white/30">
        <div className="h-2 rounded-full bg-white" style={{ width: `${pct}%` }} />
      </div>

      <div className="[overflow-wrap:anywhere]">
        <p className="font-semibold">{formatCurrencyShort(goal.current_amount)}</p>
        <p className="text-xs">of {formatCurrencyShort(goal.target_amount)}</p>
      </div>

      <p className="text-xs">
        {goal.is_completed ? '✅ Completed!' : daysLeftLabel(goal.deadline)}
      </p>
    </button>
  )
}
