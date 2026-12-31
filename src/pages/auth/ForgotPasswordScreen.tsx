import { useState } from 'react'
import type { FormEvent } from 'react'
import { Mail, MailCheck } from 'lucide-react'
import { AuthError, AuthLayout, AuthLink } from '../../components/auth/AuthLayout'
import { Field } from '../../components/ui/Field'
import { PRIMARY_BUTTON } from '../../components/ui/styles'
import { checkAuthForm } from '../../lib/authForm'
import { errorText, tr } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSent, setIsSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = checkAuthForm({ email })
    if (problem) {
      setError(problem)
      return
    }
    setIsSubmitting(true)
    setError(null)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setIsSubmitting(false)

    if (resetError) setError(errorText(resetError.message))
    else setIsSent(true)
  }

  return (
    <AuthLayout
      icon={isSent ? MailCheck : Mail}
      title={
        isSent
          ? tr('ইমেইল দেখুন', 'Check your email')
          : tr('পাসওয়ার্ড ভুলে গেছেন?', 'Forgot your password?')
      }
      subtitle={
        isSent
          ? undefined
          : tr(
              'ইমেইল দিন, নতুন পাসওয়ার্ড দেওয়ার লিংক পাঠাব',
              "Enter your email and we'll send a link to set a new one"
            )
      }
      footer={<AuthLink to="/login">{tr('লগইনে ফিরুন', 'Back to sign in')}</AuthLink>}
    >
      {isSent ? (
        <p role="status" className="break-words text-center text-[15px] text-textsecondary">
          {tr(
            `${email} ঠিকানায় নতুন পাসওয়ার্ড দেওয়ার লিংক পাঠিয়েছি।`,
            `We sent a link to set a new password to ${email}.`
          )}
        </p>
      ) : (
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
          {error && <AuthError message={error} />}
          <button type="submit" disabled={isSubmitting} className={PRIMARY_BUTTON}>
            {isSubmitting ? tr('পাঠানো হচ্ছে…', 'Sending…') : tr('লিংক পাঠান', 'Send link')}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
