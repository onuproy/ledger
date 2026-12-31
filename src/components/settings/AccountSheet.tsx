import { useState } from 'react'
import { Star } from 'lucide-react'
import { SWATCH_COLORS } from '../../constants/colors'
import { ACCOUNT_ICON_OPTIONS } from '../../constants/icons'
import { accountTypeLabel, errorText, tr } from '../../lib/i18n'
import { useAccountStore } from '../../store/accountStore'
import type { Account, AccountType } from '../../types'
import { AmountField, Field } from '../ui/Field'
import { ColorPicker, IconPicker } from '../ui/PickerGrids'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Sheet } from '../ui/Sheet'
import { DELETE_BUTTON, LABEL, PRIMARY_BUTTON } from '../ui/styles'
import { Switch } from '../ui/Switch'

interface AccountSheetProps {
  account: Account | null
  onClose: () => void
  onSaved: () => void
  onDelete: () => void
}

const ACCOUNT_TYPES: AccountType[] = ['cash', 'bank', 'card', 'wallet']

export function AccountSheet({ account, onClose, onSaved, onDelete }: AccountSheetProps) {
  const initial = {
    name: account?.name ?? '',
    type: (account?.type as AccountType) ?? 'cash',
    balance: account ? String(Math.round(account.balance * 100) / 100) : '',
    color: account?.color ?? SWATCH_COLORS[0],
    icon: account?.icon ?? ACCOUNT_ICON_OPTIONS[0],
    isDefault: account?.is_default ?? false,
  }
  const [name, setName] = useState(initial.name)
  const [type, setType] = useState(initial.type)
  const [balanceStr, setBalanceStr] = useState(initial.balance)
  const [color, setColor] = useState(initial.color)
  const [icon, setIcon] = useState(initial.icon)
  const [isDefault, setIsDefault] = useState(initial.isDefault)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addAccount = useAccountStore((s) => s.addAccount)
  const updateAccount = useAccountStore((s) => s.updateAccount)

  async function handleSave() {
    setError(null)
    if (!name.trim()) {
      setError(tr('অ্যাকাউন্টের নাম লিখুন', 'Enter an account name'))
      return
    }

    const balance = parseFloat(balanceStr) || 0

    setIsSaving(true)
    const input = { name: name.trim(), type, color, icon, is_default: isDefault }
    // The balance is only written when it was edited, so an old value on this
    // screen can't undo a transaction added elsewhere.
    const isBalanceEdited = balanceStr !== initial.balance
    const result = account
      ? await updateAccount(account.id, isBalanceEdited ? { ...input, balance } : input)
      : await addAccount({ ...input, balance })
    setIsSaving(false)

    if (result.error) {
      setError(errorText(result.error))
      return
    }
    onSaved()
    onClose()
  }

  const typeLabel = tr('ধরন', 'Type')
  const defaultLabel = tr('এটাই প্রধান অ্যাকাউন্ট', 'Main account')

  return (
    <Sheet
      title={
        account ? tr('অ্যাকাউন্ট বদলান', 'Edit account') : tr('নতুন অ্যাকাউন্ট', 'New account')
      }
      isFullScreen
      onClose={onClose}
      isDirty={
        name !== initial.name ||
        type !== initial.type ||
        balanceStr !== initial.balance ||
        color !== initial.color ||
        icon !== initial.icon ||
        isDefault !== initial.isDefault
      }
      isBusy={isSaving}
      error={error}
      footer={
        <>
          <button type="button" onClick={handleSave} disabled={isSaving} className={PRIMARY_BUTTON}>
            {isSaving ? tr('সেভ হচ্ছে…', 'Saving…') : tr('সেভ করুন', 'Save')}
          </button>
          {account && (
            <button type="button" onClick={onDelete} disabled={isSaving} className={DELETE_BUTTON}>
              {tr('অ্যাকাউন্ট মুছুন', 'Delete account')}
            </button>
          )}
        </>
      }
    >
      <Field
        label={tr('নাম', 'Name')}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={tr('যেমন: বিকাশ', 'e.g. Savings')}
      />
      <div className="flex shrink-0 flex-col gap-1.5">
        <span className={LABEL}>{typeLabel}</span>
        <SegmentedControl
          label={typeLabel}
          options={ACCOUNT_TYPES.map((value) => ({ value, label: accountTypeLabel(value) }))}
          value={type}
          onChange={setType}
        />
      </div>
      <AmountField
        label={tr('এখন কত টাকা আছে', 'Money in it now')}
        value={balanceStr}
        onChange={setBalanceStr}
        allowNegative
      />
      <IconPicker icons={ACCOUNT_ICON_OPTIONS} value={icon} onChange={setIcon} />
      <ColorPicker colors={SWATCH_COLORS} value={color} onChange={setColor} />
      <div className="flex min-h-[62px] shrink-0 items-center gap-3 rounded-[17px] border border-edge px-3.5 py-2">
        <Star size={20} strokeWidth={1.8} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">{defaultLabel}</span>
          <span className="block text-[12.5px] text-textsecondary">
            {tr('নতুন লেনদেনে আগে থেকে বাছা থাকবে', 'Already chosen in new transactions')}
          </span>
        </span>
        <Switch label={defaultLabel} checked={isDefault} onChange={setIsDefault} />
      </div>
    </Sheet>
  )
}
