import config from '@payload-config'
import { getPayload } from 'payload'

import { getSmtpConfig, smtpStatus, verifySmtp } from '@/lib/email/adapter'

/**
 * Settings → Email SMTP (src/components/admin/EmailStatus):
 *   GET                      → is the mail server set up (host, masked login, From; never the password)
 *   POST                     → sends a test email to the logged-in user
 *   POST {"action":"verify"} → connects and logs in to the mail server, sends nothing
 * Logged-in users only; a few tries per minute.
 */

let recent: number[] = []

const tooMany = () => {
  const now = Date.now()
  recent = recent.filter((t) => now - t < 60_000)
  if (recent.length >= 5) return true
  recent.push(now)
  return false
}

export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  return Response.json(await smtpStatus(payload), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user?.email) return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  if (!(await getSmtpConfig(payload))) return Response.json({ ok: false, error: 'The mail server is not set up.' }, { status: 400 })
  if (tooMany()) return Response.json({ ok: false, error: 'Please wait a minute before trying again.' }, { status: 429 })

  const body = (await request.json().catch(() => null)) as { action?: string } | null
  if (body?.action === 'verify') {
    const r = await verifySmtp(payload)
    if (!r.ok) payload.logger.error({ msg: 'SMTP connection check failed', err: r.error })
    return Response.json(r.ok ? r : { ok: false, error: r.error.slice(0, 300) }, { status: r.ok ? 200 : 502 })
  }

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
