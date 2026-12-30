import { Sheet } from '../ui/Sheet'

interface PrivacyPolicyModalProps {
  onClose: () => void
}

export function PrivacyPolicyModal({ onClose }: PrivacyPolicyModalProps) {
  return (
    <Sheet title="Privacy Policy" onClose={onClose}>
      <p className="text-sm leading-relaxed text-textsecondary">
        Ledger does not sell your data. All financial data is stored securely in your
        personal account. We use Supabase for secure authentication and data storage. Your
        data is only accessible by you.
        <br />
        <br />
        Contact: anupme01@gmail.com
      </p>
    </Sheet>
  )
}
