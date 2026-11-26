/**
 * Custom login URL (WPS Hide Login equivalent). Shared by the General settings global and
 * src/proxy.ts. No Payload imports here: the proxy loads this file.
 */

export const GENERAL_SETTINGS_SLUG = 'general-settings'

/** Endpoint on the global that hands the proxy the two settings. */
export const LOGIN_GATE_ENDPOINT = `/api/globals/${GENERAL_SETTINGS_SLUG}/login-gate`

/** Header the proxy sends to prove it is the proxy. */
export const PROXY_KEY_HEADER = 'x-kc-proxy-key'

/** Cookie set after visiting the custom login URL; it unlocks /admin/login. */
export const GATE_COOKIE = 'kc-login-gate'

/** First path segments the custom login URL may not use. */
export const RESERVED_SEGMENTS = ['admin', 'api', '_next', 'brand', 'media', 'favicon.ico', 'robots.txt', 'sitemap.xml']

/** Admin pages that must stay reachable without the gate (links from emails, first setup). */
export const OPEN_ADMIN_PATHS = ['/admin/reset', '/admin/verify', '/admin/create-first-user', '/admin/logout']

export type LoginGateSettings = {
  /** Path segment without slashes, e.g. "team-login". Empty: feature off. */
  loginPath: string
  /** Where to send logged-out visitors of /admin. Empty: a 404 page. */
  redirectionURL: string
  /** Settings > General "Discourage search engines": the proxy adds X-Robots-Tag: noindex. */
  noindex?: boolean
}

/** Normalises what an admin typed ("/Team-Login/" -> "team-login"). */
export const normaliseLoginPath = (value: unknown): string =>
  typeof value === 'string' ? value.trim().replace(/^\/+|\/+$/g, '').toLowerCase() : ''

/** Field validation for the Login URL. Returns true or an error message. */
export const validateLoginPath = (value: unknown): true | string => {
  const path = normaliseLoginPath(value)
  if (!path) return true
  if (!/^[a-z0-9][a-z0-9-]{2,63}$/.test(path)) {
    return 'Use 3 to 64 lowercase letters, numbers and hyphens, e.g. "team-login".'
  }
  if (RESERVED_SEGMENTS.includes(path)) return `"${path}" is already used by the site. Pick another word.`
  return true
}

/** Field validation for the Redirection URL. */
export const validateRedirectionURL = (value: unknown): true | string => {
  if (typeof value !== 'string' || !value.trim()) return true
  const url = value.trim()
  if (url.startsWith('/admin')) return 'The Redirection URL cannot point into the admin panel.'
  if (url.startsWith('/') && !url.startsWith('//')) return true
  if (/^https?:\/\/[^\s]+$/i.test(url)) return true
  return 'Enter a path such as /404 or a full URL such as https://kanerika.com.'
}

const sha256 = async (text: string): Promise<string> => {
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Value the proxy sends in PROXY_KEY_HEADER. */
export const proxyKey = (secret: string) => sha256(`${secret}:kc-proxy`)

/** Gate cookie value; changes when the login URL changes, so old cookies stop working. */
export const gateToken = (secret: string, loginPath: string) => sha256(`${secret}:kc-gate:${loginPath}`)
