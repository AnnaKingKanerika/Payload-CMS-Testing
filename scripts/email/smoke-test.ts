/**
 * Email smoke test against a LOCAL test mail server (no real email is sent): connects the CMS to
 * 127.0.0.1:<port>, then sends a test email, a form notification (a temporary submission) and a
 * password-reset email (a temporary user), and removes everything it created.
 *   SMTP_TEST_PORT=2525 npx tsx scripts/email/smoke-test.ts
 */
import 'dotenv/config'

process.env.SMTP_HOST = '127.0.0.1'
process.env.SMTP_PORT = process.env.SMTP_TEST_PORT || '2525'
process.env.SMTP_USER = 'test-user'
process.env.SMTP_PASS = 'test-pass'
process.env.SMTP_REQUIRE_TLS = 'false'
process.env.EMAIL_FROM_ADDRESS = 'no-reply@kanerika.test'
process.env.EMAIL_FROM_NAME = 'Kanerika'

async function main() {
  const { default: config } = await import('@payload-config')
  const { getPayload } = await import('payload')
  const { saveFormEntry } = await import('../../src/lib/forms/saveEntry')
  const payload = await getPayload({ config })

  // 1. A plain email (what "Send test email" does).
  await payload.sendEmail({ to: 'admin@kanerika.test', subject: 'Smoke test: plain email', text: 'Hello' })
  console.log('1. plain email sent')

  // 2. A form notification: recipients set for the test, restored afterwards.
  const before = await payload.findGlobal({ slug: 'email-settings', depth: 0, overrideAccess: true })
  await payload.updateGlobal({ slug: 'email-settings', data: { notifyOnSubmission: true, recipients: 'team@kanerika.test, sales@kanerika.test' }, overrideAccess: true })
  const entryId = await saveFormEntry(
    payload,
    'Contact Form - Get Started Form',
    { name: 'Smoke <Test>', email: 'visitor@kanerika.test', message: 'Line one\nLine two', consent: true },
    { page: 'Home', pageUrl: '/', tracking: { utm_source: 'smoke' } },
  )
  console.log('2. submission', entryId, 'saved (notification sent by its hook)')
  await payload.delete({ collection: 'form-entries', id: entryId, overrideAccess: true })
  await payload.updateGlobal({
    slug: 'email-settings',
    data: { notifyOnSubmission: before.notifyOnSubmission ?? true, recipients: before.recipients ?? null, subjectPrefix: before.subjectPrefix ?? '[Kanerika website]' },
    overrideAccess: true,
  })

  // 3. Password reset email for a temporary user.
  const email = `reset-${Date.now()}@kanerika.test`
  const user = await payload.create({ collection: 'users', data: { name: 'Smoke Reset', email, password: `Tmp-${Math.random().toString(36).slice(2)}`, role: 'author' } as never, overrideAccess: true })
  await payload.forgotPassword({ collection: 'users', data: { email } })
  console.log('3. password reset requested')
  const pool = (payload.db as unknown as { pool: { query: (q: string, v: unknown[]) => Promise<unknown> } }).pool
  await pool.query('delete from users where id = $1', [user.id])
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
