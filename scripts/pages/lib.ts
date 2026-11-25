/**
 * Helpers for building page sections from a live kanerika.com page (Elementor HTML), used by the
 * page import scripts in scripts/pages/. Read-only: one GET for the page, then one GET per file used.
 */

/** A file to download into Media; replaced by its Media ID before saving. */
export type MediaRef = { __media: string; alt?: string }
export const isMediaRef = (v: unknown): v is MediaRef => Boolean(v && typeof v === 'object' && '__media' in (v as object))

export const SITE = 'https://kanerika.com'

/** Plain text of an element, whitespace collapsed. */
export const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()

/** Same-site links become paths (/contact-us/), so they work on any domain. */
export const relUrl = (href?: string | null) => {
  if (!href) return ''
  const h = href.trim()
  return h.replace(/^https?:\/\/(www\.)?kanerika\.com(?=\/|$)/i, '') || '/'
}

/** The real address of an image (lazy-loaded images keep it in data-src). */
export const imgSrc = (img: Element | null | undefined) => {
  if (!img) return ''
  const src = img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || img.getAttribute('src') || ''
  return src.startsWith('data:') ? '' : src
}

/** An image element → media reference (or null). */
export const media = (img: Element | null | undefined, alt?: string): MediaRef | null => {
  const src = imgSrc(img)
  if (!src) return null
  return { __media: src, alt: alt ?? img?.getAttribute('alt') ?? '' }
}

/** A URL → media reference (for videos, posters, background images). */
export const mediaUrl = (url?: string | null, alt = ''): MediaRef | null => (url ? { __media: url, alt } : null)

/** An Elementor button / link → linkField value. */
export const button = (a: Element | null | undefined, style?: string) => {
  if (!a) return null
  const label = text(a.querySelector('.elementor-button-text') ?? a)
  const url = relUrl(a.getAttribute('href'))
  if (!label && !url) return null
  return { label, url, newTab: a.getAttribute('target') === '_blank', ...(style ? { style } : {}) }
}

/** Elementor widget settings (data-settings JSON) of an element. */
export const settings = (el: Element | null | undefined): Record<string, unknown> => {
  try {
    return JSON.parse(el?.getAttribute('data-settings') ?? '{}')
  } catch {
    return {}
  }
}

/** Elementor element by its data-id. */
export const byId = (root: ParentNode, id: string) => root.querySelector(`[data-id="${id}"]`)

/** Text with the coloured part of a heading (a <span> inside it). */
export const headingWithHighlight = (h: Element | null | undefined) => {
  const span = h?.querySelector('span')
  return { text: text(h), highlight: span ? text(span) : '' }
}

/**
 * A CSS custom property set for an Elementor element in the page's inline CSS, e.g.
 * cssVar(html, 'b35f46b', '--width') → '50%'. Returns the first match (desktop rules come first).
 */
export const cssVar = (html: string, id: string, prop: string) => {
  const re = new RegExp(`elementor-element-${id}\\s*\\{[^}]*?${prop.replace(/[-]/g, '\\-')}:\\s*([^;}]+)`)
  return html.match(re)?.[1]?.trim() ?? ''
}
