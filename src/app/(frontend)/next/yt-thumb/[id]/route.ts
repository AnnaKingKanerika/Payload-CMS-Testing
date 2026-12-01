/**
 * The sharpest preview image YouTube has for a video. Its 1280 px image (maxresdefault) exists
 * only for some videos, so the sizes are tried in order and the first that exists is used:
 *   1280×720 maxresdefault → 640×480 sddefault → 480×360 hqdefault.
 * Every YouTube preview on the site uses /next/yt-thumb/<video id> (the 480 px image alone looked
 * blurry in full-width players). The answer is remembered and cached by browsers and the CDN.
 */
import { NextResponse } from 'next/server'

const SIZES = ['maxresdefault', 'sddefault', 'hqdefault'] as const
const found = new Map<string, string>()

async function best(id: string): Promise<string> {
  const known = found.get(id)
  if (known) return known
  let url = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
  for (const size of SIZES) {
    const candidate = `https://i.ytimg.com/vi/${id}/${size}.jpg`
    const res = await fetch(candidate, { method: 'HEAD', cache: 'force-cache' }).catch(() => null)
    if (res?.ok) {
      url = candidate
      break
    }
  }
  found.set(id, url)
  return url
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[\w-]{11}$/.test(id)) return new NextResponse('Not a YouTube video id', { status: 400 })
  const url = await best(id)
  return NextResponse.redirect(url, {
    status: 307,
    headers: { 'Cache-Control': 'public, max-age=604800, s-maxage=604800, stale-while-revalidate=86400' },
  })
}
