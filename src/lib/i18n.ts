import { useUiStore } from '../store/uiStore'

/** The text in the language chosen in settings. The app is redrawn when that changes. */
export function tr(bn: string, en: string): string {
  return useUiStore.getState().language === 'bn' ? bn : en
}

const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯'

/** Writes the digits in the chosen language's script. */
export function localDigits(value: string | number): string {
  const text = String(value)
  return tr(
    text.replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]),
    text
  )
}

/** Turns Bengali digits into 0-9, so what was typed can be read as a number. */
export function toLatinDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => String(BENGALI_DIGITS.indexOf(d)))
}

// Names that the app itself gives. They are saved in English in every account.
const BUILT_IN_NAMES: Record<string, string> = {
  Food: 'খাবার',
  Transport: 'যাতায়াত',
  Housing: 'বাসা',
  Healthcare: 'চিকিৎসা',
  Entertainment: 'বিনোদন',
  Shopping: 'কেনাকাটা',
  Education: 'পড়াশোনা',
  Bills: 'বিল',
  Travel: 'ভ্রমণ',
  Others: 'অন্যান্য',
  Salary: 'বেতন',
  Freelance: 'ফ্রিল্যান্স',
  Investment: 'বিনিয়োগ',
  Gift: 'উপহার',
  Business: 'ব্যবসা',
  Transfer: 'ট্রান্সফার',
  Savings: 'সঞ্চয়',
  Cash: 'ক্যাশ',
  Bank: 'ব্যাংক',
}

/** The Bengali name of a category or account that the app made, if it is one. */
export function builtInBengaliName(name: string): string | undefined {
  return BUILT_IN_NAMES[name]
}

/** A category's or account's name as shown. Names the user made up stay as they are. */
export function displayName(name: string | null | undefined): string {
  if (!name) return tr('ক্যাটাগরি নেই', 'Uncategorized')
  return tr(BUILT_IN_NAMES[name] ?? name, name)
}

export function accountTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    cash: tr('ক্যাশ', 'Cash'),
    bank: tr('ব্যাংক', 'Bank'),
    card: tr('কার্ড', 'Card'),
    wallet: tr('ওয়ালেট', 'Wallet'),
  }
  return labels[type] ?? type
}

const ERRORS: Record<string, string> = {
  'Invalid login credentials': 'ইমেইল বা পাসওয়ার্ড ঠিক নেই',
  'Email not confirmed': 'আগে ইমেইলে পাঠানো লিংকে চাপ দিয়ে অ্যাকাউন্ট চালু করুন',
  'User already registered': 'এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে',
  'New password should be different from the old password.': 'আগের পাসওয়ার্ড থেকে আলাদা একটা দিন',
  'Not signed in': 'আপনি লগইন করা নেই। আবার ঢুকুন।',
  'Choose two different accounts': 'দুইটা আলাদা অ্যাকাউন্ট বাছুন',
  "Default categories can't be deleted": 'এই ক্যাটাগরি মোছা যায় না',
  "Couldn't sign out. Check your internet and try again.":
    'সাইন আউট হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।',
}

function bengaliError(message: string): string {
  if (/rate limit|security purposes/i.test(message)) return 'একটু পরে আবার চেষ্টা করুন'
  if (/password should|weak password/i.test(message)) return 'আরও শক্ত একটা পাসওয়ার্ড দিন'
  if (/email.*invalid|validate email/i.test(message)) return 'ইমেইলটা ঠিক করে লিখুন'
  return 'কাজটা হয়নি। আবার চেষ্টা করুন।'
}

/** An error from the server or a store, in words the user can act on. */
export function errorText(message: string): string {
  if (/failed to fetch|load failed|networkerror/i.test(message)) {
    return tr(
      'ইন্টারনেট নেই। দেখে আবার চেষ্টা করুন।',
      "You're offline. Check your internet and try again."
    )
  }
  return tr(ERRORS[message] ?? bengaliError(message), message)
}
