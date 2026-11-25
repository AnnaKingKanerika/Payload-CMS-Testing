'use client'

/**
 * Ad / campaign tracking for form entries, like the hidden fields of kanerika.com's Elementor forms
 * (UTM Source / Medium / Campaign / Term / Content and GCLID). The values of the page a visitor
 * landed on are kept for the visit (sessionStorage), so a form on a later page still has them.
 */
export const TRACKING_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'] as const
export type Tracking = Partial<Record<(typeof TRACKING_KEYS)[number], string>>

const STORE = 'kc-tracking'

/** Saves the URL's tracking values (first landing page of the visit wins). */
export function captureTracking() {
  try {
    if (sessionStorage.getItem(STORE)) return
    const params = new URLSearchParams(window.location.search)
    const found: Tracking = {}
    for (const k of TRACKING_KEYS) {
      const v = params.get(k)?.trim()
      if (v) found[k] = v.slice(0, 200)
    }
    if (Object.keys(found).length) sessionStorage.setItem(STORE, JSON.stringify(found))
  } catch {
    // Private mode / storage blocked: nothing to keep.
  }
}

/** The tracking values for a form entry: this visit's landing values, else the current URL's. */
export function readTracking(): Tracking {
  captureTracking()
  try {
    return JSON.parse(sessionStorage.getItem(STORE) || '{}') as Tracking
  } catch {
    return {}
  }
}
