import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { formatCurrency } from '../../lib/formatters'

interface BalanceCardProps {
  /** null when it hasn't loaded, shown as a dash. */
  balance: number | null
  income: number | null
  expense: number | null
  isLoading?: boolean
}

const ANIMATION_DURATION_MS = 1200

export function BalanceCard({ balance, income, expense, isLoading = false }: BalanceCardProps) {
  const [displayValue, setDisplayValue] = useState(0)
  const rafId = useRef<number | null>(null)
  const isNegative = balance !== null && balance < 0

  useEffect(() => {
    if (balance === null) return
    const target = balance
    const startTime = performance.now()
    const startValue = 0

    function tick(now: number) {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / ANIMATION_DURATION_MS, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(startValue + (target - startValue) * eased)

      if (progress < 1) {
        rafId.current = requestAnimationFrame(tick)
      }
    }

    rafId.current = requestAnimationFrame(tick)
    return () => {
      if (rafId.current !== null) cancelAnimationFrame(rafId.current)
    }
  }, [balance])

  return (
    <div className="relative rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-violet-800 px-4 py-3 light:bg-card light:bg-none light:ring-1 light:ring-inset light:ring-border">
      <p className="text-xs text-white/80 light:text-textsecondary">Total Balance</p>

      <div className="text-2xl font-bold text-white light:text-textprimary">
        {isNegative ? '-' : ''}
        {balance === null ? '—' : formatCurrency(displayValue)}
      </div>

      <div
        aria-busy={isLoading}
        className={`mt-2 grid grid-cols-2 gap-2 transition-opacity ${isLoading ? 'opacity-60' : ''}`}
      >
        <div className="min-w-0 rounded-lg bg-emerald-950/50 light:bg-emerald-50 px-2.5 py-1.5">
          <p className="flex items-center gap-1 text-xs text-emerald-200 light:text-income">
            <ArrowUpRight size={14} /> Income
          </p>
          <p className="text-sm font-semibold tracking-tight text-emerald-300 light:text-income [overflow-wrap:anywhere]">
            {income === null ? '—' : formatCurrency(income)}
          </p>
        </div>
        <div className="min-w-0 rounded-lg bg-rose-950/50 light:bg-red-50 px-2.5 py-1.5">
          <p className="flex items-center gap-1 text-xs text-rose-200 light:text-expense">
            <ArrowDownRight size={14} /> Expense
          </p>
          <p className="text-sm font-semibold tracking-tight text-rose-300 light:text-expense [overflow-wrap:anywhere]">
            {expense === null ? '—' : formatCurrency(expense)}
          </p>
        </div>
      </div>
    </div>
  )
}
