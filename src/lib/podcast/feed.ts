/**
 * Podcast Episodes (Tools → Podcast Episodes): every episode of a podcast, read from its public RSS
 * feed (the feed Spotify, Apple Podcasts and the others publish from), on the server and cached.
 * No account or key needed. Each episode has its title, date, cover, length, description and audio,
 * so the website can list them all and play them in place.
 * Results are cached for the feed's "Refresh every" hours (Next.js data cache), and cleared when the
 * feed is saved (tag podcast-feed:<id>).
 */
import { unstable_cache } from 'next/cache'

export type PodcastEpisode = {
  id: string
  title: string
  description: string
  publishedAt: string
  /** Seconds. */
  duration: number
  image: string
  audio: string
  link: string
}

export type PodcastShow = { title: string; image: string }

export type PodcastResult = { episodes: PodcastEpisode[]; show?: PodcastShow; error?: string }

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; KanerikaCMS/1.0)' }

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')

/** <name …>text</name> (the first), decoded. RSS feeds write "<title >": spaces are allowed. */
const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1]).trim() : ''
}
/** An attribute of the first <name …> tag; feeds use both quote styles. */
const attr = (xml: string, name: string, attribute: string) => {
  const m = xml.match(new RegExp(`<${name}\\s[^>]*?\\b${attribute}\\s*=\\s*(["'])([^"']*)\\1`))
  return m ? decode(m[2]).trim() : ''
}
/** "1178", "19:38" or "1:02:05" → seconds. */
const seconds = (v: string) => {
  if (!v) return 0
  if (/^\d+$/.test(v)) return Number(v)
  return v.split(':').reduce((t, p) => t * 60 + (Number(p) || 0), 0)
}
const plain = (html: string) =>
  decode(html)
    .replace(/<\s*br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export function parsePodcastRss(xml: string): PodcastResult {
  const head = xml.split(/<item[\s>]/)[0] ?? ''
  const show: PodcastShow = { title: tag(head, 'title'), image: attr(head, 'itunes:image', 'href') || tag(tag(head, 'image'), 'url') }
  const episodes: PodcastEpisode[] = []
  for (const chunk of xml.split(/<item[\s>]/).slice(1)) {
    const item = chunk.split(/<\/item>/)[0]
    const audio = attr(item, 'enclosure', 'url')
    const title = tag(item, 'title')
    if (!title || !audio) continue
    const date = new Date(tag(item, 'pubDate'))
    episodes.push({
      id: tag(item, 'guid') || audio,
      title,
      // The start only: cards show a line or two, and the cache stays small.
      description: plain(tag(item, 'description') || tag(item, 'itunes:summary')).slice(0, 400),
      publishedAt: Number.isNaN(date.getTime()) ? '' : date.toISOString(),
      duration: seconds(tag(item, 'itunes:duration')),
      image: attr(item, 'itunes:image', 'href') || show.image,
      audio,
      link: tag(item, 'link'),
    })
  }
  episodes.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
  return { episodes, show }
}

async function fromRss(url: string): Promise<PodcastResult> {
  const res = await fetch(url, { headers: UA, redirect: 'follow', cache: 'no-store' }).catch((e: Error) => ({ ok: false, status: 0, statusText: e.message }) as const)
  if (!res.ok) return { episodes: [], error: `The podcast feed could not be read (${'status' in res ? res.status : ''} ${res.statusText}).` }
  const xml = await (res as Response).text()
  const r = parsePodcastRss(xml)
  return r.episodes.length ? r : { ...r, error: 'The podcast feed has no episodes (is it the RSS feed link?).' }
}

export type PodcastQuery = { feedId: number | string; url: string; maxEpisodes: number; cacheHours: number }

class FeedFailed extends Error {
  constructor(public result: PodcastResult) {
    super(result.error ?? 'No episodes')
  }
}

/** The feed's episodes, newest first, cached for cacheHours (cleared when the feed is saved). */
export async function getPodcastEpisodes(q: PodcastQuery): Promise<PodcastResult> {
  const max = Math.max(1, Math.min(2000, q.maxEpisodes || 500))
  const load = async (): Promise<PodcastResult> => {
    const r = await fromRss(q.url)
    return { ...r, episodes: r.episodes.slice(0, max) }
  }
  // A failed read is not cached, so the next visitor tries again.
  const cached = async () => {
    const r = await load()
    if (!r.episodes.length) throw new FeedFailed(r)
    return r
  }
  try {
    return await unstable_cache(cached, ['podcast-feed', String(q.feedId), q.url, String(max)], {
      revalidate: Math.max(1, q.cacheHours || 6) * 3600,
      tags: [`podcast-feed:${q.feedId}`, 'feeds'],
    })()
  } catch (e) {
    if (e instanceof FeedFailed) return e.result
    // Outside Next.js (scripts): no cache.
    return load()
  }
}
