import type { Payload } from 'payload'

import { INTEGRATIONS_SLUG } from '../../globals/Integrations'

/**
 * Google reCAPTCHA v3 for the site's forms. The keys come from Settings → Integrations → Google
 * reCAPTCHA v3 (secret stored encrypted), else the environment variables
 * NEXT_PUBLIC_RECAPTCHA_SITE_KEY, RECAPTCHA_SECRET_KEY and RECAPTCHA_MIN_SCORE. With no keys, or
 * the check switched off there, nothing is checked. A form is checked when its own "Protect with
 * reCAPTCHA" box is ticked.
 */

export type RecaptchaConfig = { source: 'cms' | 'env'; siteKey: string; secret: string; minScore: number }

type Stored = {
  enabled?: boolean | null
  siteKey?: string | null
  secretKeyEncrypted?: string | null
  minScore?: number | null
}

/** Settings → Integrations → Google reCAPTCHA v3, as stored. */
export async function storedRecaptcha(payload: Payload): Promise<Stored | null> {
  const g = (await payload
    .findGlobal({ slug: INTEGRATIONS_SLUG as never, depth: 0, overrideAccess: true, showHiddenFields: true })
    .catch(() => null)) as { recaptcha?: Stored | null } | null
  return g?.recaptcha ?? null
}

/** The keys in use now, or null when reCAPTCHA is off or not set up. */
export async function getRecaptchaConfig(payload: Payload): Promise<RecaptchaConfig | null> {
  const s = await storedRecaptcha(payload)
  if (s?.enabled === false) return null
  if (s?.siteKey?.trim() && s.secretKeyEncrypted) {
    try {
      return { source: 'cms', siteKey: s.siteKey.trim(), secret: payload.decrypt(s.secretKeyEncrypted), minScore: score(s.minScore) }
    } catch {
      payload.logger.error('Settings → Integrations → reCAPTCHA: the saved secret key could not be read; enter it again.')
      return null
    }
  }
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY
  const secret = process.env.RECAPTCHA_SECRET_KEY
  if (siteKey && secret) return { source: 'env', siteKey, secret, minScore: score(s?.minScore ?? process.env.RECAPTCHA_MIN_SCORE) }
  return null
}

const score = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : 0.5
}

/** Site key for the website pages (public), or null. */
export async function recaptchaSiteKey(payload: Payload): Promise<string | null> {
  return (await getRecaptchaConfig(payload))?.siteKey ?? null
}

type Verdict = { ok: true; score?: number } | { ok: false; reason: 'missing' | 'refused' | 'unreachable'; score?: number }

/** Asks Google about a token from the website. Google not reachable: let through (a real lead is worth more). */
export async function verifyRecaptcha(c: RecaptchaConfig, token: string | null | undefined, ip?: string): Promise<Verdict> {
  if (!token) return { ok: false, reason: 'missing' }
  const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret: c.secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
    signal: AbortSignal.timeout(8000),
  })
    .then((r) => r.json() as Promise<{ success?: boolean; score?: number }>)
    .catch(() => null)
  if (!res) return { ok: true }
  if (!res.success || (typeof res.score === 'number' && res.score < c.minScore)) return { ok: false, reason: 'refused', score: res.score }
  return { ok: true, score: res.score }
}

let warnedMissingToken = false

/**
 * The site's own form routes (/next/form, /next/elementor-form, /next/webinar-form, the calculators'
 * /wp-admin/admin-ajax.php) save through the
 * Local API (saveEntry.ts), so the Submissions hook (submissionChecks.ts checkRecaptcha) never sees
 * them: they call this before saving. Returns the message to answer with, or null to go on.
 *  - reCAPTCHA off or no keys: nothing checked.
 *  - The form (All Forms, by title) has "Protect with reCAPTCHA" unticked: nothing checked.
 *  - A token from the page (x-recaptcha-token header or `recaptchaToken` in the body): asked to
 *    Google; a low score is refused.
 *  - No token (a page opened before reCAPTCHA was set up, or a post not from the site): let through, a warning is
 *    logged (once per server start), unless RECAPTCHA_REQUIRE_SITE_TOKEN=1 is set, which refuses it.
 */
export async function siteFormRecaptchaError(
  payload: Payload,
  formTitle: string,
  token: string | null | undefined,
  ip?: string,
): Promise<string | null> {
  const config = await getRecaptchaConfig(payload).catch(() => null)
  if (!config) return null
  const form = (await payload
    .find({ collection: 'forms', where: { title: { equals: formTitle } }, depth: 0, limit: 1, overrideAccess: true })
    .then((r) => r.docs[0])
    .catch(() => null)) as { recaptcha?: boolean | null } | null | undefined
  // A form not in All Forms yet is created on its first entry with reCAPTCHA on (the default).
  if (form && form.recaptcha === false) return null
  if (!token) {
    if (process.env.RECAPTCHA_REQUIRE_SITE_TOKEN === '1') return 'Please reload the page and try again (spam check missing).'
    if (!warnedMissingToken) {
      warnedMissingToken = true
      payload.logger.warn(
        `reCAPTCHA is set up, but the site's own forms (e.g. "${formTitle}") send no token yet: their entries are saved without the spam check.`,
      )
    }
    return null
  }
  const verdict = await verifyRecaptcha(config, token, ip)
  if (verdict.ok) return null
  if (verdict.reason === 'missing') return 'Please reload the page and try again (spam check missing).'
  payload.logger.warn({ msg: `Form "${formTitle}": submission refused by reCAPTCHA (score ${verdict.score ?? 'none'})` })
  return 'Your message could not be sent: it looked automated. Please try again.'
}

/** The reCAPTCHA token a site form sent: x-recaptcha-token header, else `recaptchaToken` in the JSON body. */
export const siteFormToken = (request: Request, body: Record<string, unknown> | null | undefined): string | null => {
  const fromHeader = request.headers.get('x-recaptcha-token')
  if (fromHeader) return fromHeader.slice(0, 4000)
  const fromBody = body?.recaptchaToken
  return typeof fromBody === 'string' && fromBody ? fromBody.slice(0, 4000) : null
}

/**
 * Settings check ("Check keys"): the admin's browser gets a real token with the site key, and this
 * asks Google about it with the secret key, so both keys and the domain are tested together.
 * (A made-up token is no test: Google then never looks at the secret.)
 */
export async function checkRecaptchaKeys(
  payload: Payload,
  token: string | null | undefined,
): Promise<{ ok: true; score?: number; hostname?: string } | { ok: false; error: string }> {
  const c = await getRecaptchaConfig(payload)
  if (!c) return { ok: false, error: 'reCAPTCHA is off or the keys are not saved.' }
  if (!token) return { ok: false, error: 'Google gave no token for this site key: check the Site key, and that this domain is listed for the key at google.com/recaptcha/admin.' }
  const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret: c.secret, response: token }),
    signal: AbortSignal.timeout(8000),
  })
    .then((r) => r.json() as Promise<{ success?: boolean; score?: number; hostname?: string; 'error-codes'?: string[] }>)
    .catch(() => null)
  if (!res) return { ok: false, error: 'Google could not be reached. Try again in a minute.' }
  const codes = res['error-codes'] ?? []
  if (codes.includes('invalid-input-secret')) return { ok: false, error: 'Google does not accept the Secret key. Copy it again from google.com/recaptcha/admin.' }
  if (!res.success) {
    return {
      ok: false,
      error: `Google refused the check (${codes.join(', ') || 'no reason given'}). The Site key and Secret key may belong to different reCAPTCHA keys, or the key is not v3.`,
    }
  }
  return { ok: true, score: res.score, hostname: res.hostname }
}
