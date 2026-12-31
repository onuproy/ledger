import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Mail, Wallet } from 'lucide-react'
import { AuthError, AuthLayout, AuthLink } from '../../components/auth/AuthLayout'
import { GoogleLogin } from '../../components/auth/GoogleLogin'
import { Field, PasswordField } from '../../components/ui/Field'
import { PRIMARY_BUTTON } from '../../components/ui/styles'
import { checkAuthForm } from '../../lib/authForm'
import { errorText, tr } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'

export function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = checkAuthForm({ email, password })
    if (problem) {
      setError(problem)
      return
    }
    setIsSubmitting(true)
    setError(null)

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setIsSubmitting(false)

    if (signInError) setError(errorText(signInError.message))
    else navigate('/dashboard')
  }

  return (
    <AuthLayout
      icon={Wallet}
      title={tr('আবার স্বাগতম', 'Welcome back')}
      subtitle={tr('ইমেইল দিয়ে ঢুকুন', 'Sign in with your email')}
      footer={
        <>
          {tr('নতুন এসেছেন?', 'New here?')}
          <AuthLink to="/register">{tr('অ্যাকাউন্ট খুলুন', 'Create an account')}</AuthLink>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field
          label={tr('ইমেইল', 'Email')}
          icon={Mail}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={tr('আপনার ইমেইল', 'Your email')}
        />
        <PasswordField
          label={tr('পাসওয়ার্ড', 'Password')}
          icon={Lock}
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          placeholder={tr('পাসওয়ার্ড', 'Password')}
        />
        <div className="-my-3 text-right">
          <AuthLink to="/forgot-password">
            {tr('পাসওয়ার্ড ভুলে গেছেন?', 'Forgot your password?')}
          </AuthLink>
        </div>
        {error && <AuthError message={error} />}
        <button type="submit" disabled={isSubmitting} className={PRIMARY_BUTTON}>
          {isSubmitting ? tr('ঢোকা হচ্ছে…', 'Signing in…') : tr('ঢুকুন', 'Sign in')}
        </button>
      </form>
      <GoogleLogin onError={(message) => setError(errorText(message))} />
    </AuthLayout>
  )
}
