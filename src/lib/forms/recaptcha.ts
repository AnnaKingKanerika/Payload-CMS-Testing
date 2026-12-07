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
