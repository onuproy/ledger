import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart3,
  ChevronRight,
  Download,
  Fingerprint,
  Landmark,
  LogOut,
  Mail,
  Shield,
  ShieldOff,
  Star,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react'
import { EditProfileModal } from '../../components/settings/EditProfileModal'
import { ProfileAvatar } from '../../components/settings/ProfileAvatar'
import { PinSetupModal } from '../../components/settings/PinSetupModal'
import { PrivacyPolicyModal } from '../../components/settings/PrivacyPolicyModal'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { Switch } from '../../components/ui/Switch'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { useProfileStore } from '../../store/profileStore'
import { useUiStore } from '../../store/uiStore'
import { useAuthStore } from '../../store/authStore'
import { useTransactionStore } from '../../store/transactionStore'
import { useTranslation } from '../../lib/i18n'
import { isWebAuthnSupported, enrollBiometric } from '../../lib/webauthn'
import { version } from '../../../package.json'
import { parseTransactionsCsv } from '../../lib/csv'

const SUPPORT_EMAIL = 'anupme01@gmail.com'

const MANAGE_ITEMS = [
  { to: '/settings/categories', label: 'Categories', icon: Tag },
  { to: '/settings/accounts', label: 'Accounts', icon: Landmark },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
]

const CURRENCIES = [
  { code: 'BDT', label: '৳ BDT' },
  { code: 'USD', label: '$ USD' },
  { code: 'EUR', label: '€ EUR' },
  { code: 'GBP', label: '£ GBP' },
  { code: 'JPY', label: '¥ JPY' },
]

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-2 px-1 text-sm font-medium text-textsecondary">{title}</h2>
      <div className="divide-y divide-border rounded-2xl border border-border bg-card">
        {children}
      </div>
    </div>
  )
}

function SettingsRow({
  icon: Icon,
  label,
  description,
  control,
  onClick,
}: {
  icon: typeof Tag
  label: string
  description?: string
  control?: ReactNode
  onClick?: () => void
}) {
  const content = (
    <>
      <Icon size={18} className="shrink-0 text-textsecondary" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-textprimary">{label}</p>
        {description && <p className="text-xs text-textsecondary">{description}</p>}
      </div>
      {control}
    </>
  )

  if (onClick) {
    return (
      <button onClick={onClick} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left">
        {content}
      </button>
    )
  }

  return <div className="flex min-h-[56px] items-center gap-3 px-4 py-3">{content}</div>
}

export function Settings() {
  const t = useTranslation()
  const logout = useAuthStore((s) => s.logout)

  const profileName = useProfileStore((s) => s.name)
  const profileEmail = useProfileStore((s) => s.email)
  const avatarColor = useProfileStore((s) => s.avatarColor)
  const avatarEmoji = useProfileStore((s) => s.avatarEmoji)
  const currency = useProfileStore((s) => s.currency)
  const language = useProfileStore((s) => s.language)
  const saveProfile = useProfileStore((s) => s.saveProfile)

  const theme = useUiStore((s) => s.theme)
  const setTheme = useUiStore((s) => s.setTheme)
  const numberFormat = useUiStore((s) => s.numberFormat)
  const setNumberFormat = useUiStore((s) => s.setNumberFormat)
  const setUiLanguage = useUiStore((s) => s.setLanguage)
  const pinEnabled = useUiStore((s) => s.pinEnabled)
  const clearPin = useUiStore((s) => s.clearPin)
  const autoLock = useUiStore((s) => s.autoLock)
  const setAutoLock = useUiStore((s) => s.setAutoLock)
  const biometricEnabled = useUiStore((s) => s.biometricEnabled)
  const setBiometric = useUiStore((s) => s.setBiometric)

  const deleteAllTransactions = useTransactionStore((s) => s.deleteAllTransactions)
  const importTransactions = useTransactionStore((s) => s.importTransactions)

  const [showEditProfile, setShowEditProfile] = useState(false)
  const [showPinSetup, setShowPinSetup] = useState(false)
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isPwaInstalled =
    typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches

  async function handleCurrencyChange(nextCurrency: string) {
    const result = await saveProfile({ currency: nextCurrency })
    if (result.error) setToast({ message: result.error, type: 'error' })
  }

  async function handleLanguageChange(nextLanguage: 'en' | 'bn') {
    setUiLanguage(nextLanguage)
    const result = await saveProfile({ language: nextLanguage })
    if (result.error) setToast({ message: result.error, type: 'error' })
  }

  function handlePinToggle(enabled: boolean) {
    if (enabled) {
      setShowPinSetup(true)
    } else {
      clearPin()
      setToast({ message: 'PIN lock disabled', type: 'success' })
    }
  }

  async function handleBiometricToggle(enabled: boolean) {
    if (!enabled) {
      setBiometric(false, null)
      return
    }

    const userId = useAuthStore.getState().user?.id ?? 'ledger-user'
    const credentialId = await enrollBiometric(userId)
    if (!credentialId) {
      setToast({ message: 'Could not set up fingerprint unlock', type: 'error' })
      return
    }
    setBiometric(true, credentialId)
    setToast({ message: 'Fingerprint unlock enabled', type: 'success' })
  }

  async function handleClearAll() {
    setIsClearing(true)
    const result = await deleteAllTransactions()
    setIsClearing(false)
    setShowClearConfirm(false)

    if (result.error) {
      setToast({ message: result.error, type: 'error' })
      return
    }
    setToast({ message: 'All transactions deleted', type: 'success' })
  }

  function handleImportClick() {
    fileInputRef.current?.click()
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const text = await file.text()
    const rows = parseTransactionsCsv(text)

    if (rows.length === 0) {
      setToast({ message: 'No valid rows found in that CSV', type: 'error' })
      return
    }

    setIsImporting(true)
    const result = await importTransactions(rows)
    setIsImporting(false)
    setToast({
      message:
        `Imported ${result.imported}.` +
        (result.skipped > 0
          ? ` Skipped ${result.skipped}: the category or account isn't in Ledger, or saving failed.`
          : ''),
      type: result.skipped > 0 ? 'error' : 'success',
    })
  }

  function handleRateApp() {
    setToast({ message: 'Thanks for using Ledger! 💙', type: 'success' })
  }

  function handleFeedback() {
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=Ledger App Feedback`
  }

  async function handleLogout() {
    setIsSigningOut(true)
    const { error } = await logout()
    if (error) {
      setIsSigningOut(false)
      setToast({ message: error, type: 'error' })
      return
    }
    // A full load, so nothing of this account stays in memory.
    window.location.replace('/login')
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <h1 className="text-xl font-semibold text-textprimary">{t('settings')}</h1>

      <SettingsSection title={t('profile')}>
        <div className="flex items-center gap-3 px-4 py-4">
          <ProfileAvatar
            name={profileName}
            avatarColor={avatarColor}
            avatarEmoji={avatarEmoji}
            className="h-14 w-14 shrink-0 text-xl"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-textprimary">{profileName || 'Add your name'}</p>
            <p className="truncate text-sm text-textsecondary">{profileEmail}</p>
          </div>
          <button
            onClick={() => setShowEditProfile(true)}
            aria-label="Edit profile"
            className="min-h-[44px] shrink-0 rounded-full border border-accent/50 px-4 text-sm font-medium text-accent"
          >
            Edit
          </button>
        </div>
      </SettingsSection>

      <SettingsSection title="Manage">
        {MANAGE_ITEMS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex min-h-[56px] items-center gap-3 px-4 py-3 text-textprimary">
            <Icon size={18} className="text-textsecondary" />
            <span className="flex-1 font-medium">{label}</span>
            <ChevronRight size={18} className="text-textsecondary" />
          </Link>
        ))}
      </SettingsSection>

      <SettingsSection title={t('preferences')}>
        <div className="px-4 py-3">
          <p className="mb-2 text-sm text-textsecondary">Currency</p>
          <select
            aria-label="Currency"
            value={currency}
            onChange={(e) => handleCurrencyChange(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-textprimary"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="px-4 py-3">
          <p className="mb-2 text-sm text-textsecondary">Language</p>
          <SegmentedControl
            label="Language"
            options={[
              { value: 'en', label: 'English' },
              { value: 'bn', label: 'বাংলা' },
            ]}
            value={language === 'bn' ? 'bn' : 'en'}
            onChange={handleLanguageChange}
          />
        </div>

        <div className="px-4 py-3">
          <p className="mb-2 text-sm text-textsecondary">Number format</p>
          <SegmentedControl
            label="Number format"
            options={[
              { value: 'bd', label: '1,00,000' },
              { value: 'international', label: '100,000' },
            ]}
            value={numberFormat}
            onChange={setNumberFormat}
          />
        </div>
      </SettingsSection>

      <SettingsSection title={t('appearance')}>
        <div className="px-4 py-3">
          <p className="mb-2 text-sm text-textsecondary">Theme</p>
          <SegmentedControl
            label="Theme"
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
            ]}
            value={theme}
            onChange={setTheme}
          />
        </div>
      </SettingsSection>

      <SettingsSection title={t('security')}>
        <SettingsRow
          icon={pinEnabled ? Shield : ShieldOff}
          label="PIN Lock"
          description={pinEnabled ? 'Require a PIN to open Ledger' : 'Off'}
          control={<Switch label="PIN Lock" checked={pinEnabled} onChange={handlePinToggle} />}
        />

        {pinEnabled && (
          <div className="px-4 py-3">
            <p className="mb-2 text-sm text-textsecondary">Auto-lock after</p>
            <select
              aria-label="Auto-lock after"
              value={autoLock}
              onChange={(e) => setAutoLock(e.target.value as typeof autoLock)}
              className="min-h-[44px] w-full rounded-lg border border-border bg-surface px-3 text-textprimary"
            >
              <option value="1">1 minute</option>
              <option value="5">5 minutes</option>
              <option value="15">15 minutes</option>
              <option value="never">Never</option>
            </select>
          </div>
        )}

        {pinEnabled && isWebAuthnSupported() && (
          <SettingsRow
            icon={Fingerprint}
            label="Use fingerprint"
            description="Unlock with your device biometrics"
            control={
              <Switch
                label="Use fingerprint"
                checked={biometricEnabled}
                onChange={handleBiometricToggle}
              />
            }
          />
        )}
      </SettingsSection>

      <SettingsSection title={t('data')}>
        <Link
          to="/settings/export"
          className="flex min-h-[56px] items-center gap-3 px-4 py-3 text-textprimary"
        >
          <Download size={18} className="text-textsecondary" />
          <span className="flex-1 font-medium">Export Data</span>
          <ChevronRight size={18} className="text-textsecondary" />
        </Link>

        <SettingsRow
          icon={Upload}
          label="Import CSV"
          description={isImporting ? 'Importing… keep this page open' : undefined}
          onClick={isImporting ? undefined : handleImportClick}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleImportFile}
        />

        <button
          onClick={() => setShowClearConfirm(true)}
          className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left text-expense"
        >
          <Trash2 size={18} className="shrink-0" />
          <span className="flex-1 font-medium">Delete all transactions</span>
        </button>
      </SettingsSection>

      <SettingsSection title={t('support')}>
        {isPwaInstalled && <SettingsRow icon={Star} label="Rate the App" onClick={handleRateApp} />}
        <SettingsRow icon={Mail} label="Send Feedback" onClick={handleFeedback} />
        <SettingsRow icon={Shield} label="Privacy Policy" onClick={() => setShowPrivacyPolicy(true)} />
      </SettingsSection>

      <button
        onClick={handleLogout}
        disabled={isSigningOut}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 font-semibold text-expense disabled:opacity-60"
      >
        <LogOut size={18} /> Sign Out
      </button>

      <div className="py-6 text-center">
        <p className="text-xs text-textsecondary">Ledger</p>
        <p className="text-xs text-textsecondary">Version {version}</p>
        <p className="mt-1 text-xs text-textsecondary">© 2026 Onup Roy</p>
      </div>

      {showEditProfile && (
        <EditProfileModal
          onClose={() => setShowEditProfile(false)}
          onSaved={() => setToast({ message: 'Profile updated', type: 'success' })}
        />
      )}

      {showPinSetup && (
        <PinSetupModal
          onClose={() => setShowPinSetup(false)}
          onSaved={() => setToast({ message: 'PIN lock enabled', type: 'success' })}
        />
      )}

      {showPrivacyPolicy && (
        <PrivacyPolicyModal onClose={() => setShowPrivacyPolicy(false)} />
      )}

      {showClearConfirm && (
        <ConfirmDialog
          title="Delete all transactions?"
          message="Every transaction will be deleted for good. Accounts and their balances, budgets, goals and categories stay as they are. This can't be undone."
          isBusy={isClearing}
          confirmLabel={isClearing ? 'Deleting…' : 'Delete all'}
          onConfirm={handleClearAll}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </div>
  )
}
