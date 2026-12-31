import { useRef, useState } from 'react'
import type { TouchEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconTile } from '../../components/ui/IconTile'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { PRIMARY_BUTTON } from '../../components/ui/styles'
import { tr } from '../../lib/i18n'

interface Slide {
  title: string
  text: string
  /** The rows of the example card. */
  rows: { icon: string; color: string; name: string; percent: number; barClass?: string }[]
}

function getSlides(): Slide[] {
  return [
    {
      title: tr('কোথায় কত খরচ, এক নজরে', 'See where your money goes'),
      text: tr(
        'প্রতিটা ক্যাটাগরির খরচ আলাদা করে দেখুন, এক দিনের বা পুরো মাসের।',
        'Every category on its own, for one day or the whole month.'
      ),
      rows: [
        { icon: '🏠', color: '#a855f7', name: tr('বাসা', 'Housing'), percent: 100 },
        { icon: '🛒', color: '#22c55e', name: tr('বাজার', 'Groceries'), percent: 58 },
        { icon: '🍔', color: '#f59e0b', name: tr('খাবার', 'Food'), percent: 40 },
        { icon: '🚗', color: '#3b82f6', name: tr('যাতায়াত', 'Transport'), percent: 18 },
      ],
    },
    {
      title: tr('বাজেট শেষ হওয়ার আগেই জানুন', 'Know before a budget runs out'),
      text: tr(
        'কোন খাতে কত রাখবেন ঠিক করুন। শেষের দিকে গেলে হোমেই দেখাবে।',
        'Set how much to spend on each category. Home warns you when one is almost used.'
      ),
      rows: [
        {
          icon: '🛍️',
          color: '#ec4899',
          name: tr('কেনাকাটা', 'Shopping'),
          percent: 100,
          barClass: 'bg-expense-bar',
        },
        {
          icon: '🍔',
          color: '#f59e0b',
          name: tr('খাবার', 'Food'),
          percent: 86,
          barClass: 'bg-warn-bar',
        },
        { icon: '💡', color: '#f97316', name: tr('বিল', 'Bills'), percent: 45 },
      ],
    },
    {
      title: tr('একটু একটু করে জমান', 'Save up, bit by bit'),
      text: tr(
        'যা কিনতে বা করতে চান, তার জন্য লক্ষ্য ঠিক করুন আর কত বাকি দেখুন।',
        'Set a goal for what you want and see how far you still have to go.'
      ),
      rows: [
        { icon: '💻', color: '#6366f1', name: tr('নতুন ল্যাপটপ', 'New laptop'), percent: 38 },
        { icon: '✈️', color: '#14b8a6', name: tr('কক্সবাজার ভ্রমণ', 'Holiday trip'), percent: 72 },
        {
          icon: '🎁',
          color: '#ec4899',
          name: tr('ঈদের উপহার', 'Gifts'),
          percent: 100,
          barClass: 'bg-income-bar',
        },
      ],
    },
  ]
}

const SWIPE_THRESHOLD = 50

export function OnboardingScreen() {
  const slides = getSlides()
  const [index, setIndex] = useState(0)
  const navigate = useNavigate()
  const touchStartX = useRef<number | null>(null)
  const isLast = index === slides.length - 1
  const slide = slides[index]

  function goNext() {
    if (isLast) navigate('/login')
    else setIndex(index + 1)
  }

  function handleTouchEnd(e: TouchEvent) {
    if (touchStartX.current === null) return
    const delta = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (delta < -SWIPE_THRESHOLD && !isLast) setIndex(index + 1)
    else if (delta > SWIPE_THRESHOLD && index > 0) setIndex(index - 1)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[430px] flex-col bg-surface px-6 pb-7 pt-3 text-textprimary">
      <button
        type="button"
        onClick={() => navigate('/login')}
        className="min-h-[44px] self-end px-1.5 text-sm font-semibold text-accent"
      >
        {tr('বাদ দিন', 'Skip')}
      </button>

      <div
        className="flex flex-1 flex-col justify-center gap-6"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX
        }}
        onTouchEnd={handleTouchEnd}
      >
        <div
          aria-hidden="true"
          className="panel flex min-h-[262px] flex-col justify-center gap-3.5 p-[18px]"
        >
          {slide.rows.map((row) => (
            <div key={row.icon} className="flex items-center gap-3">
              <IconTile icon={row.icon} color={row.color} size={40} />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
                {row.name}
                <ProgressBar percentage={row.percent} className={row.barClass} />
              </span>
            </div>
          ))}
        </div>
        <div aria-live="polite" className="min-h-[122px] text-center">
          <h1 className="mb-2 text-[25px] font-bold leading-tight">{slide.title}</h1>
          <p className="text-[15px] text-textsecondary">{slide.text}</p>
        </div>
        <div aria-hidden="true" className="flex justify-center gap-[7px]">
          {slides.map((s, i) => (
            <span
              key={s.title}
              className={`h-[7px] rounded-full transition-all ${
                i === index ? 'w-[22px] bg-accent' : 'w-[7px] bg-track'
              }`}
            />
          ))}
        </div>
      </div>

      <button type="button" onClick={goNext} className={`${PRIMARY_BUTTON} mt-6`}>
        {isLast ? tr('শুরু করুন', 'Get started') : tr('পরে যান', 'Next')}
      </button>
    </main>
  )
}
