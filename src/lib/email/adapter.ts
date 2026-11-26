import { nodemailerAdapter } from '@payloadcms/email-nodemailer'

/**
 * Outgoing email over SMTP (password resets, form notifications, Form Builder emails).
 * Configured only by environment variables, never in the CMS or the code:
 *   SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS, SMTP_SECURE ("true" for port 465),
 *   EMAIL_FROM_ADDRESS (e.g. no-reply@kanerika.com), EMAIL_FROM_NAME (e.g. Kanerika)
 * Locally in .env (git-ignored), on Vercel in Project Settings → Environment Variables.
 * Without SMTP_HOST no email adapter is set: Payload writes emails to the log instead of sending.
 */

export const smtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.EMAIL_FROM_ADDRESS)

/** What the admin may see about the setup (never the password). */
export const smtpStatus = () => ({
  configured: smtpConfigured(),
  host: process.env.SMTP_HOST || null,
  port: Number(process.env.SMTP_PORT || 587),
  user: process.env.SMTP_USER ? process.env.SMTP_USER.replace(/^(.{2}).*(@.*)?$/, (_m, a, b) => `${a}…${b ?? ''}`) : null,
  from: process.env.EMAIL_FROM_ADDRESS ? `${process.env.EMAIL_FROM_NAME || 'Kanerika'} <${process.env.EMAIL_FROM_ADDRESS}>` : null,
})

export const emailAdapter = () => {
  if (!smtpConfigured()) return undefined
  const port = Number(process.env.SMTP_PORT || 587)
  return nodemailerAdapter({
    defaultFromAddress: process.env.EMAIL_FROM_ADDRESS!,
    defaultFromName: process.env.EMAIL_FROM_NAME || 'Kanerika',
    // Checking the connection at start-up would slow every cold start on Vercel.
    skipVerify: true,
    transportOptions: {
      host: process.env.SMTP_HOST,
      port,
      // 465: TLS from the start; 587 / 25: STARTTLS (required, so the password is never sent in clear).
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      requireTLS: !(process.env.SMTP_SECURE === 'true' || port === 465) && process.env.SMTP_REQUIRE_TLS !== 'false',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    },
  })
}
