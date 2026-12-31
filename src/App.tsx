import { useEffect } from 'react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { PinGateScreen } from './components/settings/PinGateScreen'
import { useAuthStore } from './store/authStore'
import { useProfileStore } from './store/profileStore'
import { useUiStore } from './store/uiStore'
import { SplashScreen } from './pages/auth/SplashScreen'
import { OnboardingScreen } from './pages/auth/OnboardingScreen'
import { LoginScreen } from './pages/auth/LoginScreen'
import { RegisterScreen } from './pages/auth/RegisterScreen'
import { ForgotPasswordScreen } from './pages/auth/ForgotPasswordScreen'
import { ResetPasswordScreen } from './pages/auth/ResetPasswordScreen'
import { Dashboard } from './pages/app/Dashboard'
import { Transactions } from './pages/app/Transactions'
import { SearchScreen } from './pages/app/SearchScreen'
import { Budget } from './pages/app/Budget'
import { Goals } from './pages/app/Goals'
import { Settings } from './pages/app/Settings'
import { CategoriesScreen } from './pages/app/CategoriesScreen'
import { AccountsScreen } from './pages/app/AccountsScreen'
import { Analytics } from './pages/app/Analytics'
import { ExportScreen } from './pages/app/ExportScreen'

function App() {
  const initialize = useAuthStore((state) => state.initialize)
  const fetchProfile = useProfileStore((s) => s.fetchProfile)
  const pinEnabled = useUiStore((s) => s.pinEnabled)
  const isUnlocked = useUiStore((s) => s.isUnlocked)
  const autoLock = useUiStore((s) => s.autoLock)
  const unlock = useUiStore((s) => s.unlock)
  const lock = useUiStore((s) => s.lock)
  const language = useUiStore((s) => s.language)

  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const userId = useAuthStore((s) => s.user?.id)

  useEffect(() => {
    initialize()
  }, [initialize])

  // Again after every sign-in, not only when the app opens.
  useEffect(() => {
    if (!isAuthLoading) fetchProfile()
  }, [isAuthLoading, userId, fetchProfile])

  useEffect(() => {
    if (!pinEnabled || autoLock === 'never') return

    const minutes = Number(autoLock)
    let timer: number
    let lastUsed = Date.now()

    function resetTimer() {
      lastUsed = Date.now()
      window.clearTimeout(timer)
      timer = window.setTimeout(() => lock(), minutes * 60 * 1000)
    }

    // Phones stop timers while the app is in the background.
    function checkOnReturn() {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastUsed >= minutes * 60 * 1000) lock()
    }

    const events = ['mousedown', 'touchstart', 'keydown'] as const
    events.forEach((e) => window.addEventListener(e, resetTimer))
    document.addEventListener('visibilitychange', checkOnReturn)
    resetTimer()

    return () => {
      document.removeEventListener('visibilitychange', checkOnReturn)
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, resetTimer))
    }
  }, [pinEnabled, autoLock, lock])

  // Signed out there is nothing to protect, and the PIN would block signing in.
  if (pinEnabled && !isUnlocked && (isAuthLoading || userId)) {
    return <PinGateScreen onUnlock={unlock} />
  }

  return (
    // The key redraws every page when the language changes.
    <BrowserRouter key={language}>
      <Routes>
        <Route path="/" element={<SplashScreen />} />

        <Route path="/onboarding" element={<OnboardingScreen />} />
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/register" element={<RegisterScreen />} />
        <Route path="/forgot-password" element={<ForgotPasswordScreen />} />

        <Route path="/reset-password" element={<ResetPasswordScreen />} />

        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/transactions/search" element={<SearchScreen />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/categories" element={<CategoriesScreen />} />
          <Route path="/settings/accounts" element={<AccountsScreen />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings/export" element={<ExportScreen />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
