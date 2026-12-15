import type { PopupData, PopupImage, PopupSlide } from '@/components/site/popups/types'
import { registerChoices } from '@/components/site/templates/webinar/registerChoices'
import type { Media, Popup, Webinar } from '@/payload-types'
import { getPayloadClient } from '@/lib/site/data'

/**
 * GET /next/popups/<slug> → an active popup's content, asked for by the website only when the popup
 * opens (src/components/site/popups/PopupDialog.tsx). Its slides: the booking slide and one per
 * published On-Going webinar with "Show as a popup slide" ticked (Webinars → Popup Slide), by Slide
 * order (booking first on a tie, then webinars by date). Cached 30 s by Vercel's network.
 */

const img = (m: unknown): PopupImage | null => {
  const x = m as Media | null
  return x && typeof x === 'object' && x.url ? { url: x.url, alt: x.alt || '', width: x.width ?? null, height: x.height ?? null } : null
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'popups', where: { slug: { equals: slug }, active: { equals: true } }, depth: 1, limit: 1 })
  const p = docs[0] as Popup | undefined
  if (!p) return Response.json({ error: 'Not found' }, { status: 404 })

  const webinars = (
    await payload.find({
      collection: 'webinars',
      where: {
        _status: { equals: 'published' },
        popup_show: { equals: true },
        popup_banner: { exists: true },
        'webinarStatus.slug': { equals: 'on-going' },
      },
      select: { title: true, popup_heading: true, popup_order: true, popup_banner: true, featuredImage: true, webinar_date: true, start_time: true, time_zone: true, more_dates: true },
      sort: 'webinar_date',
      depth: 1,
      limit: 20,
    })
  ).docs as Webinar[]

  const order: { at: number; slide: PopupSlide }[] = []
  if (p.booking?.show)
    order.push({
      at: p.booking.order ?? 1,
      slide: {
        kind: 'booking',
        photo: img(p.booking.photo),
        stats: (p.booking.stats ?? []).map(({ value, text }) => ({ value, text })),
        logos: (p.booking.logos ?? []).map(img).filter((x): x is PopupImage => Boolean(x)),
      },
    })
  for (const w of webinars)
    order.push({
      at: w.popup_order ?? 2,
      slide: {
        kind: 'webinar',
        id: w.id,
        image: img(w.popup_banner),
        mobileImage: img(w.featuredImage),
        heading: w.popup_heading || w.title,
        ...registerChoices(w),
      },
    })

  const data: PopupData = {
    // A stable sort: the booking slide stays first on a tie, webinars keep their date order.
    slides: order.sort((x, y) => x.at - y.at).map((x) => x.slide),
    subheading: p.webinar?.subheading || '',
  }
  return Response.json(data, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=300' } })
}
