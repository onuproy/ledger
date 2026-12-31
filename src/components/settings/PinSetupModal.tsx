import { useState } from 'react'
import { hashPin } from '../../lib/pin'
import { tr } from '../../lib/i18n'
import { useUiStore } from '../../store/uiStore'
import { Sheet } from '../ui/Sheet'
import { PIN_LENGTH, PinPad } from './PinPad'

interface PinSetupModalProps {
  onClose: () => void
  onSaved: () => void
}

export function PinSetupModal({ onClose, onSaved }: PinSetupModalProps) {
  // Set once the PIN has been typed the first time.
  const [firstPin, setFirstPin] = useState<string | null>(null)
  const [digits, setDigits] = useState('')
  const [error, setError] = useState<string | null>(null)
  const setPin = useUiStore((s) => s.setPin)

  async function handleChange(next: string) {
    setError(null)
    setDigits(next)
    if (next.length < PIN_LENGTH) return

    if (firstPin === null) {
      setFirstPin(next)
      setDigits('')
      return
    }
    if (next !== firstPin) {
      setError(tr('দুইবার এক হয়নি, আবার দিন', "The PINs didn't match, try again"))
      setFirstPin(null)
      setDigits('')
      return
    }

    setPin(await hashPin(next))
    onSaved()
    onClose()
  }

  return (
    <Sheet
      title={
        firstPin === null
          ? tr('৪ সংখ্যার পিন দিন', 'Set a 4-digit PIN')
          : tr('একই পিন আবার দিন', 'Type the PIN again')
      }
      onClose={onClose}
    >
      <p
        role={error ? 'alert' : undefined}
        className={`text-center text-sm ${error ? 'font-medium text-expense' : 'text-textsecondary'}`}
      >
        {error ??
          (firstPin === null
            ? tr('অ্যাপ খুলতে এই পিন লাগবে', "You'll type it to open Takakori")
            : tr('ঠিক আছে কি না মিলিয়ে নিচ্ছি', 'To make sure it is right'))}
      </p>
      <PinPad value={digits} onChange={handleChange} onSheet />
    </Sheet>
  )
}
