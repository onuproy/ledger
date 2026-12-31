import { localDigits, tr } from './i18n'

const MIN_PASSWORD_LENGTH = 6

interface AuthForm {
  name?: string
  email?: string
  password?: string
  /** A password being chosen, not one that already exists. */
  isNewPassword?: boolean
}

/** What is missing or wrong in a sign-in form, or null. The browser's own messages ignore the app's language. */
export function checkAuthForm({ name, email, password, isNewPassword }: AuthForm): string | null {
  if (name !== undefined && !name.trim()) return tr('আপনার নাম লিখুন', 'Enter your name')
  if (email !== undefined && !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return email.trim()
      ? tr('ইমেইলটা ঠিক করে লিখুন', 'Check your email address')
      : tr('আপনার ইমেইল লিখুন', 'Enter your email')
  }
  if (password !== undefined && !password) return tr('পাসওয়ার্ড লিখুন', 'Enter your password')
  if (isNewPassword && password !== undefined && password.length < MIN_PASSWORD_LENGTH) {
    return tr(
      `পাসওয়ার্ড অন্তত ${localDigits(MIN_PASSWORD_LENGTH)} অক্ষরের হতে হবে`,
      `Use at least ${MIN_PASSWORD_LENGTH} characters for the password`
    )
  }
  return null
}
