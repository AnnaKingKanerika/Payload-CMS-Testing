import config from '@payload-config'
import { getPayload } from 'payload'

import { smtpConfigured, smtpStatus } from '@/lib/email/adapter'

/**
 * Settings → Email (src/components/admin/EmailStatus):
 *   GET  → is the mail server set up (host, masked login, From; never the password)
 *   POST → sends a test email to the logged-in user
 * Logged-in users only; a few tests per minute.
 */

let recent: number[] = []

export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  return Response.json(smtpStatus(), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user?.email) return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  if (!smtpConfigured()) return Response.json({ ok: false, error: 'The mail server is not set up.' }, { status: 400 })
  const now = Date.now()
  recent = recent.filter((t) => now - t < 60_000)
  if (recent.length >= 3) return Response.json({ ok: false, error: 'Please wait a minute before sending another test.' }, { status: 429 })
  recent.push(now)
  try {
    await payload.sendEmail({
      to: user.email,
      subject: 'Test email from the Kanerika CMS',
      text: `This is a test from the Kanerika CMS (${new URL(request.url).host}). If you can read this, email sending works.`,
      html: `<p>This is a test from the Kanerika CMS (${new URL(request.url).host}).</p><p>If you can read this, email sending works.</p>`,
    })
    return Response.json({ ok: true, to: user.email })
  } catch (e) {
    // The server's answer (e.g. "535 Authentication failed"), without the login details.
    const msg = e instanceof Error ? e.message : String(e)
    payload.logger.error({ msg: 'Test email failed', err: msg })
    return Response.json({ ok: false, error: msg.slice(0, 300) }, { status: 502 })
  }
}
