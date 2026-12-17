'use client'

/**
 * Browser side of reCAPTCHA v3: the site key comes from the server (Payload Form → reCAPTCHA, via
 * /next/recaptcha), Google's script loads once per page, and each submit gets a fresh token.
 * No key set up: no script, and the token is ''.
 */

type Grecaptcha = { ready: (cb: () => void) => void; execute: (key: string, opts: { action: string }) => Promise<string> }
type Loaded = { g: Grecaptcha; key: string } | null
type W = { grecaptcha?: Grecaptcha; __kcRecaptcha?: Promise<Loaded> }

/** Loads the key and Google's script (once); call early (e.g. on first focus) so submit is quick. */
export function loadRecaptcha(): Promise<Loaded> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  const w = window as unknown as W
  w.__kcRecaptcha ??= fetch('/next/recaptcha')
    .then((r) => (r.ok ? (r.json() as Promise<{ siteKey?: string | null }>) : null))
    .catch(() => null)
    .then(
      (body) =>
        new Promise<Loaded>((resolve) => {
          const key = body?.siteKey
          if (!key) return resolve(null)
          const s = document.createElement('script')
          s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(key)}`
          s.async = true
          s.onload = () => (w.grecaptcha ? w.grecaptcha.ready(() => resolve({ g: w.grecaptcha!, key })) : resolve(null))
          s.onerror = () => resolve(null)
          document.head.appendChild(s)
        }),
    )
  return w.__kcRecaptcha
}

/** A token for one submit, or '' when reCAPTCHA is not set up (or Google could not be loaded). */
export async function recaptchaToken(action = 'form_submit'): Promise<string> {
  const r = await loadRecaptcha()
  if (!r) return ''
  return r.g.execute(r.key, { action }).catch(() => '')
}

/**
 * Headers for a site form's JSON submit: the reCAPTCHA token goes along when reCAPTCHA is set up
 * (Settings → Integrations); without keys nothing loads and only Content-Type is sent.
 */
export async function formHeaders(action = 'form_submit'): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = await recaptchaToken(action).catch(() => '')
  if (token) headers['x-recaptcha-token'] = token
  return headers
}
