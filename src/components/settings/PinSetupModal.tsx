import { useState } from 'react'
import { Delete } from 'lucide-react'
import { useUiStore } from '../../store/uiStore'
import { hashPin } from '../../lib/pin'
import { Sheet } from '../ui/Sheet'

interface PinSetupModalProps {
  onClose: () => void
  onSaved: () => void
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']

export function PinSetupModal({ onClose, onSaved }: PinSetupModalProps) {
  const [stage, setStage] = useState<'enter' | 'confirm'>('enter')
  const [firstPin, setFirstPin] = useState('')
  const [digits, setDigits] = useState('')
  const [error, setError] = useState<string | null>(null)
  const setPin = useUiStore((s) => s.setPin)

  async function handleKey(key: string) {
    if (key === 'del') {
      setDigits((d) => d.slice(0, -1))
      return
    }
    if (key === '') return

    setError(null)
    const next = (digits + key).slice(0, 4)
    setDigits(next)

    if (next.length !== 4) return

    if (stage === 'enter') {
      setFirstPin(next)
      setDigits('')
      setStage('confirm')
      return
    }

    if (next !== firstPin) {
      setError("PINs didn't match — try again")
      setFirstPin('')
      setDigits('')
      setStage('enter')
      return
    }

    const hash = await hashPin(next)
    setPin(hash)
    onSaved()
    onClose()
  }

  return (
    <Sheet
      title={stage === 'enter' ? 'Set a 4-digit PIN' : 'Confirm your PIN'}
      onClose={onClose}
    >
      <div className="mb-5 flex flex-col items-center gap-3 text-center">
        <p
          role={error ? 'alert' : undefined}
          className={`text-sm ${error ? 'font-medium text-expense' : 'text-textsecondary'}`}
        >
          {error ?? (stage === 'enter' ? "You'll type it to open Ledger" : 'Type the same PIN again')}
        </p>
        <div className="flex gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-3 w-3 rounded-full ${
                i < digits.length ? 'bg-accent' : 'bg-border'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((key, i) =>
          key === '' ? (
            <div key={i} />
          ) : (
            <button
              key={i}
              onClick={() => handleKey(key)}
              aria-label={key === 'del' ? 'Delete last digit' : undefined}
              className="flex h-14 items-center justify-center rounded-full bg-surface text-lg font-medium text-textprimary"
            >
              {key === 'del' ? <Delete size={20} /> : key}
            </button>
          )
        )}
      </div>
    </Sheet>
  )
}
