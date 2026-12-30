import { useEffect, useRef, useState } from 'react'
import { Camera, Delete } from 'lucide-react'
import { useTransactionStore } from '../../store/transactionStore'
import { useCategoryStore } from '../../store/categoryStore'
import { useAccountStore } from '../../store/accountStore'
import { SegmentedControl } from '../ui/SegmentedControl'
import { PRIMARY_BUTTON, Sheet } from '../ui/Sheet'
import { formatCurrencyShort } from '../../lib/formatters'
import { toDateOnly } from '../../lib/helpers'
import type { TransactionType, TransactionWithCategory } from '../../types'

export type EntryType = TransactionType | 'transfer'

interface AddTransactionSheetProps {
  transaction?: TransactionWithCategory | null
  defaultType?: EntryType
  onClose: () => void
  /** Called with the date it was saved under (YYYY-MM-DD). */
  onSaved: (date: string) => void
}

const TYPE_OPTIONS: { value: EntryType; label: string; activeClassName: string }[] = [
  { value: 'expense', label: 'Expense', activeClassName: 'bg-red-600' },
  { value: 'income', label: 'Income', activeClassName: 'bg-green-700' },
  { value: 'transfer', label: 'Transfer', activeClassName: 'bg-blue-600' },
]

const MAX_WHOLE_DIGITS = 9
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'backspace']

export function AddTransactionSheet({
  transaction,
  defaultType,
  onClose,
  onSaved,
}: AddTransactionSheetProps) {
  const isEdit = Boolean(transaction)
  const today = toDateOnly(new Date())

  const [type, setType] = useState<EntryType>(transaction?.type ?? defaultType ?? 'expense')
  const [amountStr, setAmountStr] = useState(
    transaction ? String(transaction.amount) : '0'
  )
  const [categoryId, setCategoryId] = useState<string | null>(transaction?.category_id ?? null)
  const [accountId, setAccountId] = useState<string | null>(transaction?.account_id ?? null)
  const [fromAccountId, setFromAccountId] = useState<string | null>(null)
  const [toAccountId, setToAccountId] = useState<string | null>(null)
  const [date, setDate] = useState(transaction ? transaction.date.slice(0, 10) : today)
  const [initialTime] = useState(() => new Date().toTimeString().slice(0, 5))
  const [time, setTime] = useState(transaction?.time ?? initialTime)
  const [note, setNote] = useState(transaction?.note ?? '')
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const amountRef = useRef<HTMLDivElement>(null)
  const categoryRef = useRef<HTMLDivElement>(null)

  const categories = useCategoryStore((s) => s.categories)
  const fetchCategories = useCategoryStore((s) => s.fetchCategories)
  // Read once per opening, so the icons don't move while the user is choosing.
  const [usageCounts, setUsageCounts] = useState(() => {
    const store = useCategoryStore.getState()
    return store.categories.length > 0 ? store.usageCounts : null
  })
  const addTransaction = useTransactionStore((s) => s.addTransaction)
  const updateTransaction = useTransactionStore((s) => s.updateTransaction)
  const createTransfer = useTransactionStore((s) => s.createTransfer)
  const uploadReceipt = useTransactionStore((s) => s.uploadReceipt)
  const accounts = useAccountStore((s) => s.accounts)
  const fetchAccounts = useAccountStore((s) => s.fetchAccounts)

  useEffect(() => {
    fetchCategories().then(() =>
      setUsageCounts((counts) => counts ?? useCategoryStore.getState().usageCounts)
    )
    fetchAccounts()
  }, [fetchCategories, fetchAccounts])

  useEffect(() => {
    if (!accountId && accounts.length > 0) setAccountId(accounts[0].id)
  }, [accounts, accountId])

  useEffect(() => {
    if (!fromAccountId && accounts.length > 0) setFromAccountId(accounts[0].id)
    if (!toAccountId && accounts.length > 1) setToAccountId(accounts[1].id)
  }, [accounts, fromAccountId, toAccountId])

  useEffect(() => {
    if (fromAccountId && toAccountId && fromAccountId === toAccountId) {
      setToAccountId(null)
    }
  }, [fromAccountId, toAccountId])

  // Most used first, by number of transactions. Ties keep their usual order.
  const filteredCategories = usageCounts
    ? categories
        .filter((c) => c.type === type)
        .sort((a, b) => (usageCounts[b.id] ?? 0) - (usageCounts[a.id] ?? 0))
    : []
  const amount = parseFloat(amountStr) || 0
  // Shows exactly what was typed, so "12." doesn't read as "12.00".
  const [wholePart, decimalPart] = amountStr.split('.')
  const amountText =
    formatCurrencyShort(Number(wholePart)) + (decimalPart === undefined ? '' : `.${decimalPart}`)

  const isDirty = transaction
    ? amount !== transaction.amount ||
      type !== transaction.type ||
      categoryId !== transaction.category_id ||
      accountId !== transaction.account_id ||
      date !== transaction.date.slice(0, 10) ||
      time !== (transaction.time ?? initialTime) ||
      note !== (transaction.note ?? '') ||
      receiptFile !== null
    : amount > 0 || note !== '' || receiptFile !== null

  function handleKey(key: string) {
    setAmountStr((prev) => {
      if (key === 'clear') return '0'
      if (key === 'backspace') {
        const next = prev.slice(0, -1)
        return next === '' ? '0' : next
      }
      if (key === '.') {
        return prev.includes('.') ? prev : `${prev}.`
      }
      if (prev === '0') return key
      const [whole, decimals] = prev.split('.')
      if (decimals === undefined && whole.length >= MAX_WHOLE_DIGITS) return prev
      if (decimals && decimals.length >= 2) return prev
      return prev + key
    })
  }

  function handleTypeChange(nextType: EntryType) {
    if (nextType === type) return
    setType(nextType)
    setCategoryId(null)
  }

  /** Shows what is missing and brings that field into view. */
  function showMissing(message: string, field?: HTMLElement | null) {
    setError(message)
    field?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function handleSave() {
    setError(null)
    if (amount <= 0) {
      showMissing('Enter an amount', amountRef.current)
      return
    }
    if (!date || !time) {
      showMissing('Pick a date and time')
      return
    }

    if (type === 'transfer') {
      if (!fromAccountId || !toAccountId) {
        setError('Select both accounts')
        return
      }
      if (fromAccountId === toAccountId) {
        setError('Choose two different accounts')
        return
      }

      setIsSaving(true)
      const result = await createTransfer({ fromAccountId, toAccountId, amount, date, time })
      setIsSaving(false)

      if (result.error) {
        setError(result.error)
        return
      }

      onSaved(date)
      onClose()
      return
    }

    if (!categoryId) {
      showMissing('Choose a category', categoryRef.current)
      return
    }
    if (!accountId) {
      showMissing('Choose an account')
      return
    }

    setIsSaving(true)

    let receiptUrl = transaction?.receipt_url ?? null
    if (receiptFile) {
      const uploaded = await uploadReceipt(receiptFile)
      if (!uploaded) {
        setIsSaving(false)
        setReceiptFile(null)
        setError("The receipt didn't upload. Add it again, or save without it.")
        return
      }
      receiptUrl = uploaded
    }

    const result = isEdit
      ? await updateTransaction(transaction!.id, {
          account_id: accountId,
          category_id: categoryId,
          type,
          amount,
          note,
          date,
          time,
          receipt_url: receiptUrl,
        })
      : await addTransaction({
          account_id: accountId,
          category_id: categoryId,
          type,
          amount,
          note,
          date,
          time,
          receipt_url: receiptUrl,
        })

    setIsSaving(false)

    if (result.error) {
      setError(result.error)
      return
    }

    onSaved(date)
    onClose()
  }

  return (
    <Sheet
      title={isEdit ? 'Edit transaction' : 'Add transaction'}
      onClose={onClose}
      isDirty={isDirty}
      isBusy={isSaving}
      error={error}
      footer={
        <button onClick={handleSave} disabled={isSaving} className={PRIMARY_BUTTON}>
          {isSaving ? 'Saving…' : 'Save'}
        </button>
      }
    >
      <div className="mb-4">
        <SegmentedControl
          label="Type"
          options={isEdit ? TYPE_OPTIONS.filter((o) => o.value !== 'transfer') : TYPE_OPTIONS}
          value={type}
          onChange={handleTypeChange}
        />
      </div>

      <div ref={amountRef} className="scroll-mt-4 text-center">
        <span
          aria-live="polite"
          className={`font-bold [overflow-wrap:anywhere] ${
            amountText.length > 12 ? 'text-2xl' : amountText.length > 9 ? 'text-3xl' : 'text-4xl'
          } ${type === 'income' ? 'text-income' : type === 'transfer' ? 'text-transfer' : 'text-expense'}`}
        >
          {amountText}
        </span>
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => handleKey('clear')}
          className="-mr-2 min-h-[44px] px-3 text-sm text-textsecondary"
        >
          Clear
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {KEYPAD_KEYS.map((key) => (
          <button
            key={key}
            onClick={() => handleKey(key)}
            aria-label={key === 'backspace' ? 'Delete last digit' : key === '.' ? 'Decimal point' : undefined}
            className="flex h-12 items-center justify-center rounded-lg bg-surface text-lg font-medium text-textprimary"
          >
            {key === 'backspace' ? <Delete size={20} /> : key}
          </button>
        ))}
      </div>

      {type !== 'transfer' && (
        <div ref={categoryRef} className="mt-5 scroll-mt-4">
          <h3 className="mb-2 text-sm font-medium text-textsecondary">Category</h3>
          <div className="-m-1.5 grid max-h-56 grid-cols-4 gap-1 overflow-y-auto p-1.5">
            {filteredCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoryId(cat.id)}
                aria-pressed={categoryId === cat.id}
                className={`flex flex-col items-center gap-1 rounded-xl px-0.5 py-2 ${
                  categoryId === cat.id ? 'ring-2 ring-accent' : ''
                }`}
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full text-xl"
                  style={{ backgroundColor: `${cat.color}26` }}
                >
                  {cat.icon}
                </div>
                <span className="line-clamp-2 w-full break-words text-center text-xs leading-tight text-textsecondary">
                  {cat.name}
                </span>
              </button>
            ))}
            {usageCounts && filteredCategories.length === 0 && (
              <p className="col-span-4 py-4 text-center text-sm text-textsecondary">
                No categories yet
              </p>
            )}
          </div>
        </div>
      )}

      {type !== 'transfer' ? (
        <div className="mt-5">
          <h3 className="mb-2 text-sm font-medium text-textsecondary">Account</h3>
          <div className="-mx-1.5 flex gap-2 overflow-x-auto p-1.5">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => setAccountId(acc.id)}
                aria-pressed={accountId === acc.id}
                className={`min-h-[44px] shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
                  accountId === acc.id
                    ? 'bg-accent text-white'
                    : 'border border-border text-textsecondary'
                }`}
              >
                {acc.name}
              </button>
            ))}
            {accounts.length === 0 && (
              <p className="text-sm text-textsecondary">No accounts yet</p>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5">
            <h3 className="mb-2 text-sm font-medium text-textsecondary">From Account</h3>
            <div className="flex gap-2 overflow-x-auto">
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  onClick={() => setFromAccountId(acc.id)}
                  aria-pressed={fromAccountId === acc.id}
                  className={`min-h-[44px] shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
                    fromAccountId === acc.id
                      ? 'bg-accent text-white'
                      : 'border border-border text-textsecondary'
                  }`}
                >
                  {acc.name}
                </button>
              ))}
              {accounts.length === 0 && (
                <p className="text-sm text-textsecondary">No accounts yet</p>
              )}
            </div>
          </div>

          <div className="mt-5">
            <h3 className="mb-2 text-sm font-medium text-textsecondary">To Account</h3>
            <div className="flex gap-2 overflow-x-auto">
              {accounts.map((acc) => {
                const isDisabled = acc.id === fromAccountId
                return (
                  <button
                    key={acc.id}
                    onClick={() => {
                      if (isDisabled) return
                      setToAccountId(acc.id)
                    }}
                    disabled={isDisabled}
                    aria-pressed={toAccountId === acc.id}
                    className={`min-h-[44px] shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
                      isDisabled
                        ? 'cursor-not-allowed border border-border text-textsecondary opacity-40'
                        : toAccountId === acc.id
                          ? 'bg-blue-600 text-white'
                          : 'border border-border text-textsecondary'
                    }`}
                  >
                    {acc.name}
                  </button>
                )
              })}
              {accounts.length === 0 && (
                <p className="text-sm text-textsecondary">No accounts yet</p>
              )}
            </div>
          </div>
        </>
      )}

      <div className="mt-5">
        <h3 className="mb-2 text-sm font-medium text-textsecondary">Date &amp; Time</h3>
        <div className="flex gap-2">
          <input
            aria-label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            max={today}
            className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm text-textprimary"
          />
          <input
            aria-label="Time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="min-h-[48px] w-32 shrink-0 rounded-xl border border-border bg-surface px-3 text-sm text-textprimary"
          />
        </div>
      </div>

      {type !== 'transfer' && (
        <input
          aria-label="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What's this for?"
          className="mt-5 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
        />
      )}

      {type !== 'transfer' && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 flex min-h-[48px] w-full items-center gap-2 rounded-lg border border-border px-4 py-3 text-sm text-textsecondary"
          >
            <Camera size={18} className="shrink-0" />
            <span className="truncate">
              {receiptFile ? receiptFile.name : transaction?.receipt_url ? 'Change receipt' : 'Add receipt'}
            </span>
          </button>
        </>
      )}
    </Sheet>
  )
}
