import { useState } from 'react'
import { Delete, Fingerprint } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useUiStore } from '../../store/uiStore'
import { hashPin } from '../../lib/pin'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { verifyBiometric } from '../../lib/webauthn'

interface PinGateScreenProps {
  onUnlock: () => void
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']

export function PinGateScreen({ onUnlock }: PinGateScreenProps) {
  const [digits, setDigits] = useState('')
  const [error, setError] = useState(false)
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const logout = useAuthStore((s) => s.logout)
  const clearPin = useUiStore((s) => s.clearPin)
  const pinHash = useUiStore((s) => s.pinHash)
  const biometricEnabled = useUiStore((s) => s.biometricEnabled)
  const biometricCredentialId = useUiStore((s) => s.biometricCredentialId)

  async function handleKey(key: string) {
    if (key === 'del') {
      setDigits((d) => d.slice(0, -1))
      return
    }
    if (key === '' || error) return

    const next = (digits + key).slice(0, 4)
    setDigits(next)

    if (next.length !== 4) return

    const hash = await hashPin(next)
    if (hash === pinHash) {
      onUnlock()
      return
    }

    setError(true)
    setTimeout(() => {
      setDigits('')
      setError(false)
    }, 900)
  }

  async function handleBiometric() {
    if (!biometricCredentialId) return
    const ok = await verifyBiometric(biometricCredentialId)
    if (ok) onUnlock()
  }

  async function handleForgotPin() {
    setIsSigningOut(true)
    const { error: logoutError } = await logout()
    if (logoutError) {
      setIsSigningOut(false)
      setIsConfirmingSignOut(false)
      setSignOutError(logoutError)
      return
    }
    // Only removed once signed out, so the PIN can't be skipped into an open account.
    clearPin()
    window.location.replace('/login')
  }

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 overflow-y-auto bg-surface px-6 py-6">
      <span className="text-4xl">🔒</span>
      <h1 className="text-xl font-semibold text-textprimary">Enter PIN</h1>

      <div className="flex gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-3 w-3 rounded-full ${
              i < digits.length ? (error ? 'bg-expense' : 'bg-accent') : 'bg-border'
            }`}
          />
        ))}
      </div>

      <p role="alert" className="min-h-[20px] text-sm font-medium text-expense">
        {error ? 'Wrong PIN, try again' : signOutError}
      </p>

      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((key, i) =>
          key === '' ? (
            <div key={i} />
          ) : (
            <button
              key={i}
              onClick={() => handleKey(key)}
              aria-label={key === 'del' ? 'Delete last digit' : undefined}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-card text-lg font-medium text-textprimary"
            >
              {key === 'del' ? <Delete size={20} /> : key}
            </button>
          )
        )}
      </div>

      {biometricEnabled && biometricCredentialId && (
        <button
          onClick={handleBiometric}
          className="flex min-h-[44px] items-center gap-2 px-4 text-sm text-accent"
        >
          <Fingerprint size={18} />
          Use fingerprint
        </button>
      )}

      <button
        onClick={() => setIsConfirmingSignOut(true)}
        className="min-h-[44px] px-4 text-sm text-textsecondary underline"
      >
        Forgot PIN?
      </button>

      {isConfirmingSignOut && (
        <ConfirmDialog
          title="Sign out to reset the PIN?"
          message="Sign in again with your email and password, then set a new PIN. Your data stays safe in your account."
          confirmLabel={isSigningOut ? 'Signing out…' : 'Sign out'}
          isDestructive={false}
          isBusy={isSigningOut}
          onConfirm={handleForgotPin}
          onCancel={() => setIsConfirmingSignOut(false)}
        />
      )}
    </div>
  )
}
