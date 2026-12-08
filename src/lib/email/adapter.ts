import type { EmailAdapter, Payload, SendEmailOptions } from 'payload'

import nodemailer from 'nodemailer'

import { EMAIL_SETTINGS_SLUG } from '../../globals/EmailSettings'

/**
 * Outgoing email over SMTP (password resets, form notifications, Form Builder emails).
 *
 * The mail server is set in Settings → Email SMTP → Mail server (SMTP) (administrators only; the
 * password is stored encrypted with PAYLOAD_SECRET and never shown again). It is read each time an
 * email is sent, so a change works straight away, without a new deploy. When no server is filled
 * in there, the environment variables are used instead:
 *   SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS, SMTP_SECURE ("true" for port 465),
 *   EMAIL_FROM_ADDRESS (e.g. no-reply@kanerika.com), EMAIL_FROM_NAME (e.g. Kanerika)
 * With neither, emails are not sent: they are written to the log.
 */

export type SmtpSecurity = 'starttls' | 'ssl' | 'none'

/** Settings → Email SMTP → Mail server (SMTP), as stored. */
export type StoredSmtp = {
  host?: string | null
  port?: number | null
  security?: SmtpSecurity | null
  username?: string | null
  passwordEncrypted?: string | null
  fromAddress?: string | null
  fromName?: string | null
}

export type SmtpConfig = {
  source: 'cms' | 'env'
  host: string
  port: number
  security: SmtpSecurity
  user: string | null
  pass: string | null
  fromAddress: string
  fromName: string
}

const DEFAULT_FROM_NAME = 'Kanerika'

function fromEnv(): SmtpConfig | null {
  if (!process.env.SMTP_HOST || !process.env.EMAIL_FROM_ADDRESS) return null
  const port = Number(process.env.SMTP_PORT || 587)
  const ssl = process.env.SMTP_SECURE === 'true' || port === 465
  return {
    source: 'env',
    host: process.env.SMTP_HOST,
    port,
    security: ssl ? 'ssl' : process.env.SMTP_REQUIRE_TLS === 'false' ? 'none' : 'starttls',
    user: process.env.SMTP_USER || null,
    pass: process.env.SMTP_PASS || null,
    fromAddress: process.env.EMAIL_FROM_ADDRESS,
    fromName: process.env.EMAIL_FROM_NAME || DEFAULT_FROM_NAME,
  }
}

/** The mail server to use now: Settings → Email SMTP when a server is filled in there, else the environment. */
export async function getSmtpConfig(payload: Payload): Promise<SmtpConfig | null> {
  const settings = (await payload
    .findGlobal({ slug: EMAIL_SETTINGS_SLUG as never, depth: 0, overrideAccess: true, showHiddenFields: true })
    .catch(() => null)) as { smtp?: StoredSmtp | null } | null
  const s = settings?.smtp
  if (s?.host?.trim()) {
    let pass: string | null = null
    if (s.passwordEncrypted) {
      try {
        pass = payload.decrypt(s.passwordEncrypted)
      } catch {
        // Saved with another PAYLOAD_SECRET: treated as no password (the admin re-enters it).
        payload.logger.error('Settings → Email SMTP: the saved SMTP password could not be read; enter it again.')
      }
    }
    const fromAddress = s.fromAddress?.trim() || process.env.EMAIL_FROM_ADDRESS || s.username?.trim() || ''
    if (!fromAddress) return null
    return {
      source: 'cms',
      host: s.host.trim(),
      port: Number(s.port) || 587,
      security: s.security ?? 'starttls',
      user: s.username?.trim() || null,
      pass,
      fromAddress,
      fromName: s.fromName?.trim() || process.env.EMAIL_FROM_NAME || DEFAULT_FROM_NAME,
    }
  }
  return fromEnv()
}

/** What the admin may see about the setup (never the password). */
export async function smtpStatus(payload: Payload) {
  const c = await getSmtpConfig(payload)
  return {
    configured: Boolean(c),
    source: c?.source ?? null,
    host: c?.host ?? null,
    port: c?.port ?? 587,
    security: c?.security ?? null,
    user: c?.user ? c.user.replace(/^(.{2})[^@]*/, '$1…') : null,
    passwordSet: Boolean(c?.pass),
    from: c ? `${c.fromName} <${c.fromAddress}>` : null,
  }
}

function transport(c: SmtpConfig) {
  return nodemailer.createTransport({
    host: c.host,
    port: c.port,
    // ssl: TLS from the start (465); starttls: upgrade required, so the password never goes in clear.
    secure: c.security === 'ssl',
    requireTLS: c.security === 'starttls',
    auth: c.user ? { user: c.user, pass: c.pass ?? '' } : undefined,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  })
}

/** Connects and logs in without sending anything (Settings → Email SMTP "Check connection"). */
export async function verifySmtp(payload: Payload): Promise<{ ok: true } | { ok: false; error: string }> {
  const c = await getSmtpConfig(payload)
  if (!c) return { ok: false, error: 'The mail server is not set up.' }
  try {
    await transport(c).verify()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** The adapter's own default sender: only a placeholder, replaced by the live settings at send time. */
const PLACEHOLDER_FROM = 'no-reply@kanerika.com'

/**
 * Payload's email adapter: each email is sent with the mail server in use at that moment. An email
 * without its own From (or with the placeholder) is sent from the settings' From name and address.
 */
export const emailAdapter = (): EmailAdapter => ({ payload }) => ({
  name: 'smtp-settings',
  defaultFromAddress: process.env.EMAIL_FROM_ADDRESS || PLACEHOLDER_FROM,
  defaultFromName: process.env.EMAIL_FROM_NAME || DEFAULT_FROM_NAME,
  sendEmail: async (message: SendEmailOptions) => {
    const c = await getSmtpConfig(payload)
    if (!c) {
      payload.logger.info({ msg: 'Email not sent: no mail server set up (Settings → Email SMTP)', to: message.to, subject: message.subject })
      return { skipped: true }
    }
    const from = message.from && !String(message.from).includes(PLACEHOLDER_FROM) ? message.from : `"${c.fromName.replace(/"/g, '')}" <${c.fromAddress}>`
    return transport(c).sendMail({ ...message, from } as never)
  },
})
