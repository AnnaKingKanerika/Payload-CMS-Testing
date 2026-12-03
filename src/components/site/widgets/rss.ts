/**
 * RSS / Atom feed reader for the RSS widget: one GET with a 5 s timeout, results kept in memory
 * for 30 minutes per address (errors for 5). No cookies are sent; nothing about visitors is.
 */
export type FeedItem = { title: string; link: string; date: Date | null; summary: string }

const TTL = 30 * 60_000
const ERROR_TTL = 5 * 60_000
const cache = new Map<string, { at: number; ttl: number; items: FeedItem[] }>()

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')

const strip = (s: string) => decode(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const tag = (xml: string, name: string) => xml.match(new RegExp(String.raw`<${name}\b[^>]*>([\s\S]*?)</${name}>`, 'i'))?.[1] ?? ''

/** Only public http(s) addresses (not this server or a private network). */
export function isPublicFeedURL(raw: string): boolean {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    const h = u.hostname.toLowerCase()
    return !(
      h === 'localhost' ||
      h.endsWith('.local') ||
      h.endsWith('.internal') ||
      /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
      h === '[::1]'
    )
  } catch {
    return false
  }
}

export function parseFeed(xml: string): FeedItem[] {
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? []
  return items
    .map((it) => {
      const atomLink = it.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i)?.[1]
      const link = strip(tag(it, 'link')) || atomLink || ''
      const date = tag(it, 'pubDate') || tag(it, 'published') || tag(it, 'updated') || tag(it, 'dc:date')
      const d = date ? new Date(strip(date)) : null
      const summary = strip(tag(it, 'description') || tag(it, 'summary') || tag(it, 'content'))
      return {
        title: strip(tag(it, 'title')) || link,
        link,
        date: d && !Number.isNaN(d.getTime()) ? d : null,
        summary: summary.length > 220 ? `${summary.slice(0, 217).trimEnd()}…` : summary,
      }
    })
    .filter((i) => /^https?:\/\//.test(i.link))
}

export async function readFeed(url: string): Promise<FeedItem[]> {
  const key = url.trim()
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < hit.ttl) return hit.items
  if (!isPublicFeedURL(key)) return []
  try {
    const res = await fetch(key, {
      method: 'GET',
      headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml', 'User-Agent': 'Mozilla/5.0 (Kanerika website RSS widget)' },
      signal: AbortSignal.timeout(5000),
      // Not no-store: that would stop the page holding the widget from being cached.
      next: { revalidate: 3600 },
      redirect: 'follow',
    })
    if (!res.ok) throw new Error(String(res.status))
    const items = parseFeed((await res.text()).slice(0, 2_000_000))
    cache.set(key, { at: Date.now(), ttl: TTL, items })
    return items
  } catch {
    cache.set(key, { at: Date.now(), ttl: ERROR_TTL, items: hit?.items ?? [] })
    return hit?.items ?? []
  }
}
