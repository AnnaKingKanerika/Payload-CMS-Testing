import config from '@payload-config'
import { getPayload } from 'payload'

import { webinarSessions } from '@/components/site/templates/webinar/registerChoices'
import type { Webinar } from '@/payload-types'
import { withFormErrors } from '@/lib/forms/businessEmail'
import { CONSENT_MESSAGE, consentGiven } from '@/lib/forms/consent'
import { siteFormRecaptchaError, siteFormToken } from '@/lib/forms/recaptcha'
import { saveFormEntry } from '@/lib/forms/saveEntry'

/**
 * The webinar page forms (src/components/site/templates/webinar): "Register" (upcoming webinars)
 * and "Watch Now" (on-demand webinars, Elementor template 56023). Entries are saved in Payload
 * Form → Submissions; "Watch Now" answers with the webinar's video address, which the page opens in a new
 * tab (the address is not in the page itself). Nothing is sent anywhere else.
 */

const recent = new Map<string, number[]>()
const LIMIT = 5
const WINDOW_MS = 60_000

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status })

async function handlePost(request: Request): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return fail('Please fill in the form again.')
  }

  // Bots fill every field, people never see this one: pretend it worked.
  // The hidden trap filled in: a bot. No reply, nothing saved.
  if (text(body.website, 200)) return new Response(null, { status: 204 })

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
  // The consent box: ticked on load and required (src/lib/forms/consent.ts).
  const consent = consentGiven(body.consent)
  if (!name || !isEmail(email)) return fail('Please fill in all the required fields.')
  if (!consent) return fail(CONSENT_MESSAGE)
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
    .catch(() => null)) as Webinar | null
  if (!webinar) return fail('Please reload the page and try again.', 404)
  const date = text(body.date, 80)
  const time = text(body.time, 80)
  // Watch Now: the video of the chosen date (its own, else the webinar's).
  const sessions = webinarSessions(webinar)
  const session = sessions.find((s) => s.date === date && s.time === time) ?? sessions.find((s) => s.date === date)
  const video = session?.video || webinar.webinar_video || undefined

  const formTitle = kind === 'watch' ? 'On Demand Webinar' : 'Webinar Register Form'
  // reCAPTCHA (forms with it on in All Forms; src/lib/forms/recaptcha.ts).
  const spamError = await siteFormRecaptchaError(payload, formTitle, siteFormToken(request, body), ip === 'local' ? undefined : ip)
  if (spamError) return fail(spamError)

  recent.set(ip, [...times, now])
  // Register: also the designation, the chosen date and time, and the message.
  await saveFormEntry(
    payload,
    formTitle,
    {
      name,
      email,
      phone,
      organization,
      designation: kind === 'register' ? designation : undefined,
      date: date || undefined,
      time: time || undefined,
      message: kind === 'register' ? text(body.message, 5000) : undefined,
      consent,
    },
    { page: webinar.title ?? '', pageUrl: text(body.pageUrl, 500) },
  )
  return Response.json({ ok: true, url: kind === 'watch' ? video : undefined })
}

/** A personal email address (or other refused input) is answered with { ok: false, error }. */
export const POST = withFormErrors(handlePost)
