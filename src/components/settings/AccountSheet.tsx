import { useState } from 'react'
import { useAccountStore } from '../../store/accountStore'
import { PRIMARY_BUTTON, Sheet } from '../ui/Sheet'
import { SWATCH_COLORS } from '../../constants/colors'
import { ACCOUNT_ICON_OPTIONS } from '../../constants/icons'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import { SegmentedControl } from '../ui/SegmentedControl'
import type { Account, AccountType } from '../../types'

interface AccountSheetProps {
  account?: Account | null
  onClose: () => void
  onSaved: () => void
  onDelete?: () => void
}

const TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'card', label: 'Card' },
  { value: 'wallet', label: 'Wallet' },
]

export function AccountSheet({ account, onClose, onSaved, onDelete }: AccountSheetProps) {
  const isEdit = Boolean(account)
  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>((account?.type as AccountType) ?? 'cash')
  const [balanceStr, setBalanceStr] = useState(account ? String(account.balance) : '')
  const [color, setColor] = useState(account?.color ?? SWATCH_COLORS[0].hex)
  const [icon, setIcon] = useState(account?.icon ?? ACCOUNT_ICON_OPTIONS[0])
  const [isDefault, setIsDefault] = useState(account?.is_default ?? false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isDirty =
    name !== (account?.name ?? '') ||
    type !== (account?.type ?? 'cash') ||
    balanceStr !== (account ? String(account.balance) : '') ||
    color !== (account?.color ?? SWATCH_COLORS[0].hex) ||
    icon !== (account?.icon ?? ACCOUNT_ICON_OPTIONS[0]) ||
    isDefault !== (account?.is_default ?? false)

  const addAccount = useAccountStore((s) => s.addAccount)
  const updateAccount = useAccountStore((s) => s.updateAccount)

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError('Enter an account name')
      return
    }

    const balance = parseFloat(balanceStr) || 0

    setIsSaving(true)
    const input = { name: name.trim(), type, color, icon, is_default: isDefault }
    // The balance is only written when it was edited, so an old value on this
    // screen can't undo a transaction added elsewhere.
    const isBalanceEdited = !account || balanceStr !== String(account.balance)
    const result = account
      ? await updateAccount(account.id, isBalanceEdited ? { ...input, balance } : input)
      : await addAccount({ ...input, balance })
    setIsSaving(false)

    if (result.error) {
      setError(result.error)
      return
    }

    onSaved()
    onClose()
  }

  return (
    <Sheet
      title={isEdit ? 'Edit Account' : 'Add Account'}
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
      <input
        aria-label="Account name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Account name"
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Type</h3>
      <div className="mb-4">
        <SegmentedControl label="Type" options={TYPE_OPTIONS} value={type} onChange={setType} />
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">
        {isEdit ? 'Current balance' : 'Initial balance'}
      </h3>
      <input
        aria-label="Balance"
        type="number"
        inputMode="decimal"
        value={balanceStr}
        onChange={(e) => setBalanceStr(e.target.value)}
        placeholder="0.00"
        className="mb-4 min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 py-3 text-textprimary placeholder:text-textsecondary"
      />

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Icon</h3>
      <div className="mb-4">
        <IconPicker icons={ACCOUNT_ICON_OPTIONS} value={icon} onChange={setIcon} columns={6} />
      </div>

      <h3 className="mb-2 text-sm font-medium text-textsecondary">Color</h3>
      <div className="mb-4">
        <ColorPicker colors={SWATCH_COLORS} value={color} onChange={setColor} />
      </div>

      <label className="flex min-h-[44px] items-center gap-3 text-sm text-textprimary">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(e) => setIsDefault(e.target.checked)}
          className="h-5 w-5 accent-accent"
        />
        Set as default account
      </label>

      {onDelete && (
        <button
          onClick={onDelete}
          className="mt-3 min-h-[48px] w-full rounded-lg border border-expense font-medium text-expense"
        >
          Delete account
        </button>
      )}
    </Sheet>
  )
}
