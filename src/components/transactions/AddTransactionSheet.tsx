import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpDown, CalendarDays, Camera, Ellipsis, Plus, Wallet } from 'lucide-react'
import { formatDate, formatDay, formatSigned } from '../../lib/formatters'
import { toDateOnly } from '../../lib/helpers'
import { displayName, errorText, localDigits, tr } from '../../lib/i18n'
import { TRANSFER_NAME } from '../../lib/transactionGroups'
import { useAccountStore } from '../../store/accountStore'
import { useCategoryStore } from '../../store/categoryStore'
import type { EntryType } from '../../store/entryStore'
import { useTransactionStore } from '../../store/transactionStore'
import type { SaveResult } from '../../store/transactionStore'
import type { Category, TransactionWithCategory } from '../../types'
import { CategorySheet } from '../settings/CategorySheet'
import { DateSheet } from '../ui/DateSheet'
import { AmountField, Field, PickButton } from '../ui/Field'
import { IconTile } from '../ui/IconTile'
import { AddRowButton } from '../ui/ListRow'
import { OptionSheet } from '../ui/OptionSheet'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Sheet } from '../ui/Sheet'
import { LABEL, PRIMARY_BUTTON } from '../ui/styles'

interface AddTransactionSheetProps {
  transaction: TransactionWithCategory | null
  onClose: () => void
  /** Called with the date it was saved under (YYYY-MM-DD). */
  onSaved: (date: string, isBalanceWrong: boolean) => void
}

// The grid shows two rows. With more categories, the last place opens all of them.
const GRID_PLACES = 8

type OpenSheet = 'categories' | 'newCategory' | 'date' | 'account' | 'from' | 'to' | null

export function AddTransactionSheet({ transaction, onClose, onSaved }: AddTransactionSheetProps) {
  const isEdit = transaction !== null
  const today = toDateOnly(new Date())

  const [type, setType] = useState<EntryType>(transaction?.type ?? 'expense')
  const [amountStr, setAmountStr] = useState(transaction ? String(transaction.amount) : '')
  const [categoryId, setCategoryId] = useState<string | null>(transaction?.category_id ?? null)
  const [accountId, setAccountId] = useState<string | null>(transaction?.account_id ?? null)
  const [toAccountId, setToAccountId] = useState<string | null>(null)
  const [date, setDate] = useState(transaction ? transaction.date.slice(0, 10) : today)
  const [initialTime] = useState(() => new Date().toTimeString().slice(0, 5))
  // null for an old entry that was saved without a time.
  const [time, setTime] = useState<string | null>(
    transaction ? (transaction.time?.slice(0, 5) ?? null) : initialTime
  )
  const [note, setNote] = useState(transaction?.note ?? '')
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null)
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
  const didCategoriesFail = useCategoryStore((s) => s.loadError && s.categories.length === 0)
  const didAccountsFail = useAccountStore((s) => s.loadError && s.accounts.length === 0)

  const loadChoices = useCallback(() => {
    fetchCategories().then(() => {
      const store = useCategoryStore.getState()
      if (!store.loadError) setUsageCounts((counts) => counts ?? store.usageCounts)
    })
    fetchAccounts()
  }, [fetchCategories, fetchAccounts])

  useEffect(loadChoices, [loadChoices])

  useEffect(() => {
    if (!accountId && accounts.length > 0) setAccountId(accounts[0].id)
  }, [accounts, accountId])

  useEffect(() => {
    if (toAccountId && toAccountId !== accountId) return
    setToAccountId(accounts.find((a) => a.id !== accountId)?.id ?? null)
  }, [accounts, accountId, toAccountId])

  // Most used first, by number of transactions. Ties keep their usual order.
  const typeCategories = usageCounts
    ? categories
        .filter((c) => c.type === type && (c.name !== TRANSFER_NAME || c.id === categoryId))
        .sort((a, b) => (usageCounts[b.id] ?? 0) - (usageCounts[a.id] ?? 0))
    : []
  const hasMore = typeCategories.length > GRID_PLACES
  const gridCategories = hasMore ? typeCategories.slice(0, GRID_PLACES - 1) : typeCategories
  const selected = typeCategories.find((c) => c.id === categoryId)
  if (hasMore && selected && !gridCategories.includes(selected)) {
    gridCategories[gridCategories.length - 1] = selected
  }

  const account = accounts.find((a) => a.id === accountId)
  const toAccount = accounts.find((a) => a.id === toAccountId)
  const amount = parseFloat(amountStr) || 0

  const isDirty = transaction
    ? amount !== transaction.amount ||
      type !== transaction.type ||
      categoryId !== transaction.category_id ||
      accountId !== transaction.account_id ||
      date !== transaction.date.slice(0, 10) ||
      time !== (transaction.time?.slice(0, 5) ?? null) ||
      note !== (transaction.note ?? '') ||
      receiptFile !== null
    : amount > 0 ||
      note !== '' ||
      receiptFile !== null ||
      categoryId !== null ||
      date !== today

  function handleTypeChange(nextType: EntryType) {
    if (nextType === type) return
    setType(nextType)
    setCategoryId(null)
    setError(null)
  }

  /** Shows what is missing and brings that field into view. */
  function showMissing(message: string, field?: HTMLElement | null) {
    setError(message)
    field?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const loadFailed = tr(
    'ক্যাটাগরি বা অ্যাকাউন্ট আনা যায়নি। আবার চেষ্টা করুন।',
    "Couldn't load your categories or accounts. Try again."
  )

  async function handleSave() {
    setError(null)
    if (amount <= 0) {
      showMissing(tr('কত টাকা, সেটা লিখুন', 'Enter an amount'), amountRef.current)
      return
    }

    if (didAccountsFail) {
      setError(loadFailed)
      loadChoices()
      return
    }

    if (type === 'transfer') {
      if (!accountId || !toAccountId) {
        setError(tr('দুইটা আলাদা অ্যাকাউন্ট বাছুন', 'Choose two different accounts'))
        return
      }
      setIsSaving(true)
      const result = await createTransfer({
        fromAccountId: accountId,
        toAccountId,
        amount,
        date,
        time,
      })
      finish(result)
      return
    }

    if (!categoryId) {
      showMissing(tr('একটা ক্যাটাগরি বাছুন', 'Choose a category'), categoryRef.current)
      return
    }
    if (!accountId) {
      showMissing(
        tr('আগে একটা অ্যাকাউন্ট খুলুন (আরও → অ্যাকাউন্ট)', 'Add an account first (More → Accounts)')
      )
      return
    }

    setIsSaving(true)

    let receiptUrl = transaction?.receipt_url ?? null
    if (receiptFile) {
      const uploaded = await uploadReceipt(receiptFile)
      if (!uploaded) {
        setIsSaving(false)
        setReceiptFile(null)
        setError(
          tr(
            'রসিদের ছবি যোগ হয়নি। আবার দিন, অথবা ছবি ছাড়াই সেভ করুন।',
            "The receipt didn't upload. Add it again, or save without it."
          )
        )
        return
      }
      receiptUrl = uploaded
    }

    const input = {
      account_id: accountId,
      category_id: categoryId,
      type,
      amount,
      note: note.trim(),
      date,
      time,
      receipt_url: receiptUrl,
    }
    const result = transaction
      ? await updateTransaction(transaction.id, input)
      : await addTransaction(input)
    finish(result)
  }

  function finish({ error: saveError, isBalanceWrong }: SaveResult) {
    setIsSaving(false)
    if (saveError) {
      setError(errorText(saveError))
      return
    }
    onSaved(date, isBalanceWrong ?? false)
    onClose()
  }

  const typeOptions: { value: EntryType; label: string; activeClassName?: string }[] = [
    { value: 'expense', label: tr('খরচ', 'Expense'), activeClassName: 'bg-expense-tint text-expense' },
    { value: 'income', label: tr('আয়', 'Income'), activeClassName: 'bg-income-tint text-income' },
    { value: 'transfer', label: tr('ট্রান্সফার', 'Transfer') },
  ]

  // An older date leaves no room for the time. The sheet shows both.
  const isRelative = formatDay(date) !== formatDate(date)
  const [hours, minutes] = (time ?? '').split(':')
  const dateText =
    isRelative && time
      ? `${formatDay(date)}, ${localDigits(`${Number(hours) % 12 || 12}:${minutes}`)}`
      : formatDay(date)
  const accountOptions = accounts.map((a) => ({
    value: a.id,
    label: displayName(a.name),
    detail: tr(`আছে ${formatSigned(a.balance)}`, `Has ${formatSigned(a.balance)}`),
    icon: <IconTile icon={a.icon} color={a.color} size={40} />,
  }))
  const noAccount = tr('অ্যাকাউন্ট বাছুন', 'Choose account')
  const withBalance = (a: typeof account) =>
    a ? `${displayName(a.name)} · ${tr('আছে', 'has')} ${formatSigned(a.balance)}` : noAccount

  const chooseCategory = (category: Category) => {
    setCategoryId(category.id)
    setError(null)
    setOpenSheet(null)
  }

  return (
    <>
      <Sheet
        title={isEdit ? tr('লেনদেন বদলান', 'Edit transaction') : tr('নতুন লেনদেন', 'New transaction')}
        isFullScreen
        onClose={onClose}
        isDirty={isDirty}
        isBusy={isSaving}
        error={error}
        footer={
          <button type="button" onClick={handleSave} disabled={isSaving} className={PRIMARY_BUTTON}>
            {isSaving ? tr('সেভ হচ্ছে…', 'Saving…') : tr('সেভ করুন', 'Save')}
          </button>
        }
      >
        <SegmentedControl
          label={tr('ধরন', 'Type')}
          options={isEdit ? typeOptions.filter((o) => o.value !== 'transfer') : typeOptions}
          value={type}
          onChange={handleTypeChange}
        />

        <div ref={amountRef} className="scroll-mt-2">
          <AmountField
            label={tr('পরিমাণ', 'Amount')}
            value={amountStr}
            onChange={setAmountStr}
            autoFocus={!isEdit}
          />
        </div>

        {type === 'transfer' ? (
          <>
            <PickButton
              label={tr('কোথা থেকে', 'From')}
              value={withBalance(account)}
              icon={Wallet}
              onClick={() => setOpenSheet('from')}
            />
            <button
              type="button"
              onClick={() => {
                setAccountId(toAccountId)
                setToAccountId(accountId)
              }}
              disabled={!accountId || !toAccountId}
              aria-label={tr('দুই অ্যাকাউন্ট অদলবদল করুন', 'Swap the two accounts')}
              className="-my-2.5 flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-full bg-tint text-accent disabled:opacity-50"
            >
              <ArrowUpDown size={20} />
            </button>
            <PickButton
              label={tr('কোথায় যাবে', 'To')}
              value={withBalance(toAccount)}
              icon={Wallet}
              onClick={() => setOpenSheet('to')}
            />
            <PickButton
              label={tr('তারিখ', 'Date')}
              value={dateText}
              icon={CalendarDays}
              onClick={() => setOpenSheet('date')}
            />
          </>
        ) : (
          <>
            <div ref={categoryRef} className="flex shrink-0 scroll-mt-2 flex-col gap-2">
              <span className={LABEL}>{tr('ক্যাটাগরি', 'Category')}</span>
              {!usageCounts &&
                (didCategoriesFail ? (
                  <button
                    type="button"
                    onClick={loadChoices}
                    className="min-h-[44px] rounded-[15px] bg-tint px-3.5 py-3 text-sm font-medium text-accent"
                  >
                    {tr('ক্যাটাগরি আনা যায়নি। আবার আনুন', "Couldn't load categories. Try again")}
                  </button>
                ) : (
                  <div className="h-[150px] animate-pulse rounded-[15px] bg-segment" />
                ))}
              <CategoryGrid categories={gridCategories} value={categoryId} onSelect={chooseCategory}>
                {usageCounts && (
                  <button
                    type="button"
                    onClick={() => setOpenSheet(hasMore ? 'categories' : 'newCategory')}
                    className="flex flex-col items-center gap-[5px] px-0.5 pb-2 pt-[9px] text-[13px] text-accent"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-tint">
                      {hasMore ? <Ellipsis size={21} /> : <Plus size={21} />}
                    </span>
                    {hasMore ? tr('সব দেখুন', 'See all') : tr('নতুন', 'New')}
                  </button>
                )}
              </CategoryGrid>
            </div>

            <Field
              label={tr('নোট (না দিলেও হবে)', 'Note (optional)')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === 'income'
                  ? tr('যেমন: লোগো ডিজাইন', 'e.g. Logo design')
                  : tr('যেমন: দুপুরের খাবার', 'e.g. Lunch')
              }
            />

            <div className="grid shrink-0 grid-cols-2 gap-2.5">
              <PickButton
                label={tr('তারিখ', 'Date')}
                value={dateText}
                icon={CalendarDays}
                onClick={() => setOpenSheet('date')}
              />
              <PickButton
                label={tr('অ্যাকাউন্ট', 'Account')}
                value={account ? displayName(account.name) : noAccount}
                icon={Wallet}
                onClick={() => setOpenSheet('account')}
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                setReceiptFile(e.target.files?.[0] ?? null)
                // So choosing the same picture again after a failed upload counts.
                e.target.value = ''
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="-mt-1.5 flex min-h-[44px] max-w-full shrink-0 items-center gap-2 self-start text-sm font-medium text-accent"
            >
              <Camera size={18} strokeWidth={1.8} className="shrink-0" />
              <span className="truncate">
                {receiptFile
                  ? receiptFile.name
                  : transaction?.receipt_url
                    ? tr('রসিদের ছবি বদলান', 'Change receipt')
                    : tr('রসিদের ছবি যোগ করুন', 'Add receipt')}
              </span>
            </button>
          </>
        )}
      </Sheet>

      {openSheet === 'categories' && (
        <Sheet title={tr('সব ক্যাটাগরি', 'All categories')} onClose={() => setOpenSheet(null)}>
          <CategoryGrid categories={typeCategories} value={categoryId} onSelect={chooseCategory} />
          <AddRowButton
            label={tr('নতুন ক্যাটাগরি', 'New category')}
            onClick={() => setOpenSheet('newCategory')}
          />
        </Sheet>
      )}
      {openSheet === 'newCategory' && (
        <CategorySheet
          category={null}
          defaultType={type === 'income' ? 'income' : 'expense'}
          onClose={() => setOpenSheet(null)}
          onSaved={async (saved) => {
            await fetchCategories()
            const added = useCategoryStore
              .getState()
              .categories.filter((c) => c.name === saved.name && c.type === saved.type)
              .pop()
            if (!added) return
            setType(added.type)
            chooseCategory(added)
          }}
        />
      )}
      {openSheet === 'date' && (
        <DateSheet
          title={tr('তারিখ ও সময়', 'Date and time')}
          date={date}
          time={time ?? ''}
          max={today}
          onApply={(nextDate, nextTime) => {
            setDate(nextDate)
            setTime(nextTime || null)
          }}
          onClose={() => setOpenSheet(null)}
        />
      )}
      {(openSheet === 'account' || openSheet === 'from') && (
        <OptionSheet
          title={
            openSheet === 'from'
              ? tr('কোথা থেকে যাবে', 'From which account')
              : tr('অ্যাকাউন্ট বাছুন', 'Choose account')
          }
          options={accountOptions}
          value={accountId}
          onSelect={setAccountId}
          onClose={() => setOpenSheet(null)}
        />
      )}
      {openSheet === 'to' && (
        <OptionSheet
          title={tr('কোথায় যাবে', 'To which account')}
          options={accountOptions.filter((o) => o.value !== accountId)}
          value={toAccountId}
          onSelect={setToAccountId}
          onClose={() => setOpenSheet(null)}
        />
      )}
    </>
  )
}

interface CategoryGridProps {
  categories: Category[]
  value: string | null
  onSelect: (category: Category) => void
  children?: ReactNode
}

function CategoryGrid({ categories, value, onSelect, children }: CategoryGridProps) {
  return (
    <div className="grid shrink-0 grid-cols-4 gap-2">
      {categories.map((category) => {
        const isSelected = category.id === value
        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category)}
            aria-pressed={isSelected}
            className={`flex min-w-0 flex-col items-center gap-[5px] rounded-2xl border px-0.5 pb-2 pt-[9px] text-[13px] ${
              isSelected ? 'border-accent bg-tint font-semibold text-accent' : 'border-transparent'
            }`}
          >
            <IconTile icon={category.icon} color={category.color} />
            <span className="line-clamp-2 w-full break-words text-center leading-tight">
              {displayName(category.name)}
            </span>
          </button>
        )
      })}
      {children}
    </div>
  )
}
