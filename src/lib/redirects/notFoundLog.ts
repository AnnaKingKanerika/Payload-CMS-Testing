/**
 * Tools → 404 Log (src/collections/NotFoundLog.ts): which "page not found" visits are recorded, and
 * the write itself (one row per address, hits + 1 on every visit, never a row per visit).
 */

/** Longest address kept; longer ones are junk (scanners), not logged. */
export const MAX_PATH = 500
/** Longest referrer kept (cut to this). */
export const MAX_REFERRER = 500
/** Most different addresses kept: once full, known addresses still count, new ones are not added. */
export const MAX_ROWS = 5000

/** The app's own paths and what bots probe for on every site (WordPress, PHP, config files). */
const IGNORED_PATH =
  /^\/(_next|api|next|admin|kc-live|form-preview|youtube-feed-preview|wp-admin|wp-login|wp-includes|wp-json|wp-content|xmlrpc|cgi-bin|phpmyadmin|pma|vendor|\.well-known|\.git|\.env|\.aws|\.vscode|feed|autodiscover|owa|ecp|remote|actuator|boaform|HNAP1)(\/|$|\.)/i

/** A file (anything with an extension: .php .env .js .map .png …): website pages never have one. */
const FILE_LIKE = /\.[a-z0-9]{1,8}\/?$/i

/** Crawlers, uptime checks and scripts (most never run the page's script that logs anyway). */
const BOT_UA = /bot|crawl|spider|slurp|scan|curl|wget|python|java\/|go-http|httpclient|okhttp|axios|node-fetch|headless|lighthouse|pingdom|uptime|monitor|preview|facebookexternalhit|embedly|whatsapp/i

/** The address to log, or null when this visit is not logged. */
export function loggablePath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  let path = raw.trim().split(/[?#]/)[0]
  if (!path.startsWith('/') || path.startsWith('//') || path.length > MAX_PATH) return null
  path = path.replace(/\/{2,}/g, '/')
  if (path.includes('..') || IGNORED_PATH.test(path) || FILE_LIKE.test(path)) return null
  // Control characters or a "<script": a probe, not a lost visitor.
  if (/[\u0000-\u001f<>"'`{}|\\^]/.test(safeDecode(path))) return null
  return path
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export const isBot = (userAgent: string | null | undefined) => !userAgent || BOT_UA.test(userAgent)

/** The referrer as kept: http(s) only, no fragment, cut to MAX_REFERRER. Empty: null. */
export function cleanReferrer(raw: unknown): string | null {
  if (typeof raw !== 'string' || !/^https?:\/\//i.test(raw.trim())) return null
  return raw.trim().split('#')[0].slice(0, MAX_REFERRER) || null
}

type Pool = { query: (q: string, v: unknown[]) => Promise<{ rowCount?: number | null }> }

/**
 * One visit: hits + 1 and Last seen = now (atomic SQL, never read-then-write); a new address gets a
 * row while the log holds fewer than MAX_ROWS. Written directly, without Payload hooks, so a 404
 * never clears the site cache. The table is the collection's (not_found_log, unique path).
 */
export async function recordNotFound(pool: Pool, path: string, referrer: string | null): Promise<void> {
  const updated = await pool.query(
    'update not_found_log set hits = coalesce(hits, 0) + 1, last_seen = now(), updated_at = now(), referrer = coalesce($2, referrer) where path = $1',
    [path, referrer],
  )
  if (updated.rowCount) return
  await pool.query(
    `insert into not_found_log (path, referrer, hits, first_seen, last_seen, updated_at, created_at)
     select $1, $2, 1, now(), now(), now(), now() where (select count(*) from not_found_log) < $3
     on conflict (path) do update set hits = coalesce(not_found_log.hits, 0) + 1, last_seen = now(), updated_at = now(), referrer = coalesce(excluded.referrer, not_found_log.referrer)`,
    [path, referrer, MAX_ROWS],
  )
}
