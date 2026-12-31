import { useEffect, useState } from 'react'
import { formatCurrency, formatDate } from '../../lib/formatters'
import { displayName, tr } from '../../lib/i18n'
import { toDateOnly } from '../../lib/helpers'
import { findTransferPartner, isTransfer } from '../../lib/transactionGroups'
import { useEntryStore } from '../../store/entryStore'
import { useTransactionStore } from '../../store/transactionStore'
import type { TransactionWithCategory } from '../../types'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { Toast, type ToastType } from '../ui/Toast'
import { AddTransactionSheet } from './AddTransactionSheet'
import { TransactionDetailModal } from './TransactionDetailModal'

function balanceWarning(): string {
  return tr(
    'সেভ হয়েছে, কিন্তু অ্যাকাউন্টের টাকা বদলানো যায়নি। আরও → অ্যাকাউন্ট থেকে মিলিয়ে নিন।',
    "Saved, but the account's money couldn't be updated. Check it in More → Accounts."
  )
}

/** The add form, details and delete question, which any page opens through useEntryStore. */
export function EntryHost() {
  const { form, detail, deleting, openForm, closeForm, closeDetail, askDelete, markChanged } =
    useEntryStore()
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  function handleSaved(date: string, isBalanceWrong: boolean) {
    markChanged()
    if (isBalanceWrong) {
      setToast({ message: balanceWarning(), type: 'error' })
      return
    }
    const isToday = date === toDateOnly(new Date())
    const on = formatDate(date)
    setToast({
      message: form?.transaction
        ? tr('লেনদেন বদলানো হয়েছে', 'Transaction updated')
        : isToday
          ? tr('লেনদেন যোগ হয়েছে', 'Transaction added')
          : tr(`${on} তারিখে যোগ হয়েছে`, `Added on ${on}`),
      type: 'success',
    })
  }

  return (
    <>
      {detail && (
        <TransactionDetailModal
          transaction={detail}
          onClose={closeDetail}
          onEdit={() => openForm(detail)}
          onDelete={() => askDelete(detail)}
        />
      )}
      {form && (
        <AddTransactionSheet
          transaction={form.transaction}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}
      {deleting && (
        <DeleteTransactionDialog
          key={deleting.id}
          transaction={deleting}
          onDone={(message, type) => setToast({ message, type })}
        />
      )}
      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </>
  )
}

interface DeleteTransactionDialogProps {
  transaction: TransactionWithCategory
  onDone: (message: string, type: ToastType) => void
}

function DeleteTransactionDialog({ transaction, onDone }: DeleteTransactionDialogProps) {
  const cancelDelete = useEntryStore((s) => s.cancelDelete)
  const closeDetail = useEntryStore((s) => s.closeDetail)
  const markChanged = useEntryStore((s) => s.markChanged)
  const deleteTransaction = useTransactionStore((s) => s.deleteTransaction)
  const fetchExportTransactions = useTransactionStore((s) => s.fetchExportTransactions)

  const transfer = isTransfer(transaction)
  // The other half of a transfer. undefined until it has been looked up.
  const [partner, setPartner] = useState<TransactionWithCategory | null | undefined>(
    transfer ? undefined : null
  )
  const [didLookupFail, setDidLookupFail] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!transfer) return
    let isStale = false
    const day = transaction.date.slice(0, 10)
    fetchExportTransactions({
      period: 'custom',
      customRange: { start: day, end: day },
      type: 'all',
      accountId: null,
    }).then((rows) => {
      if (isStale) return
      if (rows) setPartner(findTransferPartner(rows, transaction))
      else setDidLookupFail(true)
    })
    return () => {
      isStale = true
    }
  }, [transfer, transaction, fetchExportTransactions])

  async function handleConfirm() {
    if (isDeleting || partner === undefined) return
    setIsDeleting(true)
    const result = await deleteTransaction(transaction.id)
    const partnerResult = !result.error && partner ? await deleteTransaction(partner.id) : null

    cancelDelete()
    if (result.error) {
      onDone(tr('মোছা যায়নি। আবার চেষ্টা করুন।', "Couldn't delete it. Try again."), 'error')
      return
    }
    closeDetail()
    markChanged()
    if (partnerResult?.error) {
      onDone(
        tr(
          'ট্রান্সফারের একটা দিক মোছা হয়েছে। অন্যটাও মুছে দিন।',
          'Only one side of the transfer was deleted. Delete the other side too.'
        ),
        'error'
      )
      return
    }
    if (result.isBalanceWrong || partnerResult?.isBalanceWrong) {
      onDone(balanceWarning(), 'error')
      return
    }
    onDone(
      transfer
        ? tr('ট্রান্সফার মোছা হয়েছে', 'Transfer deleted')
        : tr('লেনদেন মোছা হয়েছে', 'Transaction deleted'),
      'success'
    )
  }

  const name = `${transaction.note || displayName(transaction.category?.name)}, ${formatCurrency(transaction.amount)}`
  const forGood = tr('মুছলে আর ফেরত আনা যাবে না।', "This can't be undone.")

  let message = `${name}${tr('।', '.')} ${forGood}`
  if (didLookupFail) {
    message = tr(
      'ট্রান্সফারের অন্য দিকটা আনা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।',
      "Couldn't load the other side of the transfer. Check your internet and try again."
    )
  } else if (partner) {
    message = `${tr('দুই অ্যাকাউন্টের হিসাবই আগের মতো হয়ে যাবে।', 'Both account balances go back to what they were.')} ${forGood}`
  } else if (partner === undefined) {
    message = tr('একটু দাঁড়ান…', 'One moment…')
  } else if (transfer) {
    message = `${tr(
      'শুধু এই দিকটা মুছবে, কারণ অন্য দিকটা নিশ্চিতভাবে মেলানো যায়নি। সেটা আলাদা করে মুছে দিন।',
      "Only this side will be deleted, because its other side couldn't be matched. Delete that one yourself."
    )} ${forGood}`
  }

  return (
    <ConfirmDialog
      title={
        transfer
          ? tr('এই ট্রান্সফার মুছবেন?', 'Delete this transfer?')
          : tr('এই লেনদেন মুছবেন?', 'Delete this transaction?')
      }
      message={message}
      isBusy={isDeleting}
      isConfirmDisabled={partner === undefined}
      confirmLabel={isDeleting ? tr('মোছা হচ্ছে…', 'Deleting…') : undefined}
      onConfirm={handleConfirm}
      onCancel={cancelDelete}
    />
  )
}
