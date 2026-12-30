/** Supabase returns at most 1000 rows per request, so larger reads are fetched page by page. */
const PAGE_SIZE = 1000

/**
 * Runs `getPage` until every row is read. The query must have a stable order
 * (end it with a unique column such as `id`). Returns null if any page fails,
 * so callers never total up a partial result.
 */
export async function fetchAllRows<T>(
  getPage: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>
): Promise<T[] | null> {
  const rows: T[] = []

  for (;;) {
    const { data, error } = await getPage(rows.length, rows.length + PAGE_SIZE - 1)
    if (error || !data) return null

    const page = data as T[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}
