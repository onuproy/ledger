import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { currencySymbol, formatCurrency, formatSigned } from '../../lib/formatters'
import { tr } from '../../lib/i18n'
import { useUiStore } from '../../store/uiStore'
import { fitAmount, ICON_BUTTON } from '../ui/styles'

interface BalanceCardProps {
  /** null when it hasn't loaded, shown as a dash. */
  balance: number | null
  income: number | null
  expense: number | null
  incomeLabel: string
  expenseLabel: string
  isLoading?: boolean
}

export function BalanceCard({
  balance,
  income,
  expense,
  incomeLabel,
  expenseLabel,
  isLoading = false,
}: BalanceCardProps) {
  const isHidden = useUiStore((s) => s.hideAmounts)
  const setHideAmounts = useUiStore((s) => s.setHideAmounts)
  const show = (amount: number | null, format: (n: number) => string) =>
    isHidden ? `${currencySymbol()}••••` : amount === null ? '—' : format(amount)

  return (
    <section className="rounded-[22px] bg-hero px-4 pb-4 pt-3.5 text-white shadow-panel">
      <div className="flex items-center justify-between text-[#c3cbf0]">
        <h2 className="text-[13px]">{tr('মোট ব্যালেন্স', 'Total balance')}</h2>
        <button
          type="button"
          onClick={() => setHideAmounts(!isHidden)}
          aria-label={
            isHidden
              ? tr('টাকার অঙ্ক দেখান', 'Show amounts')
              : tr('টাকার অঙ্ক লুকান', 'Hide amounts')
          }
          className={`${ICON_BUTTON} -my-2 -mr-2.5`}
        >
          {isHidden ? <EyeOff size={20} strokeWidth={1.8} /> : <Eye size={20} strokeWidth={1.8} />}
        </button>
      </div>
      <p className="mb-3 text-[32px] font-bold leading-tight [overflow-wrap:anywhere]">
        {show(balance, formatSigned)}
      </p>
      <div
        aria-busy={isLoading}
        className={`grid grid-cols-2 gap-2.5 transition-opacity ${isLoading ? 'opacity-60' : ''}`}
      >
        <Total
          label={incomeLabel}
          value={show(income, formatCurrency)}
          icon={ArrowDownLeft}
          color="text-[#8ff0b5]"
        />
        <Total
          label={expenseLabel}
          value={show(expense, formatCurrency)}
          icon={ArrowUpRight}
          color="text-[#ffb3b3]"
        />
      </div>
    </section>
  )
}

interface TotalProps {
  label: string
  value: string
  icon: LucideIcon
  color: string
}

function Total({ label, value, icon: Icon, color }: TotalProps) {
  return (
    <div className={`flex min-w-0 items-center gap-2 rounded-[14px] bg-hero-tile px-3 py-2 ${color}`}>
      <Icon size={18} strokeWidth={2.2} className="shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-[#c3cbf0]">{label}</p>
        <p
          className="font-semibold leading-tight [overflow-wrap:anywhere]"
          style={fitAmount(value, 16, '50vw - 87px')}
        >
          {value}
        </p>
      </div>
    </div>
  )
}
