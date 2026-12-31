import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, Mail, MailCheck, User, Wallet } from 'lucide-react'
import { AuthError, AuthLayout, AuthLink } from '../../components/auth/AuthLayout'
import { GoogleLogin } from '../../components/auth/GoogleLogin'
import { Field, PasswordField } from '../../components/ui/Field'
import { PRIMARY_BUTTON } from '../../components/ui/styles'
import { checkAuthForm } from '../../lib/authForm'
import { errorText, tr } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'

export function RegisterScreen() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAwaitingEmail, setIsAwaitingEmail] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = checkAuthForm({ name: fullName, email, password, isNewPassword: true })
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
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name: fullName } },
    })
    setIsSubmitting(false)

    if (signUpError) setError(errorText(signUpError.message))
    // For an email that has an account the server gives no error, only an empty list.
    else if (data.user?.identities?.length === 0) setError(errorText('User already registered'))
    else if (data.session) navigate('/dashboard')
    else setIsAwaitingEmail(true)
  }

  if (isAwaitingEmail) {
    return (
      <AuthLayout
        icon={MailCheck}
        title={tr('ইমেইল দেখুন', 'Check your email')}
        footer={<AuthLink to="/login">{tr('লগইনে যান', 'Go to sign in')}</AuthLink>}
      >
        <p className="break-words text-center text-[15px] text-textsecondary">
          {tr(
            `${email} ঠিকানায় একটা লিংক পাঠিয়েছি। সেটায় চাপ দিলেই অ্যাকাউন্ট চালু হবে।`,
            `We sent a link to ${email}. Open it to turn on your account.`
          )}
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      icon={Wallet}
      title={tr('অ্যাকাউন্ট খুলুন', 'Create an account')}
      subtitle={tr('এক মিনিটেই হয়ে যাবে', 'It takes a minute')}
      footer={
        <>
          {tr('আগে থেকেই আছে?', 'Already have one?')}
          <AuthLink to="/login">{tr('ঢুকুন', 'Sign in')}</AuthLink>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field
          label={tr('নাম', 'Name')}
          icon={User}
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={tr('আপনার নাম', 'Your name')}
        />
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
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          placeholder={tr('অন্তত ৬ অক্ষর', 'At least 6 characters')}
        />
        <PasswordField
          label={tr('পাসওয়ার্ড আবার দিন', 'Password again')}
          icon={Lock}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder={tr('একই পাসওয়ার্ড', 'The same password')}
        />
        {error && <AuthError message={error} />}
        <button type="submit" disabled={isSubmitting} className={PRIMARY_BUTTON}>
          {isSubmitting
            ? tr('খোলা হচ্ছে…', 'Creating…')
            : tr('অ্যাকাউন্ট খুলুন', 'Create account')}
        </button>
      </form>
      <GoogleLogin onError={(message) => setError(errorText(message))} />
    </AuthLayout>
  )
}
