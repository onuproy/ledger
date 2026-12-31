import { useState } from 'react'
import { Lock, LogOut } from 'lucide-react'
import { errorText, tr } from '../../lib/i18n'
import { hashPin } from '../../lib/pin'
import { verifyBiometric } from '../../lib/webauthn'
import { useAuthStore } from '../../store/authStore'
import { useUiStore } from '../../store/uiStore'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { PIN_LENGTH, PinPad } from './PinPad'

interface PinGateScreenProps {
  onUnlock: () => void
}

export function PinGateScreen({ onUnlock }: PinGateScreenProps) {
  const [digits, setDigits] = useState('')
  const [isWrong, setIsWrong] = useState(false)
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const logout = useAuthStore((s) => s.logout)
  const { clearPin, pinHash, biometricEnabled, biometricCredentialId } = useUiStore()

  async function handleChange(next: string) {
    if (isWrong) return
    setDigits(next)
    if (next.length < PIN_LENGTH) return

    if ((await hashPin(next)) === pinHash) {
      onUnlock()
      return
    }
    setIsWrong(true)
    setTimeout(() => {
      setDigits('')
      setIsWrong(false)
    }, 900)
  }

  async function handleFingerprint(credentialId: string) {
    if (await verifyBiometric(credentialId)) onUnlock()
  }

  async function handleForgotPin() {
    setIsSigningOut(true)
    const { error } = await logout()
    if (error) {
      setIsSigningOut(false)
      setIsConfirmingSignOut(false)
      setSignOutError(errorText(error))
      return
    }
    // Only removed once signed out, so the PIN can't be skipped into an open account.
    clearPin()
    window.location.replace('/login')
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface px-6 py-8 text-textprimary">
      <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-btn text-white">
        <Lock size={31} strokeWidth={1.8} />
      </span>
      <h1 className="text-[22px] font-bold">{tr('পিন দিন', 'Enter your PIN')}</h1>
      <p role="alert" className="min-h-[20px] text-center text-sm font-medium text-expense">
        {isWrong ? tr('পিন ঠিক হয়নি, আবার দিন', 'Wrong PIN, try again') : signOutError}
      </p>

      <PinPad
        value={digits}
        onChange={handleChange}
        isWrong={isWrong}
        onFingerprint={
          biometricEnabled && biometricCredentialId
            ? () => handleFingerprint(biometricCredentialId)
            : undefined
        }
      />

      <button
        type="button"
        onClick={() => setIsConfirmingSignOut(true)}
        className="min-h-[44px] px-4 text-sm font-medium text-accent"
      >
        {tr('পিন ভুলে গেছেন?', 'Forgot your PIN?')}
      </button>

      {isConfirmingSignOut && (
        <ConfirmDialog
          icon={LogOut}
          title={tr('সাইন আউট করে পিন বদলাবেন?', 'Sign out to reset the PIN?')}
          message={tr(
            'আবার ইমেইল ও পাসওয়ার্ড দিয়ে ঢুকে নতুন পিন দিতে পারবেন। আপনার সব হিসাব ঠিক থাকবে।',
            'Sign in again with your email and password, then set a new PIN. Your data stays safe in your account.'
          )}
          confirmLabel={
            isSigningOut ? tr('সাইন আউট হচ্ছে…', 'Signing out…') : tr('সাইন আউট', 'Sign out')
          }
          isDestructive={false}
          isBusy={isSigningOut}
          onConfirm={handleForgotPin}
          onCancel={() => setIsConfirmingSignOut(false)}
        />
      )}
    </main>
  )
}
