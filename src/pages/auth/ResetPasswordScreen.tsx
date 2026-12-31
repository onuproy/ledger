import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, Lock } from 'lucide-react'
import { AuthError, AuthLayout, AuthLink } from '../../components/auth/AuthLayout'
import { PasswordField } from '../../components/ui/Field'
import { PRIMARY_BUTTON } from '../../components/ui/styles'
import { checkAuthForm } from '../../lib/authForm'
import { errorText, tr } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

/** Opened from the reset email, whose link signs the user in. */
export function ResetPasswordScreen() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const isSignedIn = useAuthStore((s) => s.user !== null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = checkAuthForm({ password, isNewPassword: true })
    if (problem) {
      setError(problem)
      return
    }
    if (password !== confirmPassword) {
      setError(tr('দুইটা পাসওয়ার্ড এক হয়নি', "The passwords don't match"))
      return
    }

    setError(null)
    setIsSubmitting(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setIsSubmitting(false)

    if (updateError) setError(errorText(updateError.message))
    else navigate('/dashboard', { replace: true })
  }

  if (!isAuthLoading && !isSignedIn) {
    return (
      <AuthLayout
        icon={KeyRound}
        title={tr('লিংকটা আর কাজ করছে না', 'This link no longer works')}
        subtitle={tr(
          'সময় শেষ হয়ে গেছে, অথবা একবার ব্যবহার হয়ে গেছে।',
          'It has expired or was already used.'
        )}
        footer={
          <AuthLink to="/forgot-password">{tr('নতুন লিংক নিন', 'Send a new link')}</AuthLink>
        }
      >
        {null}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      icon={KeyRound}
      title={tr('নতুন পাসওয়ার্ড দিন', 'Set a new password')}
      subtitle={tr('এরপর এই পাসওয়ার্ড দিয়েই ঢুকবেন', "You'll use it to sign in from now on")}
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <PasswordField
          label={tr('নতুন পাসওয়ার্ড', 'New password')}
          icon={Lock}
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          placeholder={tr('অন্তত ৬ অক্ষর', 'At least 6 characters')}
        />
        <PasswordField
          label={tr('আবার দিন', 'New password again')}
          icon={Lock}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder={tr('একই পাসওয়ার্ড', 'The same password')}
        />
        {error && <AuthError message={error} />}
        <button
          type="submit"
          disabled={isSubmitting || isAuthLoading}
          className={PRIMARY_BUTTON}
        >
          {isSubmitting ? tr('সেভ হচ্ছে…', 'Saving…') : tr('সেভ করুন', 'Save password')}
        </button>
      </form>
    </AuthLayout>
  )
}
