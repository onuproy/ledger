import type { TransactionType, TransactionWithCategory } from '../types'

export const TRANSFER_NAME = 'Transfer'

/**
 * Transfers are stored as an expense plus an income of the same amount. They
 * move money between the user's own accounts, so totals must leave them out.
 */
export function isTransfer(t: TransactionWithCategory): boolean {
  return t.category?.name === TRANSFER_NAME && t.note === TRANSFER_NAME
}

/**
 * The other half of a transfer. Null when it can't be told apart with
 * certainty, e.g. two transfers of the same amount in the same minute.
 */
export function findTransferPartner(
  transactions: TransactionWithCategory[],
  t: TransactionWithCategory
): TransactionWithCategory | null {
  if (!isTransfer(t)) return null
  const sameTransfer = transactions.filter(
    (o) =>
      isTransfer(o) &&
      o.amount === t.amount &&
      o.time === t.time &&
      o.date.slice(0, 10) === t.date.slice(0, 10)
  )
  const partners = sameTransfer.filter((o) => o.type !== t.type)
  const isUnique = partners.length === 1 && sameTransfer.length === 2
  return isUnique && partners[0].account_id !== t.account_id ? partners[0] : null
}

export interface CategoryTotal {
  key: string
  name: string
  icon: string
  color: string
  type: TransactionType
  amount: number
}

export interface CategoryGroup extends CategoryTotal {
  items: TransactionWithCategory[]
}

export interface DayGroup {
  date: string
  income: number
  expense: number
  categories: CategoryGroup[]
}

export function categoryKey(t: TransactionWithCategory): string {
  return `${t.type}:${t.category_id ?? 'none'}`
}

export function sumByType(transactions: TransactionWithCategory[], type: TransactionType): number {
  return transactions.reduce(
    (sum, t) => (t.type === type && !isTransfer(t) ? sum + t.amount : sum),
    0
  )
}

/** Groups by category, largest total first. */
export function groupByCategoryKey(transactions: TransactionWithCategory[]): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>()

  for (const t of transactions) {
    const key = categoryKey(t)
    const group = groups.get(key)
    if (group) {
      group.amount += t.amount
      group.items.push(t)
    } else {
      groups.set(key, {
        key,
        name: t.category?.name ?? 'Uncategorized',
        icon: t.category?.icon ?? '💰',
        color: t.category?.color ?? '#94a3b8',
        type: t.type,
        amount: t.amount,
        items: [t],
      })
    }
  }

  return Array.from(groups.values()).sort((a, b) => b.amount - a.amount)
}

/** Groups by day (newest first), then by category within each day. */
export function groupByDayAndCategory(transactions: TransactionWithCategory[]): DayGroup[] {
  const days = new Map<string, TransactionWithCategory[]>()
  for (const t of transactions) {
    const date = t.date.slice(0, 10)
    const day = days.get(date)
    if (day) day.push(t)
    else days.set(date, [t])
  }

  return Array.from(days.entries())
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, items]) => ({
      date,
      income: sumByType(items, 'income'),
      expense: sumByType(items, 'expense'),
      categories: groupByCategoryKey(items),
    }))
}
