import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { ChevronDown, Eye, EyeOff } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { currencySymbol, groupDigits } from '../../lib/formatters'
import { localDigits, toLatinDigits, tr } from '../../lib/i18n'
import { ICON_BUTTON, LABEL } from './styles'

const BOX =
  'flex w-full items-center gap-2.5 rounded-[15px] border bg-card px-3.5 text-textprimary focus-within:border-accent'
const INPUT =
  'h-full min-w-0 flex-1 bg-transparent text-textprimary outline-none placeholder:text-textsecondary'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  icon?: LucideIcon
  end?: ReactNode
}

export function Field({ label, icon: Icon, end, ...input }: FieldProps) {
  return (
    <label className="flex shrink-0 flex-col gap-1.5">
      <span className={LABEL}>{label}</span>
      <span className={`${BOX} h-[52px] border-edge`}>
        {Icon && <Icon size={19} strokeWidth={1.8} className="shrink-0 text-textsecondary" />}
        {/* 16px, or iPhones zoom in on focus. */}
        <input {...input} className={`${INPUT} text-base`} />
        {end}
      </span>
    </label>
  )
}

interface PasswordFieldProps {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  icon: LucideIcon
}

export function PasswordField({ onChange, autoComplete, ...props }: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false)
  return (
    <Field
      {...props}
      type={isVisible ? 'text' : 'password'}
      required
      minLength={autoComplete === 'new-password' ? 6 : undefined}
      autoComplete={autoComplete}
      onChange={(e) => onChange(e.target.value)}
      end={
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            setIsVisible((v) => !v)
          }}
          className={`${ICON_BUTTON} -mr-2.5 text-textsecondary`}
          aria-label={
            isVisible
              ? tr('পাসওয়ার্ড লুকান', 'Hide password')
              : tr('পাসওয়ার্ড দেখান', 'Show password')
          }
        >
          {isVisible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      }
    />
  )
}

const MAX_WHOLE_DIGITS = 9

/** Keeps what can be part of an amount: digits, one point, two decimals, maybe a minus. */
function cleanAmount(text: string, allowNegative: boolean): string {
  const latin = toLatinDigits(text)
  const [whole, ...rest] = latin.replace(/[^\d.]/g, '').split('.')
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, MAX_WHOLE_DIGITS)
  const decimals = rest.length > 0 ? `.${rest.join('').slice(0, 2)}` : ''
  const sign = allowNegative && /^[^\d]*[-−]/.test(latin) ? '-' : ''
  return sign + (digits || (decimals ? '0' : '')) + decimals
}

function showAmount(value: string): string {
  const [whole, decimals] = value.replace('-', '').split('.')
  const text =
    (whole ? groupDigits(Number(whole)) : '') + (decimals === undefined ? '' : `.${decimals}`)
  return (value.startsWith('-') ? '−' : '') + localDigits(text)
}

const countDigits = (text: string) => (text.match(/[\d০-৯.−-]/g) ?? []).length

interface AmountFieldProps {
  label: string
  /** Plain digits, e.g. "1200.5". Empty when nothing is typed. */
  value: string
  onChange: (value: string) => void
  autoFocus?: boolean
  allowNegative?: boolean
}

/** The large money field. It groups the digits while the user types. */
export function AmountField({
  label,
  value,
  onChange,
  autoFocus,
  allowNegative = false,
}: AmountFieldProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  // How many digits stand before the cursor, to put it back after regrouping.
  const caretDigits = useRef<number | null>(null)
  const [, redraw] = useState(0)
  const shown = showAmount(value)

  useLayoutEffect(() => {
    const input = inputRef.current
    if (!input || caretDigits.current === null) return
    let position = 0
    while (position < shown.length && countDigits(shown.slice(0, position)) < caretDigits.current) {
      position++
    }
    caretDigits.current = null
    input.setSelectionRange(position, position)
  })

  return (
    <div className="flex shrink-0 flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className={`${BOX} h-[62px] border-[1.5px] border-accent text-[28px] font-bold`}>
        <span aria-hidden="true">{currencySymbol()}</span>
        <input
          ref={inputRef}
          id={id}
          // Not type="number": that can't show Bengali digits or grouping.
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          value={shown}
          placeholder={localDigits(0)}
          onChange={(e) => {
            const { value: typed, selectionStart } = e.target
            caretDigits.current = countDigits(typed.slice(0, selectionStart ?? typed.length))
            onChange(cleanAmount(typed, allowNegative))
            redraw((n) => n + 1)
          }}
          className={`${INPUT} font-bold`}
        />
      </div>
    </div>
  )
}

interface PickButtonProps {
  label: string
  value: string
  icon: LucideIcon
  onClick: () => void
  isActive?: boolean
}

/** Looks like a field, and opens a sheet to choose from. */
export function PickButton({ label, value, icon: Icon, onClick, isActive = false }: PickButtonProps) {
  return (
    <div className="flex min-w-0 shrink-0 flex-col gap-1.5">
      <span className={LABEL}>{label}</span>
      <button
        type="button"
        onClick={onClick}
        aria-label={`${label}: ${value}`}
        className={`flex min-h-[52px] w-full items-center gap-2 rounded-[15px] border bg-card px-3 text-left text-[15px] text-textprimary ${
          isActive ? 'border-accent' : 'border-edge'
        }`}
      >
        <Icon size={19} strokeWidth={1.8} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate">{value}</span>
        <ChevronDown size={17} className="shrink-0 text-textsecondary" />
      </button>
    </div>
  )
}
