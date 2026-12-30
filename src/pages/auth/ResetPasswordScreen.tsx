import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

const INPUT =
  'min-h-[48px] w-full rounded-lg border border-border bg-card px-4 py-3 pr-12 text-textprimary placeholder:text-textsecondary'

/** Opened from the reset email, whose link signs the user in. */
export function ResetPasswordScreen() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const isSignedIn = useAuthStore((s) => s.user !== null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setError(null)
    setIsSubmitting(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setIsSubmitting(false)

    if (updateError) {
      setError(updateError.message)
      return
    }
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-5 bg-surface px-6 py-6">
      <div className="flex flex-col items-center gap-2">
        <span className="text-4xl text-accent">💎</span>
        <h1 className="text-2xl font-semibold text-textprimary">Set a new password</h1>
      </div>

      {!isAuthLoading && !isSignedIn ? (
        <div className="text-center text-sm text-textsecondary">
          <p>This link has expired or was already used.</p>
          <Link
            to="/forgot-password"
            className="inline-flex min-h-[44px] items-center px-1 text-accent"
          >
            Send a new link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              aria-label="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password"
              className={INPUT}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-textsecondary"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete="new-password"
            aria-label="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className={INPUT}
          />

          {error && (
            <p role="alert" className="text-sm font-medium text-expense">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isAuthLoading}
            className="min-h-[48px] rounded-lg bg-accent px-6 py-3 font-medium text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {isSubmitting ? 'Saving…' : 'Save password'}
          </button>
        </form>
      )}
    </div>
  )
}
