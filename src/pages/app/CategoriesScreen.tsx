import { useCallback, useEffect, useState } from 'react'
import { LayoutGrid, Lock } from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { CategorySheet } from '../../components/settings/CategorySheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconTile } from '../../components/ui/IconTile'
import { AddRowButton, ListCard, ListRow } from '../../components/ui/ListRow'
import { LoadError } from '../../components/ui/LoadError'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { displayName, errorText, localDigits, tr } from '../../lib/i18n'
import { TRANSFER_NAME } from '../../lib/transactionGroups'
import { useAuthStore } from '../../store/authStore'
import { useCategoryStore } from '../../store/categoryStore'
import { useEntryStore } from '../../store/entryStore'
import type { Category, TransactionType } from '../../types'

const mayBeUsed = () => tr('কিছু লেনদেনে এটা থাকতে পারে।', 'Some transactions may use it.')

/** The app's own categories. Transfers are recognised by the name of theirs. */
const isLocked = (category: Category) => category.is_default || category.name === TRANSFER_NAME

export function CategoriesScreen() {
  const [type, setType] = useState<TransactionType>('expense')
  const [form, setForm] = useState<{ category: Category | null } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)
  const version = useEntryStore((s) => s.version)
  const {
    categories,
    transactionCounts,
    usageCounts,
    didCountFail,
    loadError,
    fetchCategories,
    deleteCategory,
  } = useCategoryStore()

  const load = useCallback(() => {
    fetchCategories().finally(() => setIsLoading(false))
  }, [fetchCategories])

  useEffect(() => {
    // Wait for auth to resolve — on a hard reload, authStore.initialize()
    // hasn't finished yet, so fetching immediately would read a
    // not-yet-populated user id and silently return no categories.
    if (!isAuthLoading) load()
  }, [isAuthLoading, userId, load, version])

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return
    setIsDeleting(true)
    const result = await deleteCategory(deleteTarget.id)
    setIsDeleting(false)
    setDeleteTarget(null)

    if (result.error) {
      setToast({ message: errorText(result.error), type: 'error' })
      return
    }
    setForm(null)
    setToast({ message: tr('ক্যাটাগরি মোছা হয়েছে', 'Category deleted'), type: 'success' })
  }

  const shown = categories.filter((c) => c.type === type)
  const deleteCount = deleteTarget ? (usageCounts[deleteTarget.id] ?? 0) : 0
  const forGood = tr('মুছলে আর ফেরত আনা যাবে না।', "This can't be undone.")

  return (
    <>
      <Header title={tr('ক্যাটাগরি', 'Categories')} backTo="/settings" />
      <div className="flex flex-col gap-3.5 px-4 pt-1.5">
        <SegmentedControl
          label={tr('ধরন', 'Type')}
          options={[
            { value: 'expense', label: tr('খরচ', 'Expense') },
            { value: 'income', label: tr('আয়', 'Income') },
          ]}
          value={type}
          onChange={setType}
          onPage
        />

        {isAuthLoading || isLoading ? (
          <div className="h-[420px] animate-pulse rounded-[20px] bg-card" />
        ) : loadError ? (
          <LoadError
            title={tr('ক্যাটাগরি আনা যায়নি', "Couldn't load your categories")}
            onRetry={() => {
              setIsLoading(true)
              load()
            }}
          />
        ) : (
          <>
            {shown.length > 0 ? (
              <ListCard>
                {shown.map((category) => {
                  const count = transactionCounts[category.id] ?? 0
                  return (
                    <ListRow
                      key={category.id}
                      icon={<IconTile icon={category.icon} color={category.color} size={40} />}
                      title={displayName(category.name)}
                      detail={
                        didCountFail
                          ? undefined
                          : count > 0
                            ? tr(
                                `এই মাসে ${localDigits(count)}টি লেনদেন`,
                                `${count} transaction${count === 1 ? '' : 's'} this month`
                              )
                            : tr('এই মাসে লেনদেন নেই', 'No transactions this month')
                      }
                      {...(isLocked(category)
                        ? {
                            end: (
                              <Lock
                                size={16}
                                role="img"
                                aria-label={tr('বদলানো যায় না', "Can't be changed")}
                                className="shrink-0 text-textsecondary"
                              />
                            ),
                          }
                        : { onClick: () => setForm({ category }) })}
                    />
                  )
                })}
              </ListCard>
            ) : (
              <EmptyState icon={LayoutGrid} title={tr('কোনো ক্যাটাগরি নেই', 'No categories yet')} />
            )}
            {shown.some(isLocked) && (
              <p className="px-1 text-[12.5px] text-textsecondary">
                {tr(
                  'তালা দেওয়া ক্যাটাগরি অ্যাপের নিজের, এগুলো বদলানো যায় না।',
                  "Locked categories come with the app and can't be changed."
                )}
              </p>
            )}
            <AddRowButton
              label={tr('নতুন ক্যাটাগরি', 'New category')}
              onClick={() => setForm({ category: null })}
            />
          </>
        )}
      </div>

      {form && (
        <CategorySheet
          category={form.category}
          defaultType={type}
          onClose={() => setForm(null)}
          onDelete={form.category ? () => setDeleteTarget(form.category) : undefined}
          onSaved={() => {
            fetchCategories()
            setToast({
              message: form.category
                ? tr('ক্যাটাগরি বদলানো হয়েছে', 'Category updated')
                : tr('ক্যাটাগরি যোগ হয়েছে', 'Category added'),
              type: 'success',
            })
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={tr(
            `${displayName(deleteTarget.name)} ক্যাটাগরি মুছবেন?`,
            `Delete ${deleteTarget.name}?`
          )}
          message={
            deleteCount > 0
              ? `${tr(
                  `${localDigits(deleteCount)}টি লেনদেনে এটা আছে।`,
                  `${deleteCount} transaction${deleteCount === 1 ? ' uses' : 's use'} it.`
                )} ${forGood}`
              : didCountFail
                ? `${mayBeUsed()} ${forGood}`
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
