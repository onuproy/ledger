import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wallet } from 'lucide-react'
import { tr } from '../../lib/i18n'
import { supabase } from '../../lib/supabase'

const MIN_VISIBLE_MS = 900

export function SplashScreen() {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(async () => {
      const { data } = await supabase.auth.getSession()
      navigate(data.session ? '/dashboard' : '/onboarding', { replace: true })
    }, MIN_VISIBLE_MS)

    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface text-white light:bg-hero">
      <div className="flex animate-fade-in flex-col items-center gap-3.5">
        <span className="flex h-[88px] w-[88px] items-center justify-center rounded-[28px] bg-btn light:bg-hero-tile">
          <Wallet size={44} strokeWidth={1.6} />
        </span>
        <h1 className="text-3xl font-bold">{tr('টাকাকড়ি', 'Takakori')}</h1>
        <p className="text-[15px] text-[#c3cbf0]">
          {tr('টাকার হিসাব, সহজে', 'Your money, made simple')}
        </p>
      </div>
    </main>
  )
}
