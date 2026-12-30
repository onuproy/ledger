import { Sheet } from '../ui/Sheet'
import { formatCurrency, formatDate, formatTime } from '../../lib/formatters'
import { isTransfer } from '../../lib/transactionGroups'
import type { TransactionWithCategory } from '../../types'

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

  return (
    <Sheet
      title={transfer ? 'Transfer' : isIncome ? 'Income' : 'Expense'}
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          {/* Editing one half of a transfer would leave the two sides unequal. */}
          {!transfer && (
            <button
              onClick={onEdit}
              className="min-h-[48px] flex-1 rounded-lg border border-accent font-medium text-accent"
            >
              Edit
            </button>
          )}
          <button
            onClick={onDelete}
            className="min-h-[48px] flex-1 rounded-lg border border-expense font-medium text-expense"
          >
            Delete
          </button>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-3 py-2">
        <div
          className="flex h-16 w-16 items-center justify-center rounded-full text-3xl"
          style={{ backgroundColor: `${category?.color ?? '#94a3b8'}26` }}
        >
          {category?.icon ?? '💰'}
        </div>
        <span
          className={`text-center text-3xl font-bold [overflow-wrap:anywhere] ${
            isIncome ? 'text-income' : 'text-expense'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatCurrency(amount)}
        </span>
      </div>

      <div className="mt-4 divide-y divide-border rounded-2xl border border-border">
        <DetailRow
          label="Type"
          value={transfer ? (isIncome ? 'Transfer in' : 'Transfer out') : isIncome ? 'Income' : 'Expense'}
        />
        <DetailRow label="Category" value={category?.name ?? 'Uncategorized'} />
        <DetailRow label="Account" value={account?.name ?? '—'} />
        <DetailRow
          label="Date"
          value={time ? `${formatDate(date)} · ${formatTime(time)}` : formatDate(date)}
        />
        <DetailRow label="Note" value={note || '—'} />
      </div>

      {receipt_url && (
        <div className="mt-4">
          <h3 className="mb-2 text-sm font-medium text-textsecondary">Receipt</h3>
          <img
            src={receipt_url}
            alt="Receipt"
            className="w-full rounded-xl border border-border object-cover"
          />
        </div>
      )}
    </Sheet>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <span className="shrink-0 text-sm text-textsecondary">{label}</span>
      <span className="min-w-0 whitespace-pre-wrap text-right text-sm font-medium text-textprimary [overflow-wrap:anywhere]">
        {value}
      </span>
    </div>
  )
}
