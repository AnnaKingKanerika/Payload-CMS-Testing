import fallback from './media-fallback.json'

/**
 * Media files whose storage cannot serve them (Vercel Blob suspended or unreachable: an empty 204,
 * a 4xx/5xx answer) are sent, with a temporary redirect, to the same file on kanerika.com, where it
 * was copied from. media-fallback.json: Payload filename → original WordPress upload URL (built from
 * the import's WordPress snapshot). Files that came from nowhere else (uploaded in the CMS) have
 * no fallback. When storage works, nothing here runs.
 */
const MAP = fallback as Record<string, string>
const FILE = /^\/api\/media\/file\/([^/?#]+)$/

/** The original copy of a media file on kanerika.com (or in public/media-fallback), if there is one. */
export function originUrl(file: string): string | undefined {
  // A resized copy ("photo-300x200.webp"): the original image it was made from.
  return MAP[file] ?? MAP[file.replace(/-\d+x\d+(?=\.[a-z0-9]+$)/i, '')]
}

export function withMediaFallback<C>(handler: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    const name = new URL(req.url).pathname.match(FILE)?.[1]
    // Payload answers files to GET only: a HEAD (link checkers, crawlers, preview bots) is asked as a
    // GET and answered without the body, instead of falling through to the kanerika.com redirect.
    if (name && req.method === 'HEAD') {
      const got = await handler(new Request(req.url, { method: 'GET', headers: req.headers }), ctx)
      if (got.status !== 204 && got.status < 400) {
        await got.body?.cancel()
        return new Response(null, { status: got.status, headers: got.headers })
      }
    }
    const res = await handler(req, ctx)
    if (!name || (res.status !== 204 && res.status < 400)) return res
    let file = name
    try {
      file = decodeURIComponent(name)
    } catch {
      /* keep as is */
    }
    const url = originUrl(file)
    if (!url) return res
    // A few files exist nowhere else: copies ship with the site (public/media-fallback, "/media-fallback/…").
    return new Response(null, { status: 307, headers: { Location: new URL(url, req.url).toString(), 'Cache-Control': 'public, max-age=300' } })
  }
}
