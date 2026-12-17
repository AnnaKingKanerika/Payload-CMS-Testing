import { recaptchaToken } from './recaptchaClient'

/**
 * Spam checks for the page scripts migrated from WordPress (the ROI calculators and the AI Maturity
 * Assessment), whose code lives in the page's content: they post with fetch to
 * /wp-admin/admin-ajax.php (src/app/(frontend)/wp-admin/admin-ajax.php/route.ts). Without touching
 * that code:
 *  - every form in the page's Elementor content gets a hidden trap field that people never see,
 *    so a value in it means a bot: the post then carries x-kc-trap and is answered but not saved;
 *  - the reCAPTCHA token goes along when reCAPTCHA is set up (Settings → Integrations); without
 *    keys nothing loads and nothing is added.
 */
export const TRAP_NAME = 'kc_hp'

/** Adds the hidden trap field to every form under root (once per form). */
export function addTraps(root: ParentNode) {
  root.querySelectorAll('form').forEach((f) => {
    if (f.querySelector(`input[name="${TRAP_NAME}"]`)) return
    const input = document.createElement('input')
    input.type = 'text'
    input.name = TRAP_NAME
    input.tabIndex = -1
    input.autocomplete = 'off'
    input.setAttribute('aria-hidden', 'true')
    input.style.cssText = 'position:absolute!important;left:-9999px!important;width:1px!important;height:1px!important;opacity:0!important'
    f.appendChild(input)
  })
}

/** A trap filled in under root: ours, or an Elementor form's own Honeypot field. */
export const trapFilled = (root: ParentNode = document) =>
  [...root.querySelectorAll<HTMLInputElement>(`input[name="${TRAP_NAME}"], .elementor-field-type-honeypot input`)].some((i) => i.value.trim() !== '')

/** Wraps window.fetch once: same-site POSTs to admin-ajax.php get the trap flag and the reCAPTCHA token. */
export function guardAjaxPosts() {
  const w = window as Window & { __kcAjaxGuard?: boolean }
  if (w.__kcAjaxGuard) return
  w.__kcAjaxGuard = true
  const original = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const url = new URL(raw, location.href)
      const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
      // Same site only: a custom header on a post to another site would need that site's permission (CORS).
      if (method === 'POST' && url.origin === location.origin && url.pathname === '/wp-admin/admin-ajax.php') {
        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
        if (trapFilled()) headers.set('x-kc-trap', '1')
        const token = await recaptchaToken('calculator').catch(() => '')
        if (token) headers.set('x-recaptcha-token', token)
        init = { ...init, headers }
      }
    } catch {
      // Never stop a page's own request: it goes as it was.
    }
    return original(input, init)
  }
}
