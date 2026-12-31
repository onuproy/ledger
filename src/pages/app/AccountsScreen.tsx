import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, Wallet } from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { AccountSheet } from '../../components/settings/AccountSheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { FitAmount } from '../../components/ui/FitAmount'
import { IconTile } from '../../components/ui/IconTile'
import { AddRowButton } from '../../components/ui/ListRow'
import { LoadError } from '../../components/ui/LoadError'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { formatCount, formatSigned } from '../../lib/formatters'
import { accountTypeLabel, displayName, localDigits, tr } from '../../lib/i18n'
import { useAccountStore } from '../../store/accountStore'
import { useAuthStore } from '../../store/authStore'
import { useEntryStore } from '../../store/entryStore'
import type { Account } from '../../types'

export function AccountsScreen() {
  const [form, setForm] = useState<{ account: Account | null } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const version = useEntryStore((s) => s.version)
  const { accounts, transactionCounts, didCountFail, loadError, fetchAccounts, deleteAccount } =
    useAccountStore()

  const load = useCallback(() => {
    fetchAccounts().finally(() => setIsLoading(false))
  }, [fetchAccounts])

  useEffect(() => {
    if (!isAuthLoading) load()
  }, [isAuthLoading, userId, load, version])

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return
    setIsDeleting(true)
    const result = await deleteAccount(deleteTarget.id)
    setIsDeleting(false)
    setDeleteTarget(null)

    if (result.error) {
      setToast({
        message: tr('মোছা যায়নি। আবার চেষ্টা করুন।', "Couldn't delete it. Try again."),
        type: 'error',
      })
      return
    }
    setForm(null)
    setToast({ message: tr('অ্যাকাউন্ট মোছা হয়েছে', 'Account deleted'), type: 'success' })
  }

  const deleteCount = deleteTarget ? (transactionCounts[deleteTarget.id] ?? 0) : 0
  const forGood = tr('মুছলে আর ফেরত আনা যাবে না।', "This can't be undone.")

  return (
    <>
      <Header title={tr('অ্যাকাউন্ট', 'Accounts')} backTo="/settings" />
      <div className="flex flex-col gap-3.5 px-4 pt-1.5">
        {isAuthLoading || isLoading ? (
          <div className="flex animate-pulse flex-col gap-3.5">
            <div className="h-[98px] rounded-[22px] bg-card" />
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[74px] rounded-[20px] bg-card" />
            ))}
          </div>
        ) : loadError ? (
          <LoadError
            title={tr('অ্যাকাউন্ট আনা যায়নি', "Couldn't load your accounts")}
            onRetry={() => {
              setIsLoading(true)
              load()
            }}
          />
        ) : (
          <>
            {accounts.length > 0 ? (
              <section className="rounded-[22px] bg-hero px-4 py-3.5 text-white">
                <h2 className="text-[13px] text-[#c3cbf0]">{tr('মোট আছে', 'In total')}</h2>
                <FitAmount
                  value={formatSigned(accounts.reduce((sum, a) => sum + a.balance, 0))}
                  size={27}
                  className="font-bold"
                />
                <p className="text-[13px] text-[#c3cbf0]">
                  {tr(
                    `${localDigits(accounts.length)}টি অ্যাকাউন্টে`,
                    `In ${accounts.length} account${accounts.length === 1 ? '' : 's'}`
                  )}
                </p>
              </section>
            ) : (
              <EmptyState
                icon={Wallet}
                title={tr('কোনো অ্যাকাউন্ট নেই', 'No accounts yet')}
                message={tr(
                  'টাকা কোথায় রাখেন, যেমন ক্যাশ বা বিকাশ, সেটা যোগ করুন।',
                  'Add where you keep your money, such as cash or a bank.'
                )}
              />
            )}

            {accounts.map((account) => (
              <button
                key={account.id}
                type="button"
                onClick={() => setForm({ account })}
                className="panel flex w-full items-center gap-3 px-3.5 py-[13px] text-left"
              >
                <IconTile icon={account.icon} color={account.color} size={46} />
                {/* A long amount goes under the name instead of squeezing it. */}
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span className="min-w-[118px] flex-1">
                    <span className="block break-words text-[15.5px] font-semibold leading-snug">
                      {displayName(account.name)}
                    </span>
                    <span className="block text-[12.5px] text-textsecondary">
                      {account.is_default
                        ? tr('প্রধান অ্যাকাউন্ট', 'Main account')
                        : accountTypeLabel(account.type)}
                      {!didCountFail && ` · ${formatCount(transactionCounts[account.id] ?? 0)}`}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-[17px] font-bold ${
                      account.balance < 0 ? 'text-expense' : ''
                    }`}
                  >
                    {formatSigned(account.balance)}
                  </span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-textsecondary" />
              </button>
            ))}

            <AddRowButton
              label={tr('নতুন অ্যাকাউন্ট', 'New account')}
              onClick={() => setForm({ account: null })}
            />
          </>
        )}
      </div>

      {form && (
        <AccountSheet
          account={form.account}
          onClose={() => setForm(null)}
          onDelete={() => setDeleteTarget(form.account)}
          onSaved={() => {
            fetchAccounts()
            setToast({
              message: form.account
                ? tr('অ্যাকাউন্ট বদলানো হয়েছে', 'Account updated')
                : tr('অ্যাকাউন্ট যোগ হয়েছে', 'Account added'),
              type: 'success',
            })
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={tr(
            `${displayName(deleteTarget.name)} অ্যাকাউন্ট মুছবেন?`,
            `Delete ${deleteTarget.name}?`
          )}
          message={
            deleteCount > 0
              ? `${tr(
                  `${localDigits(deleteCount)}টি লেনদেনে এই অ্যাকাউন্ট আছে।`,
                  `${deleteCount} transaction${deleteCount === 1 ? ' uses' : 's use'} this account.`
                )} ${forGood}`
              : didCountFail
                ? `${tr('কিছু লেনদেনে এই অ্যাকাউন্ট থাকতে পারে।', 'Some transactions may use this account.')} ${forGood}`
                : forGood
          }
          isBusy={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </>
  )
}
