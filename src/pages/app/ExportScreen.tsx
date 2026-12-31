import { useEffect, useState } from 'react'
import { FileText, Wallet } from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { CustomRangeModal } from '../../components/ui/CustomRangeModal'
import { PickButton } from '../../components/ui/Field'
import { LoadError } from '../../components/ui/LoadError'
import { OptionSheet } from '../../components/ui/OptionSheet'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { LABEL, PRIMARY_BUTTON, SOFT_BUTTON } from '../../components/ui/styles'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { buildTransactionsCsv, downloadBlob } from '../../lib/csv'
import { formatCount, formatCurrency, formatDate, formatDateRange, formatSigned } from '../../lib/formatters'
import { getRangeForExportPeriod } from '../../lib/helpers'
import { displayName, tr } from '../../lib/i18n'
import { isTransfer } from '../../lib/transactionGroups'
import { useAccountStore } from '../../store/accountStore'
import { useAuthStore } from '../../store/authStore'
import { useEntryStore } from '../../store/entryStore'
import { useProfileStore } from '../../store/profileStore'
import { useTransactionStore, calculateIncome, calculateExpense } from '../../store/transactionStore'
import type { DateRange, ExportPeriod, TransactionTypeFilter, TransactionWithCategory } from '../../types'

const ALL_ACCOUNTS = 'all'

export function ExportScreen() {
  const [period, setPeriod] = useState<ExportPeriod>('thisMonth')
  const [customRange, setCustomRange] = useState<DateRange | null>(null)
  const [showCustomModal, setShowCustomModal] = useState(false)
  const [isChoosingAccount, setIsChoosingAccount] = useState(false)
  const [type, setType] = useState<TransactionTypeFilter>('all')
  const [accountId, setAccountId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  const fetchExportTransactions = useTransactionStore((s) => s.fetchExportTransactions)
  const [previewTransactions, setPreviewTransactions] = useState<TransactionWithCategory[]>([])

  const accounts = useAccountStore((s) => s.accounts)
  const fetchAccounts = useAccountStore((s) => s.fetchAccounts)
  const currency = useProfileStore((s) => s.currency)

  const version = useEntryStore((s) => s.version)
  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)

  useEffect(() => {
    if (!isAuthLoading) fetchAccounts()
  }, [isAuthLoading, userId, fetchAccounts])

  useEffect(() => {
    // Wait for auth, or a reload of this page would find no user and no data.
    if (isAuthLoading) return
    if (period === 'custom' && !customRange) return

    let cancelled = false
    setIsLoading(true)

    fetchExportTransactions({
      period,
      customRange: customRange ?? undefined,
      type,
      accountId,
    }).then((data) => {
      if (!cancelled) {
        setPreviewTransactions(data ?? [])
        setLoadFailed(data === null)
        setIsLoading(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [
    isAuthLoading,
    userId,
    period,
    customRange,
    type,
    accountId,
    retryCount,
    version,
    fetchExportTransactions,
  ])

  function handlePeriodClick(value: ExportPeriod) {
    if (value === 'custom') {
      setShowCustomModal(true)
      return
    }
    setPeriod(value)
  }

  function handleApplyCustomRange(range: DateRange) {
    setCustomRange(range)
    setPeriod('custom')
    setShowCustomModal(false)
  }

  const range = getRangeForExportPeriod(period, customRange ?? undefined)
  const rangeLabel =
    period === 'allTime' ? tr('সব সময়ের', 'All time') : formatDateRange(range.start, range.end)
  const counted = previewTransactions.filter((t) => !isTransfer(t))
  const totalIncome = calculateIncome(counted)
  const totalExpense = calculateExpense(counted)
  const nothingToExport = tr('এই সময়ে কোনো লেনদেন নেই', 'No transactions in this period')
  // Until the new choice has loaded, the rows on hand belong to the old one.
  const canExport = !isLoading && !loadFailed

  function buildFilename(extension: string): string {
    return `takakori-${range.start}-${range.end}.${extension}`
  }

  function handleExportCsv() {
    if (previewTransactions.length === 0) {
      setToast({ message: nothingToExport, type: 'error' })
      return
    }
    const csv = buildTransactionsCsv(previewTransactions, currency)
    downloadBlob(csv, buildFilename('csv'), 'text/csv;charset=utf-8;')
  }

  function handleExportPdf() {
    if (previewTransactions.length === 0) {
      setToast({ message: nothingToExport, type: 'error' })
      return
    }
    window.print()
  }

  async function handleShare() {
    if (previewTransactions.length === 0) {
      setToast({ message: nothingToExport, type: 'error' })
      return
    }

    const csv = buildTransactionsCsv(previewTransactions, currency)
    const file = new File([csv], buildFilename('csv'), { type: 'text/csv' })

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: tr('টাকাকড়ির হিসাব', 'Takakori export') })
      } catch {
        // user cancelled the share sheet — nothing to do
      }
    } else {
      setToast({ message: tr('এই ফোনে শেয়ার করা যায় না', "This device can't share files"), type: 'error' })
    }
  }

  const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const typeLabel = tr('কী কী থাকবে', 'What to include')
  const account = accounts.find((a) => a.id === accountId)
  const allAccounts = tr('সব অ্যাকাউন্ট', 'All accounts')
  const periods: { value: ExportPeriod; label: string }[] = [
    { value: 'thisMonth', label: tr('এই মাস', 'This month') },
    { value: 'lastMonth', label: tr('গত মাস', 'Last month') },
    { value: 'last3Months', label: tr('৩ মাস', '3 months') },
    { value: 'allTime', label: tr('সব', 'All') },
    { value: 'custom', label: tr('তারিখ বাছুন', 'Choose dates') },
  ]

  return (
    <>
      <div className="print:hidden">
        <Header title={tr('ডাটা এক্সপোর্ট', 'Export data')} backTo="/settings" />
        <div className="flex flex-col gap-3.5 px-4 pt-1.5">
          <section className="panel flex flex-col gap-3.5 p-3.5">
            <div className="flex flex-col gap-2">
              <span className={LABEL}>{tr('কোন সময়ের', 'Which dates')}</span>
              <div className="flex flex-wrap gap-2">
                {periods.map((option) => {
                  const isSelected = period === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handlePeriodClick(option.value)}
                      aria-pressed={isSelected}
                      className={`h-11 rounded-[14px] px-[15px] text-sm ${
                        isSelected
                          ? 'bg-tint font-semibold text-accent'
                          : 'bg-surface text-textsecondary'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={LABEL}>{typeLabel}</span>
              <SegmentedControl
                label={typeLabel}
                options={[
                  { value: 'all', label: tr('সব', 'All') },
                  { value: 'expense', label: tr('খরচ', 'Expense') },
                  { value: 'income', label: tr('আয়', 'Income') },
                ]}
                value={type}
                onChange={setType}
                onCard
              />
            </div>
            <PickButton
              label={tr('অ্যাকাউন্ট', 'Account')}
              value={account ? displayName(account.name) : allAccounts}
              icon={Wallet}
              onClick={() => setIsChoosingAccount(true)}
            />
          </section>

          {loadFailed && !isLoading ? (
            <LoadError
              title={tr('লেনদেন আনা যায়নি', "Couldn't load your transactions")}
              onRetry={() => setRetryCount((c) => c + 1)}
            />
          ) : (
            <p
              role="status"
              className="flex items-center gap-2.5 rounded-2xl bg-tint px-3.5 py-[13px] text-sm text-accent"
            >
              <FileText size={20} strokeWidth={1.8} className="shrink-0" />
              <span>
                <span className="font-semibold">
                  {isLoading
                    ? tr('গোনা হচ্ছে…', 'Counting…')
                    : formatCount(previewTransactions.length)}
                </span>{' '}
                · {rangeLabel}
              </span>
            </p>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!canExport}
            className={PRIMARY_BUTTON}
          >
            {tr('Excel (CSV) নামান', 'Download Excel (CSV)')}
          </button>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={!canExport}
              className={SOFT_BUTTON}
            >
              {tr('PDF নামান', 'Save as PDF')}
            </button>
            {canShareFiles && (
              <button
                type="button"
                onClick={handleShare}
                disabled={!canExport}
                className={SOFT_BUTTON}
              >
                {tr('শেয়ার করুন', 'Share')}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="hidden text-black print:block">
        <h1 className="text-2xl font-bold">{tr('টাকাকড়ি: লেনদেনের হিসাব', 'Takakori report')}</h1>
        <p className="text-sm text-gray-700">{rangeLabel}</p>

        <dl className="mt-4 flex gap-8">
          {[
            [tr('আয়', 'Income'), formatCurrency(totalIncome)],
            [tr('খরচ', 'Expense'), formatCurrency(totalExpense)],
            [tr('বাকি', 'Left over'), formatSigned(totalIncome - totalExpense)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-gray-600">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-black text-left">
              <th className="py-1 pr-2">{tr('তারিখ', 'Date')}</th>
              <th className="py-1 pr-2">{tr('ধরন', 'Type')}</th>
              <th className="py-1 pr-2">{tr('ক্যাটাগরি', 'Category')}</th>
              <th className="py-1 pr-2">{tr('অ্যাকাউন্ট', 'Account')}</th>
              <th className="py-1 pr-2">{tr('নোট', 'Note')}</th>
              <th className="py-1 text-right">{tr('টাকা', 'Amount')}</th>
            </tr>
          </thead>
          <tbody>
            {previewTransactions.map((t) => (
              <tr key={t.id} className="border-b border-gray-300">
                <td className="py-1 pr-2">{formatDate(t.date, true)}</td>
                <td className="py-1 pr-2">
                  {t.type === 'income' ? tr('আয়', 'Income') : tr('খরচ', 'Expense')}
                </td>
                <td className="py-1 pr-2">{displayName(t.category?.name)}</td>
                <td className="py-1 pr-2">{t.account ? displayName(t.account.name) : '—'}</td>
                <td className="py-1 pr-2">{t.note}</td>
                <td className="py-1 text-right">{formatCurrency(t.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCustomModal && (
        <CustomRangeModal
          initial={customRange}
          onApply={handleApplyCustomRange}
          onClose={() => setShowCustomModal(false)}
        />
      )}
      {isChoosingAccount && (
        <OptionSheet
          title={tr('অ্যাকাউন্ট বাছুন', 'Choose account')}
          options={[
            { value: ALL_ACCOUNTS, label: allAccounts },
            ...accounts.map((a) => ({ value: a.id, label: displayName(a.name) })),
          ]}
          value={accountId ?? ALL_ACCOUNTS}
          onSelect={(value) => setAccountId(value === ALL_ACCOUNTS ? null : value)}
          onClose={() => setIsChoosingAccount(false)}
        />
      )}
      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </>
  )
}
