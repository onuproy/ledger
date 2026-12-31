import { useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Banknote,
  ChartPie,
  ChevronRight,
  Download,
  EyeOff,
  Fingerprint,
  Hash,
  Landmark,
  Languages,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  ShieldCheck,
  Star,
  Tag,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { version } from '../../../package.json'
import { TabHeader } from '../../components/layout/Header'
import { EditProfileModal } from '../../components/settings/EditProfileModal'
import { PinSetupModal } from '../../components/settings/PinSetupModal'
import { PrivacyPolicyModal } from '../../components/settings/PrivacyPolicyModal'
import { ProfileAvatar } from '../../components/settings/ProfileAvatar'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { IconTile } from '../../components/ui/IconTile'
import { ListCard, ListRow } from '../../components/ui/ListRow'
import { OptionSheet } from '../../components/ui/OptionSheet'
import { SOFT_DANGER_BUTTON } from '../../components/ui/styles'
import { Switch } from '../../components/ui/Switch'
import { Toast, type ToastType } from '../../components/ui/Toast'
import { parseTransactionsCsv } from '../../lib/csv'
import { CURRENCY_SYMBOLS } from '../../lib/formatters'
import { errorText, localDigits, tr } from '../../lib/i18n'
import { enrollBiometric, isWebAuthnSupported } from '../../lib/webauthn'
import { useAuthStore } from '../../store/authStore'
import { useProfileStore } from '../../store/profileStore'
import { useTransactionStore } from '../../store/transactionStore'
import { useUiStore } from '../../store/uiStore'
import type { AutoLockOption, Language, NumberFormatStyle, Theme } from '../../store/uiStore'

const SUPPORT_EMAIL = 'anupme01@gmail.com'

const LANGUAGE_NAMES: Record<Language, string> = { bn: 'বাংলা', en: 'English' }

type Choice = 'language' | 'theme' | 'currency' | 'numberFormat' | 'autoLock'

function currencyName(code: string): string {
  const names: Record<string, string> = {
    BDT: tr('টাকা', 'Taka'),
    USD: tr('ডলার', 'Dollar'),
    EUR: tr('ইউরো', 'Euro'),
    GBP: tr('পাউন্ড', 'Pound'),
    JPY: tr('ইয়েন', 'Yen'),
  }
  return `${CURRENCY_SYMBOLS[code] ?? ''} ${names[code] ?? code}`.trim()
}

function themeName(theme: Theme): string {
  return theme === 'dark' ? tr('ডার্ক', 'Dark') : tr('লাইট', 'Light')
}

function numberFormatName(format: NumberFormatStyle): string {
  return localDigits(format === 'bd' ? '1,00,000' : '100,000')
}

function autoLockName(option: AutoLockOption): string {
  return option === 'never'
    ? tr('কখনো না', 'Never')
    : tr(`${localDigits(option)} মিনিট পর`, `After ${option} min`)
}

/** A titled card of rows. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="text-sm font-medium text-textsecondary">{title}</h2>
      <ListCard>{children}</ListCard>
    </section>
  )
}

interface RowProps {
  icon: LucideIcon
  color?: string
  title: string
  detail?: string
  /** The current choice, shown before the arrow. */
  value?: string
  control?: ReactNode
  onClick?: () => void
}

function Row({ icon, color = '#6366f1', title, detail, value, control, onClick }: RowProps) {
  return (
    <ListRow
      icon={<IconTile icon={icon} color={color} size={38} />}
      title={title}
      detail={detail}
      onClick={onClick}
      end={
        control ??
        (value && (
          <span className="flex shrink-0 items-center gap-1 text-sm text-textsecondary">
            {value}
            <ChevronRight size={18} />
          </span>
        ))
      }
    />
  )
}

export function Settings() {
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)

  const isProfileLoaded = useProfileStore((s) => s.loadedUserId !== null)
  const profileName = useProfileStore((s) => s.name)
  const profileEmail = useProfileStore((s) => s.email)
  const avatarColor = useProfileStore((s) => s.avatarColor)
  const avatarEmoji = useProfileStore((s) => s.avatarEmoji)
  const currency = useProfileStore((s) => s.currency)
  const saveProfile = useProfileStore((s) => s.saveProfile)

  const theme = useUiStore((s) => s.theme)
  const setTheme = useUiStore((s) => s.setTheme)
  const numberFormat = useUiStore((s) => s.numberFormat)
  const setNumberFormat = useUiStore((s) => s.setNumberFormat)
  const language = useUiStore((s) => s.language)
  const setLanguage = useUiStore((s) => s.setLanguage)
  const hideAmounts = useUiStore((s) => s.hideAmounts)
  const setHideAmounts = useUiStore((s) => s.setHideAmounts)
  const pinEnabled = useUiStore((s) => s.pinEnabled)
  const clearPin = useUiStore((s) => s.clearPin)
  const autoLock = useUiStore((s) => s.autoLock)
  const setAutoLock = useUiStore((s) => s.setAutoLock)
  const biometricEnabled = useUiStore((s) => s.biometricEnabled)
  const setBiometric = useUiStore((s) => s.setBiometric)

  const deleteAllTransactions = useTransactionStore((s) => s.deleteAllTransactions)
  const importTransactions = useTransactionStore((s) => s.importTransactions)

  const [pendingImport, setPendingImport] = useState<ReturnType<
    typeof parseTransactionsCsv
  > | null>(null)
  const [choice, setChoice] = useState<Choice | null>(null)
  const [showEditProfile, setShowEditProfile] = useState(false)
  const [showPinSetup, setShowPinSetup] = useState(false)
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleCurrencyChange(nextCurrency: string) {
    const result = await saveProfile({ currency: nextCurrency })
    if (result.error) setToast({ message: errorText(result.error), type: 'error' })
  }

  function handlePinToggle(enabled: boolean) {
    if (enabled) {
      setShowPinSetup(true)
    } else {
      clearPin()
      setToast({ message: tr('পিন লক বন্ধ হয়েছে', 'PIN lock is off'), type: 'success' })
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
      setToast({ message: tr('আঙুলের ছাপ চালু করা যায়নি', "Couldn't set up fingerprint unlock"), type: 'error' })
      return
    }
    setBiometric(true, credentialId)
    setToast({ message: tr('আঙুলের ছাপ চালু হয়েছে', 'Fingerprint unlock is on'), type: 'success' })
  }

  async function handleClearAll() {
    setIsClearing(true)
    const result = await deleteAllTransactions()
    setIsClearing(false)
    setShowClearConfirm(false)

    if (result.error) {
      setToast({ message: errorText(result.error), type: 'error' })
      return
    }
    setToast({ message: tr('সব লেনদেন মোছা হয়েছে', 'All transactions deleted'), type: 'success' })
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const text = await file.text()
    const parsed = parseTransactionsCsv(text)

    if (parsed.rows.length === 0) {
      setToast({ message: tr('এই CSV ফাইলে কোনো লেনদেন পাওয়া যায়নি', 'No transactions found in that CSV'), type: 'error' })
      return
    }

    setPendingImport(parsed)
  }

  async function handleConfirmImport() {
    if (!pendingImport) return
    const { rows, unreadable } = pendingImport
    setPendingImport(null)
    setIsImporting(true)
    const { imported, skipped: notSaved } = await importTransactions(rows)
    const skipped = notSaved + unreadable
    setIsImporting(false)
    setToast({
      message: [
        tr(
          `${localDigits(imported)}টি লেনদেন আনা হয়েছে।`,
          `Imported ${imported}.`
        ),
        skipped > 0 &&
          tr(
            `${localDigits(skipped)}টি বাদ গেছে: ক্যাটাগরি বা অ্যাকাউন্ট মেলেনি, অথবা সেভ হয়নি।`,
            `Skipped ${skipped}: the category or account isn't in Takakori, or saving failed.`
          ),
      ]
        .filter(Boolean)
        .join(' '),
      type: skipped > 0 ? 'error' : 'success',
    })
  }

  function handleFeedback() {
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=Takakori App Feedback`
  }

  async function handleLogout() {
    setIsSigningOut(true)
    const { error } = await logout()
    if (error) {
      setIsSigningOut(false)
      setToast({ message: errorText(error), type: 'error' })
      return
    }
    // A full load, so nothing of this account stays in memory.
    window.location.replace('/login')
  }

  const pinLabel = tr('পিন লক', 'PIN lock')
  const fingerprintLabel = tr('আঙুলের ছাপ দিয়ে খুলুন', 'Unlock with fingerprint')
  const hideLabel = tr('হোমে টাকার অঙ্ক লুকান', 'Hide amounts on Home')

  return (
    <>
      <TabHeader title={tr('আরও', 'More')} />
      <div className="flex flex-col gap-3.5 px-4 pt-1.5">
        <section className="panel flex items-center gap-3 px-3.5 py-[13px]">
          <ProfileAvatar
            name={profileName}
            avatarColor={avatarColor}
            avatarEmoji={avatarEmoji}
            size={50}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold">
              {profileName || tr('আপনার নাম', 'Your name')}
            </p>
            <p className="truncate text-[12.5px] text-textsecondary">{profileEmail}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowEditProfile(true)}
            // The form starts from the saved profile, so that has to be here first.
            disabled={!isProfileLoaded}
            aria-label={tr('প্রোফাইল বদলান', 'Edit profile')}
            className="h-11 shrink-0 rounded-[14px] bg-tint px-4 text-sm font-semibold text-accent disabled:opacity-50"
          >
            {tr('বদলান', 'Edit')}
          </button>
        </section>

        <ListCard>
          <Row
            icon={EyeOff}
            title={hideLabel}
            detail={tr('চালু থাকলে •••• দেখাবে', 'Shows •••• instead')}
            control={<Switch label={hideLabel} checked={hideAmounts} onChange={setHideAmounts} />}
          />
        </ListCard>

        <Section title={tr('হিসাব', 'Your money')}>
          <Row
            icon={Star}
            color="#f59e0b"
            title={tr('লক্ষ্য', 'Goals')}
            detail={tr('কিসের জন্য কত জমল', 'What you are saving for')}
            onClick={() => navigate('/goals')}
          />
          <Row
            icon={ChartPie}
            color="#a855f7"
            title={tr('বিশ্লেষণ', 'Analytics')}
            detail={tr('খরচ ও আয়ের চার্ট', 'Charts of spending and income')}
            onClick={() => navigate('/analytics')}
          />
          <Row
            icon={Landmark}
            color="#3b82f6"
            title={tr('অ্যাকাউন্ট', 'Accounts')}
            detail={tr('ক্যাশ, ব্যাংক, ওয়ালেট', 'Cash, bank, wallet')}
            onClick={() => navigate('/settings/accounts')}
          />
          <Row
            icon={Tag}
            color="#ec4899"
            title={tr('ক্যাটাগরি', 'Categories')}
            onClick={() => navigate('/settings/categories')}
          />
        </Section>

        <Section title={tr('অ্যাপ', 'App')}>
          <Row
            icon={Languages}
            title={tr('ভাষা', 'Language')}
            value={LANGUAGE_NAMES[language]}
            onClick={() => setChoice('language')}
          />
          <Row
            icon={Moon}
            color="#06b6d4"
            title={tr('থিম', 'Theme')}
            value={themeName(theme)}
            onClick={() => setChoice('theme')}
          />
          <Row
            icon={Lock}
            title={pinLabel}
            control={<Switch label={pinLabel} checked={pinEnabled} onChange={handlePinToggle} />}
          />
          {pinEnabled && (
            <Row
              icon={Timer}
              title={tr('নিজে থেকে লক', 'Lock by itself')}
              value={autoLockName(autoLock)}
              onClick={() => setChoice('autoLock')}
            />
          )}
          {pinEnabled && isWebAuthnSupported() && (
            <Row
              icon={Fingerprint}
              title={fingerprintLabel}
              control={
                <Switch
                  label={fingerprintLabel}
                  checked={biometricEnabled}
                  onChange={handleBiometricToggle}
                />
              }
            />
          )}
          <Row
            icon={Banknote}
            color="#22c55e"
            title={tr('টাকার ধরন', 'Currency')}
            value={currencyName(currency)}
            onClick={() => setChoice('currency')}
          />
          <Row
            icon={Hash}
            color="#3b82f6"
            title={tr('সংখ্যার ধরন', 'Number format')}
            value={numberFormatName(numberFormat)}
            onClick={() => setChoice('numberFormat')}
          />
        </Section>

        <Section title={tr('ডাটা ও সাহায্য', 'Data and help')}>
          <Row
            icon={Download}
            color="#22c55e"
            title={tr('ডাটা এক্সপোর্ট', 'Export data')}
            onClick={() => navigate('/settings/export')}
          />
          <Row
            icon={Upload}
            color="#3b82f6"
            title={tr('CSV থেকে আনুন', 'Import CSV')}
            detail={
              isImporting
                ? tr('আনা হচ্ছে… পেজটা খোলা রাখুন', 'Importing… keep this page open')
                : undefined
            }
            onClick={isImporting ? undefined : () => fileInputRef.current?.click()}
          />
          <Row
            icon={MessageSquare}
            title={tr('মতামত পাঠান', 'Send feedback')}
            onClick={handleFeedback}
          />
          <Row
            icon={ShieldCheck}
            color="#06b6d4"
            title={tr('গোপনীয়তা', 'Privacy')}
            onClick={() => setShowPrivacyPolicy(true)}
          />
          <Row
            icon={Trash2}
            color="#ef4444"
            title={tr('সব লেনদেন মুছুন', 'Delete all transactions')}
            onClick={() => setShowClearConfirm(true)}
          />
        </Section>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleImportFile}
        />

        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          className={SOFT_DANGER_BUTTON}
        >
          <LogOut size={19} />
          {tr('সাইন আউট', 'Sign out')}
        </button>

        <p className="pt-1 text-center text-xs text-textsecondary">
          {tr('টাকাকড়ি', 'Takakori')} {localDigits(version)} · © {localDigits(2026)} Onup Roy
        </p>
      </div>

      {choice === 'language' && (
        <OptionSheet<Language>
          title={tr('ভাষা', 'Language')}
          options={[
            { value: 'bn', label: LANGUAGE_NAMES.bn },
            { value: 'en', label: LANGUAGE_NAMES.en },
          ]}
          value={language}
          onSelect={setLanguage}
          onClose={() => setChoice(null)}
        />
      )}
      {choice === 'theme' && (
        <OptionSheet<Theme>
          title={tr('থিম', 'Theme')}
          options={[
            { value: 'light', label: themeName('light') },
            { value: 'dark', label: themeName('dark') },
          ]}
          value={theme}
          onSelect={setTheme}
          onClose={() => setChoice(null)}
        />
      )}
      {choice === 'autoLock' && (
        <OptionSheet<AutoLockOption>
          title={tr('ব্যবহার না করলে কখন লক হবে', 'Lock when not in use')}
          options={(['1', '5', '15', 'never'] as const).map((value) => ({
            value,
            label: autoLockName(value),
          }))}
          value={autoLock}
          onSelect={setAutoLock}
          onClose={() => setChoice(null)}
        />
      )}
      {choice === 'currency' && (
        <OptionSheet
          title={tr('টাকার ধরন', 'Currency')}
          options={Object.keys(CURRENCY_SYMBOLS).map((code) => ({
            value: code,
            label: currencyName(code),
          }))}
          value={currency}
          onSelect={handleCurrencyChange}
          onClose={() => setChoice(null)}
        />
      )}
      {choice === 'numberFormat' && (
        <OptionSheet<NumberFormatStyle>
          title={tr('সংখ্যার ধরন', 'Number format')}
          options={[
            { value: 'bd', label: numberFormatName('bd') },
            { value: 'international', label: numberFormatName('international') },
          ]}
          value={numberFormat}
          onSelect={setNumberFormat}
          onClose={() => setChoice(null)}
        />
      )}

      {showEditProfile && (
        <EditProfileModal
          onClose={() => setShowEditProfile(false)}
          onSaved={() =>
            setToast({
              message: tr('প্রোফাইল বদলানো হয়েছে', 'Profile updated'),
              type: 'success',
            })
          }
        />
      )}

      {showPinSetup && (
        <PinSetupModal
          onClose={() => setShowPinSetup(false)}
          onSaved={() =>
            setToast({ message: tr('পিন লক চালু হয়েছে', 'PIN lock is on'), type: 'success' })
          }
        />
      )}

      {showPrivacyPolicy && <PrivacyPolicyModal onClose={() => setShowPrivacyPolicy(false)} />}

      {pendingImport && (
        <ConfirmDialog
          icon={Upload}
          title={tr(
            `${localDigits(pendingImport.rows.length)}টি লেনদেন আনবেন?`,
            `Import ${pendingImport.rows.length} transactions?`
          )}
          message={tr(
            'এগুলো আপনার হিসাবে যোগ হবে, আর অ্যাকাউন্টের টাকাও সেই অনুযায়ী বদলাবে। একই ফাইল আগে এনে থাকলে লেনদেনগুলো দুইবার হয়ে যাবে।',
            'They are added to your records and change the money in your accounts. If you imported this file before, they will be there twice.'
          )}
          confirmLabel={tr('হ্যাঁ, আনুন', 'Yes, import')}
          isDestructive={false}
          onConfirm={handleConfirmImport}
          onCancel={() => setPendingImport(null)}
        />
      )}

      {showClearConfirm && (
        <ConfirmDialog
          title={tr('সব লেনদেন মুছবেন?', 'Delete all transactions?')}
          message={tr(
            'আপনার প্রতিটা লেনদেন চিরদিনের জন্য মুছে যাবে। অ্যাকাউন্টের টাকা, বাজেট, লক্ষ্য ও ক্যাটাগরি যেমন আছে তেমনই থাকবে। মুছলে আর ফেরত আনা যাবে না।',
            "Every transaction will be deleted for good. Accounts and their balances, budgets, goals and categories stay as they are. This can't be undone."
          )}
          isBusy={isClearing}
          confirmLabel={
            isClearing ? tr('মোছা হচ্ছে…', 'Deleting…') : tr('হ্যাঁ, সব মুছুন', 'Yes, delete all')
          }
          onConfirm={handleClearAll}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
    </>
  )
}
