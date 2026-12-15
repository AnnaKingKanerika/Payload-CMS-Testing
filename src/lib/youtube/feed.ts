/**
 * YouTube Feeds (Tools → YouTube Playlists), like Smash Balloon's Feeds for YouTube: the videos of a
 * playlist or a channel, read on the server and cached.
 *
 * Two ways to read them, the same as the WordPress plugin yt-playlist-manager:
 * - YouTube's public RSS feed (no key): the 15 newest videos of the playlist or channel;
 * - the YouTube Data API, when YOUTUBE_API_KEY is set (Vercel → Environment Variables): the whole
 *   playlist or channel, up to the feed's "Most videos" (and channel name + subscriber count).
 * Results are cached for the feed's "Refresh every" hours (Next.js data cache), and cleared when the
 * feed is saved (tag youtube-feed:<id>).
 */
import { unstable_cache } from 'next/cache'

export type FeedVideo = {
  id: string
  title: string
  description: string
  publishedAt: string
  thumbnail: string
}

export type FeedSource = { type: 'playlist' | 'channel'; id: string }

export type FeedChannel = { title: string; url: string; subscribers?: number | null }

export type FeedResult = { videos: FeedVideo[]; channel?: FeedChannel; error?: string; source: 'api' | 'rss' }

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; KanerikaCMS/1.0)' }

/**
 * A playlist or channel from what an editor pastes: a playlist link (…?list=PL…), a playlist ID,
 * a channel link (/channel/UC…), a channel ID (UC…) or a handle (@kanerika, youtube.com/@kanerika).
 * Handles are kept as "@name" and turned into a channel ID by resolveSource.
 */
export function parseSource(input: string | null | undefined): FeedSource | { type: 'handle'; id: string } | null {
  const s = (input ?? '').trim()
  if (!s) return null
  const list = s.match(/[?&]list=([A-Za-z0-9_-]{10,})/)
  if (list) return { type: 'playlist', id: list[1] }
  const channel = s.match(/\/channel\/(UC[A-Za-z0-9_-]{20,})/)
  if (channel) return { type: 'channel', id: channel[1] }
  const handle = s.match(/(?:youtube\.com\/)?(@[A-Za-z0-9._-]{2,})/)
  if (handle) return { type: 'handle', id: handle[1] }
  if (/^UC[A-Za-z0-9_-]{20,}$/.test(s)) return { type: 'channel', id: s }
  if (/^(PL|UU|OL|FL|LL|RD)[A-Za-z0-9_-]{10,}$/.test(s)) return { type: 'playlist', id: s }
  return null
}

/** A handle (@kanerika) to its channel ID, read from the channel's page (no API key needed). */
export async function resolveHandle(handle: string): Promise<string | null> {
  const res = await fetch(`https://www.youtube.com/${handle}`, { headers: UA }).catch(() => null)
  if (!res?.ok) return null
  const html = await res.text()
  return (
    html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[A-Za-z0-9_-]{20,})"/)?.[1] ??
    html.match(/"externalId":"(UC[A-Za-z0-9_-]{20,})"/)?.[1] ??
    html.match(/"channelId":"(UC[A-Za-z0-9_-]{20,})"/)?.[1] ??
    null
  )
}

export const youtubeUrl = (src: FeedSource) =>
  src.type === 'playlist' ? `https://www.youtube.com/playlist?list=${src.id}` : `https://www.youtube.com/channel/${src.id}`

export const thumbnailFor = (id: string, size: 'hq' | 'max' | 'mq' = 'hq') =>
  `https://i.ytimg.com/vi/${id}/${size === 'max' ? 'maxresdefault' : size === 'mq' ? 'mqdefault' : 'hqdefault'}.jpg`

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1]).trim() : ''
}

/** YouTube's public Atom feed: up to the 15 newest videos. */
async function fromRss(src: FeedSource): Promise<FeedResult> {
  const param = src.type === 'playlist' ? 'playlist_id' : 'channel_id'
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?${param}=${encodeURIComponent(src.id)}`, {
    headers: UA,
    cache: 'no-store',
  }).catch(() => null)
  if (!res) return { videos: [], source: 'rss', error: 'YouTube could not be reached.' }
  if (!res.ok) return { videos: [], source: 'rss', error: `YouTube answered ${res.status}: check that the playlist or channel is public.` }
  const xml = await res.text()
  const head = xml.split('<entry>')[0]
  const channel: FeedChannel | undefined = tag(head, 'name')
    ? { title: tag(head, 'name'), url: head.match(/<uri>([^<]+)<\/uri>/)?.[1] ?? youtubeUrl(src) }
    : undefined
  const videos = xml
    .split('<entry>')
    .slice(1)
    .map((entry): FeedVideo | null => {
      const id = tag(entry, 'yt:videoId')
      if (!id) return null
      return {
        id,
        title: tag(entry, 'title'),
        description: tag(entry, 'media:description'),
        publishedAt: tag(entry, 'published'),
        thumbnail: thumbnailFor(id),
      }
    })
    .filter((v): v is FeedVideo => Boolean(v))
  return { videos, channel, source: 'rss', error: videos.length ? undefined : 'No videos found: the playlist or channel may be empty or private.' }
}

type ApiItem = {
  snippet?: {
    title?: string
    description?: string
    publishedAt?: string
    resourceId?: { videoId?: string }
    videoOwnerChannelTitle?: string
    thumbnails?: Record<string, { url: string }>
  }
  contentDetails?: { videoId?: string; videoPublishedAt?: string }
  status?: { privacyStatus?: string }
}

/** YouTube Data API: the whole playlist (a channel = its "uploads" playlist), up to `max` videos. */
async function fromApi(src: FeedSource, key: string, max: number): Promise<FeedResult> {
  const api = (path: string, params: Record<string, string>) =>
    fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key })}`, { cache: 'no-store' })
      .then(async (r) => ({ ok: r.ok, status: r.status, body: (await r.json().catch(() => ({}))) as Record<string, unknown> }))
      .catch(() => ({ ok: false, status: 0, body: {} as Record<string, unknown> }))

  let playlistId = src.id
  let channel: FeedChannel | undefined
  if (src.type === 'channel') {
    const ch = await api('channels', { part: 'snippet,statistics,contentDetails', id: src.id })
    const item = (ch.body.items as { snippet?: { title?: string }; statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean }; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] | undefined)?.[0]
    if (!ch.ok || !item) return { videos: [], source: 'api', error: ch.ok ? 'Channel not found.' : `YouTube API error ${ch.status}.` }
    playlistId = item.contentDetails?.relatedPlaylists?.uploads ?? `UU${src.id.slice(2)}`
    channel = {
      title: item.snippet?.title ?? '',
      url: youtubeUrl(src),
      subscribers: item.statistics?.hiddenSubscriberCount ? null : Number(item.statistics?.subscriberCount ?? NaN) || null,
    }
  }

  const videos: FeedVideo[] = []
  let pageToken = ''
  while (videos.length < max) {
    const page = await api('playlistItems', {
      part: 'snippet,contentDetails,status',
      playlistId,
      maxResults: '50',
      ...(pageToken ? { pageToken } : {}),
    })
    if (!page.ok) {
      if (!videos.length) return { videos: [], source: 'api', error: `YouTube API error ${page.status}: check the key and that the playlist is public.` }
      break
    }
    for (const it of (page.body.items as ApiItem[] | undefined) ?? []) {
      const id = it.contentDetails?.videoId ?? it.snippet?.resourceId?.videoId
      // Private and deleted videos stay in a playlist as "Private video" / "Deleted video".
      if (!id || (it.status?.privacyStatus && it.status.privacyStatus !== 'public' && it.status.privacyStatus !== 'unlisted')) continue
      const t = it.snippet?.thumbnails ?? {}
      videos.push({
        id,
        title: it.snippet?.title ?? '',
        description: it.snippet?.description ?? '',
        publishedAt: it.contentDetails?.videoPublishedAt ?? it.snippet?.publishedAt ?? '',
        thumbnail: (t.high ?? t.medium ?? t.default)?.url ?? thumbnailFor(id),
      })
      if (!channel && it.snippet?.videoOwnerChannelTitle) channel = { title: it.snippet.videoOwnerChannelTitle, url: youtubeUrl(src) }
    }
    pageToken = (page.body.nextPageToken as string | undefined) ?? ''
    if (!pageToken) break
  }
  return { videos: videos.slice(0, max), channel, source: 'api', error: videos.length ? undefined : 'No public videos found.' }
}

export type FeedQuery = { feedId: number | string; source: FeedSource; maxVideos: number; cacheHours: number; sort?: 'newest' | 'playlist' }

/** The feed's videos, cached for cacheHours (cleared when the feed is saved: tag youtube-feed:<id>). */
export async function getFeedVideos(q: FeedQuery): Promise<FeedResult> {
  const key = process.env.YOUTUBE_API_KEY
  const max = Math.max(1, Math.min(500, q.maxVideos || 50))
  const load = async (): Promise<FeedResult> => {
    const result = key ? await fromApi(q.source, key, max) : await fromRss(q.source)
    // An API problem (quota, key): fall back to the 15 newest from the public feed.
    const r = key && result.error && !result.videos.length ? await fromRss(q.source) : result
    const videos = q.sort === 'newest' ? [...r.videos].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || '')) : r.videos
    return { ...r, videos: videos.slice(0, max) }
  }
  // A failed read is not cached (thrown out of the cache), so the next visitor tries again.
  const cached = async () => {
    const r = await load()
    if (!r.videos.length) throw new FeedFailed(r)
    return r
  }
  try {
    return await unstable_cache(cached, ['youtube-feed', String(q.feedId), q.source.type, q.source.id, String(max), q.sort ?? '', key ? 'api' : 'rss'], {
      revalidate: Math.max(1, q.cacheHours || 6) * 3600,
      tags: [`youtube-feed:${q.feedId}`, 'feeds'],
    })()
  } catch (e) {
    if (e instanceof FeedFailed) return e.result
    // Outside Next.js (scripts): no cache.
    return load()
  }
}

class FeedFailed extends Error {
  constructor(public result: FeedResult) {
    super(result.error ?? 'No videos')
  }
}
