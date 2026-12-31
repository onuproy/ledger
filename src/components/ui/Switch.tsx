interface SwitchProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function Switch({ label, checked, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="flex h-11 w-[50px] shrink-0 items-center"
    >
      <span
        className={`block h-[29px] w-[50px] rounded-full p-[3px] transition-colors ${
          checked ? 'bg-accent' : 'bg-[#8b93ad]'
        }`}
      >
        <span
          className={`block h-[23px] w-[23px] rounded-full bg-white transition-transform ${
            checked ? 'translate-x-[21px]' : ''
          }`}
        />
      </span>
    </button>
  )
}
