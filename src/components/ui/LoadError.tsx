import { CloudOff } from 'lucide-react'
import { tr } from '../../lib/i18n'
import { EmptyState } from './EmptyState'
import { SOFT_BUTTON } from './styles'

interface LoadErrorProps {
  title: string
  onRetry: () => void
}

/** Shown in place of empty data when a load fails. */
export function LoadError({ title, onRetry }: LoadErrorProps) {
  return (
    <EmptyState
      role="alert"
      icon={CloudOff}
      title={title}
      message={tr(
        'ইন্টারনেট আছে কি না দেখে আবার চেষ্টা করুন। আপনার ডাটা ঠিক আছে।',
        'Check your internet and try again. Your data is safe.'
      )}
    >
      <button type="button" onClick={onRetry} className={SOFT_BUTTON}>
        {tr('আবার চেষ্টা করুন', 'Try again')}
      </button>
    </EmptyState>
  )
}
