import type { TransactionWithCategory } from '../../types'
import { formatCurrency, formatDate, formatTime } from '../../lib/formatters'
import { displayName, tr } from '../../lib/i18n'
import { isTransfer } from '../../lib/transactionGroups'
import { IconTile } from '../ui/IconTile'
import { Sheet } from '../ui/Sheet'
import { SOFT_BUTTON, SOFT_DANGER_BUTTON } from '../ui/styles'

interface TransactionDetailModalProps {
  transaction: TransactionWithCategory
  onClose: () => void
  onEdit: () => void
  /** Asks for confirmation, so the sheet stays open behind it. */
  onDelete: () => void
}

export function TransactionDetailModal({
  transaction,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailModalProps) {
  const { category, account, type, amount, date, time, note, receipt_url } = transaction
  const isIncome = type === 'income'
  const transfer = isTransfer(transaction)
  const categoryName = displayName(category?.name)
  const title = transfer
    ? isIncome
      ? tr('ট্রান্সফার এসেছে', 'Transfer in')
      : tr('ট্রান্সফার গেছে', 'Transfer out')
    : note || categoryName

  return (
    <Sheet
      title={title}
      hideTitle
      onClose={onClose}
      footer={
        <div className="flex gap-2.5">
          {/* Editing one half of a transfer would leave the two sides unequal. */}
          {!transfer && (
            <button type="button" onClick={onEdit} className={SOFT_BUTTON}>
              {tr('বদলান', 'Edit')}
            </button>
          )}
          <button type="button" onClick={onDelete} className={SOFT_DANGER_BUTTON}>
            {tr('মুছুন', 'Delete')}
          </button>
        </div>
      }
    >
      <div className="flex shrink-0 flex-col items-center gap-1 text-center">
        <IconTile icon={category?.icon ?? '💰'} color={category?.color} size={60} />
        <p className="mt-1.5 max-w-full whitespace-pre-wrap text-[17px] font-semibold [overflow-wrap:anywhere]">
          {title}
        </p>
        <p
          className={`text-[30px] font-bold leading-tight [overflow-wrap:anywhere] ${
            isIncome ? 'text-income' : 'text-expense'
          }`}
        >
          {isIncome ? '+' : '−'}
          {formatCurrency(amount)}
        </p>
      </div>

      <dl className="shrink-0 divide-y divide-border">
        {!transfer && <DetailRow label={tr('ক্যাটাগরি', 'Category')} value={categoryName} />}
        <DetailRow
          label={tr('তারিখ', 'Date')}
          value={time ? `${formatDate(date)}, ${formatTime(time)}` : formatDate(date)}
        />
        <DetailRow
          label={tr('অ্যাকাউন্ট', 'Account')}
          value={account ? displayName(account.name) : '—'}
        />
      </dl>

      {receipt_url && (
        <div className="shrink-0">
          <h3 className="mb-2 text-[13px] text-textsecondary">{tr('রসিদ', 'Receipt')}</h3>
          <img
            src={receipt_url}
            alt={tr('রসিদ', 'Receipt')}
            className="w-full rounded-2xl border border-border object-cover"
          />
        </div>
      )}
    </Sheet>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-[11px] text-[15px]">
      <dt className="shrink-0 text-textsecondary">{label}</dt>
      <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">{value}</dd>
    </div>
  )
}
