export const PRIMARY_BUTTON =
  'flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[17px] bg-btn px-4 text-base font-semibold text-white disabled:opacity-60'

const SOFT =
  'flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-3 text-[15px] font-semibold disabled:opacity-60'
export const SOFT_BUTTON = `${SOFT} bg-tint text-accent`
export const SOFT_DANGER_BUTTON = `${SOFT} bg-expense-tint text-expense`

/** The quiet red button under a form's save button. */
export const DELETE_BUTTON =
  'mt-1.5 min-h-[48px] w-full text-[15px] font-semibold text-expense disabled:opacity-60'

/** A 44px square button that holds only an icon. */
export const ICON_BUTTON = 'flex h-11 w-11 shrink-0 items-center justify-center'

export const LABEL = 'text-[13px] text-textsecondary'

/** Shrinks an amount that would not fit on one line. `room` is the CSS width it has. */
export function fitAmount(value: string, maxSize: number, room: string) {
  return { fontSize: `clamp(11px, calc((${room}) / ${value.length * 0.58}), ${maxSize}px)` }
}
