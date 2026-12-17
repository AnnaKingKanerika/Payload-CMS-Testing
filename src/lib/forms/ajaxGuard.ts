import { showFieldError } from '@/components/site/FormErrors'

import { CONSENT_MESSAGE, CONSENT_TEXT } from './consent'
import { recaptchaToken } from './recaptchaClient'

/**
 * Spam checks for the page scripts migrated from WordPress (the ROI calculators and the AI Maturity
 * Assessment), whose code lives in the page's content: they post with fetch to
 * /wp-admin/admin-ajax.php (src/app/(frontend)/wp-admin/admin-ajax.php/route.ts). Without touching
 * that code:
 *  - every form in the page's Elementor content gets a hidden trap field that people never see,
 *    so a value in it means a bot: the post then carries x-kc-trap and is answered but not saved;
 *  - the reCAPTCHA token goes along when reCAPTCHA is set up (Settings → Integrations); without
 *    keys nothing loads and nothing is added;
 *  - the consent box (src/lib/forms/consent.ts): every email box of the page scripts gets one, ticked
 *    and required (addConsentBoxes). Unticked, the form's submit and the post are stopped and the
 *    message shows under the box; ticked, the post carries x-kc-consent, which the route requires.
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

/** The consent box the page scripts' forms get (its name in a form post). */
export const CONSENT_BOX = 'kc_consent'

/** A checkbox the page already has for consent, by its text ("I agree to receive marketing messages…"). */
const CONSENT_LIKE = /consent|i agree|marketing messages|privacy policy/i

/** Each consent box and the part of the page it belongs to (its form, or the block around the email box and button). */
const scopes = new WeakMap<HTMLInputElement, Element>()

const labelText = (box: HTMLInputElement) =>
  (box.closest('label')?.textContent ?? '') + (box.id ? (document.querySelector(`label[for="${CSS.escape(box.id)}"]`)?.textContent ?? '') : '')

/**
 * Every email box in the page's content that is not in an Elementor form (render.ts does those) gets a
 * consent box: a consent checkbox already there (same form, or the block around the email box and its
 * button) is ticked and made required; otherwise one is added, ticked, before the form's button (or
 * under the email box's row when the page script has no form). Safe to run twice.
 */
export function addConsentBoxes(root: ParentNode) {
  root.querySelectorAll<HTMLInputElement>('input[type="email"]').forEach((email) => {
    if (email.closest('.elementor-form') || email.tabIndex === -1) return
    const form = email.closest('form')
    // Without a form: the nearest block (up to 5 levels) that holds a button too.
    let row: Element | null = form
    for (let el = email.parentElement, i = 0; !row && el && i < 5; el = el.parentElement, i++) {
      if (el.querySelector('button, input[type="submit"], input[type="button"]')) row = el
    }
    if (!row) return
    const scope = form ?? row.parentElement ?? row
    if (scope.querySelector('input[data-kc-consent]')) return
    const own = [...scope.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].find((c) => CONSENT_LIKE.test(labelText(c)))
    if (own) {
      own.checked = true
      own.required = true
      own.dataset.kcConsent = '1'
      own.closest('label')?.parentElement?.classList.add('kc-consent-anchor')
      scopes.set(own, scope)
      return
    }
    const id = `kc-consent-${Math.random().toString(36).slice(2, 8)}`
    const box = document.createElement('div')
    box.className = 'kc-consent'
    const label = document.createElement('label')
    label.htmlFor = id
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.name = CONSENT_BOX
    input.id = id
    input.checked = true
    input.required = true
    input.dataset.kcConsent = '1'
    const text = document.createElement('span')
    text.textContent = CONSENT_TEXT
    label.append(input, text)
    box.append(label)
    scopes.set(input, scope)
    if (form) {
      const buttons = form.querySelectorAll('button[type="submit"], input[type="submit"], button:not([type])')
      const button = buttons[buttons.length - 1]
      if (button) button.insertAdjacentElement('beforebegin', box)
      else form.appendChild(box)
    } else {
      row.insertAdjacentElement('afterend', box)
      // Under the row, not beside it, when the row sits in a flex line.
      const parent = row.parentElement
      const cs = parent ? getComputedStyle(parent) : null
      if (parent && cs && cs.display.includes('flex') && cs.flexDirection.startsWith('row')) parent.style.flexWrap = 'wrap'
    }
  })
}

/** Shows the consent message on the first unticked box of these and focuses it; null when all are ticked. */
function refuseUnticked(boxes: HTMLInputElement[]): HTMLInputElement | null {
  const box = boxes.find((b) => !b.checked)
  if (!box) return null
  showFieldError(box, CONSENT_MESSAGE)
  box.focus()
  return box
}

/** The consent boxes for a post: those around the element the visitor just used, else all of the page's. */
function boxesForPost(): HTMLInputElement[] {
  const all = [...document.querySelectorAll<HTMLInputElement>('input[data-kc-consent]')]
  const active = document.activeElement
  const near = all.filter((b) => active && scopes.get(b)?.contains(active))
  return near.length ? near : all
}

/** A trap filled in under root: ours, or an Elementor form's own Honeypot field. */
export const trapFilled = (root: ParentNode = document) =>
  [...root.querySelectorAll<HTMLInputElement>(`input[name="${TRAP_NAME}"], .elementor-field-type-honeypot input`)].some((i) => i.value.trim() !== '')

/** Wraps window.fetch once: same-site POSTs to admin-ajax.php get the trap flag and the reCAPTCHA token. */
export function guardAjaxPosts() {
  const w = window as Window & { __kcAjaxGuard?: boolean }
  if (w.__kcAjaxGuard) return
  w.__kcAjaxGuard = true
  // Forms that check themselves (novalidate): an unticked consent box stops the submit before their
  // own handler runs (capture phase, on the document). Other forms: the browser stops it (required).
  document.addEventListener(
    'submit',
    (e) => {
      const form = e.target
      if (form instanceof HTMLFormElement && refuseUnticked([...form.querySelectorAll<HTMLInputElement>('input[data-kc-consent]')])) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  const original = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const url = new URL(raw, location.href)
      const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
      // Same site only: a custom header on a post to another site would need that site's permission (CORS).
      if (method === 'POST' && url.origin === location.origin && url.pathname === '/wp-admin/admin-ajax.php') {
        // A script that posts without a submit (a button's own click): the same consent check.
        const boxes = boxesForPost()
        if (refuseUnticked(boxes)) {
          return new Response(JSON.stringify({ success: false, data: { message: CONSENT_MESSAGE } }), { status: 400, headers: { 'Content-Type': 'application/json' } })
        }
        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
        if (trapFilled()) headers.set('x-kc-trap', '1')
        if (boxes.some((b) => b.checked)) headers.set('x-kc-consent', '1')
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
