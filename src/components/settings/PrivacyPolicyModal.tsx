import { tr } from '../../lib/i18n'
import { Sheet } from '../ui/Sheet'

interface PrivacyPolicyModalProps {
  onClose: () => void
}

export function PrivacyPolicyModal({ onClose }: PrivacyPolicyModalProps) {
  return (
    <Sheet title={tr('গোপনীয়তা', 'Privacy')} onClose={onClose}>
      <p className="text-[15px] leading-relaxed text-textsecondary">
        {tr(
          'টাকাকড়ি আপনার তথ্য কারও কাছে বিক্রি করে না। আপনার সব হিসাব আপনার নিজের অ্যাকাউন্টে নিরাপদে জমা থাকে, আর শুধু আপনিই তা দেখতে পারেন। লগইন ও তথ্য রাখার জন্য আমরা Supabase ব্যবহার করি।',
          'Takakori does not sell your data. All financial data is stored securely in your personal account, and only you can see it. We use Supabase for sign-in and data storage.'
        )}
      </p>
      <p className="text-[15px] text-textsecondary">
        {tr('যোগাযোগ', 'Contact')}: anupme01@gmail.com
      </p>
    </Sheet>
  )
}
