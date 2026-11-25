import config from '@payload-config'
import { getPayload } from 'payload'

/**
 * The webinar page forms (src/components/site/templates/webinar): "Register" (upcoming webinars)
 * and "Watch Now" (on-demand webinars, Elementor template 56023). Entries are saved in Form
 * Submissions; "Watch Now" answers with the webinar's video address, which the page opens in a new
 * tab (the address is not in the page itself). Nothing is sent anywhere else.
 */

const recent = new Map<string, number[]>()
const LIMIT = 5
const WINDOW_MS = 60_000

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status })

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return fail('Please fill in the form again.')
  }

  // Bots fill every field, people never see this one: pretend it worked.
  if (text(body.website, 200)) return Response.json({ ok: true })

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local'
  const now = Date.now()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (times.length >= LIMIT) return fail('Too many messages in a short time. Please try again in a minute.', 429)

  const kind = body.kind === 'watch' ? 'watch' : 'register'
  const name = text(body.name, 120)
  const email = text(body.email, 160)
  const phone = text(body.phone, 40)
  const organization = text(body.organization, 160)
  const designation = text(body.designation, 120)
  const consent = body.consent === true
  if (!name || !isEmail(email) || !consent) return fail('Please fill in all the required fields.')
  if (kind === 'watch' && (!phone || !organization)) return fail('Please fill in all the required fields.')
  if (kind === 'register' && !designation) return fail('Please fill in all the required fields.')

  const webinarId = Number(body.webinarId)
  if (!Number.isInteger(webinarId)) return fail('Please reload the page and try again.')
  const payload = await getPayload({ config })
  const webinar = (await payload
    .find({
      collection: 'webinars',
      where: { and: [{ id: { equals: webinarId } }, { _status: { equals: 'published' } }] },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })
    .then((r) => r.docs[0])
    .catch(() => null)) as { title?: string; webinar_video?: string | null } | null
  if (!webinar) return fail('Please reload the page and try again.', 404)

  // Register: the chosen date and time, the designation and the message go into "Queries".
  const message =
    kind === 'register'
      ? [
          `Designation: ${designation}`,
          text(body.date, 80) ? `Date: ${text(body.date, 80)}` : '',
          text(body.time, 80) ? `Time: ${text(body.time, 80)}` : '',
          text(body.message, 5000),
        ]
          .filter(Boolean)
          .join('\n')
      : undefined

  recent.set(ip, [...times, now])
  await payload.create({
    collection: 'form-submissions',
    data: {
      name,
      email,
      phone: phone || undefined,
      organization: organization || undefined,
      message,
      form: kind === 'watch' ? 'On Demand Webinar' : 'Webinar Register Form',
      page: webinar.title ?? '',
      pageUrl: text(body.pageUrl, 500),
      consent,
    },
    overrideAccess: true,
  })
  return Response.json({ ok: true, url: kind === 'watch' ? webinar.webinar_video || undefined : undefined })
}
