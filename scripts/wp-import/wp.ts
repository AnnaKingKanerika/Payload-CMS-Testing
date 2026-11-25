/**
 * Read-only client for the kanerika.com WordPress REST API.
 * Only GET requests: this module cannot change anything on WordPress.
 * Credentials come from wp-exports/mcp.json (git-ignored) and are never printed.
 */
import fs from 'node:fs'
import path from 'node:path'

type Creds = { url: string; user: string; password: string }

const loadCreds = (): Creds => {
  const file = path.resolve('wp-exports/mcp.json')
  const json = JSON.parse(fs.readFileSync(file, 'utf8')) as { wordpress: { env: Record<string, string> } }[]
  const env = json[0].wordpress.env
  return { url: env.WP_API_URL.replace(/\/$/, ''), user: env.WP_API_USERNAME, password: env.WP_API_PASSWORD }
}

const creds = loadCreds()
const auth = 'Basic ' + Buffer.from(`${creds.user}:${creds.password}`).toString('base64')

export const WP_URL = creds.url

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** GET with retries (429 / 5xx / network), returning the parsed body and total-pages header. */
export async function wpGet<T = unknown>(pathAndQuery: string): Promise<{ body: T; totalPages: number; total: number }> {
  const url = pathAndQuery.startsWith('http') ? pathAndQuery : `${creds.url}${pathAndQuery}`
  let lastError: unknown
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { method: 'GET', headers: { Authorization: auth, Accept: 'application/json' } })
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`)
      const body = (await res.json()) as T
      if (!res.ok) {
        const msg = (body as { message?: string })?.message ?? `HTTP ${res.status}`
        throw Object.assign(new Error(`${msg} (${pathAndQuery.split('?')[0]})`), { fatal: true })
      }
      return {
        body,
        totalPages: Number(res.headers.get('x-wp-totalpages') ?? 1),
        total: Number(res.headers.get('x-wp-total') ?? 0),
      }
    } catch (e) {
      lastError = e
      if ((e as { fatal?: boolean }).fatal) throw e
      await sleep(1000 * 2 ** attempt)
    }
  }
  throw lastError
}

/** Every item of a collection endpoint, 100 per page, a few pages at a time. */
export async function wpGetAll<T>(endpoint: string, query: Record<string, string> = {}, onPage?: (n: number, of: number) => void): Promise<T[]> {
  // Sort by ID: a stable order, so no item moves between pages while we read them
  // (sorting by date let posts with equal dates appear twice and others be skipped).
  const qs = (page: number) =>
    new URLSearchParams({ per_page: '100', page: String(page), orderby: 'id', order: 'asc', ...query }).toString()
  const first = await wpGet<T[]>(`/wp-json/wp/v2/${endpoint}?${qs(1)}`)
  const out: T[] = [...first.body]
  onPage?.(1, first.totalPages)
  const pages = Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => i + 2)
  const CONCURRENCY = 3
  for (let i = 0; i < pages.length; i += CONCURRENCY) {
    const batch = await Promise.all(pages.slice(i, i + CONCURRENCY).map((p) => wpGet<T[]>(`/wp-json/wp/v2/${endpoint}?${qs(p)}`)))
    for (const b of batch) out.push(...b.body)
    onPage?.(Math.min(first.totalPages, i + 1 + CONCURRENCY), first.totalPages)
  }
  // Safety net: keep each item once and fail loudly if WordPress reported more than we got.
  const unique = [...new Map(out.map((item) => [(item as { id: number }).id, item])).values()]
  if (first.total && unique.length < first.total) {
    throw new Error(`${endpoint}: WordPress reports ${first.total} items but only ${unique.length} were read. Run again.`)
  }
  return unique
}
