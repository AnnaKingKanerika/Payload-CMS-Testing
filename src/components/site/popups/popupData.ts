import type { PopupData } from './types'

/**
 * A popup's content (/next/popups/<slug>), fetched once per page load and shared: the window and
 * the early fetch PopupTriggers makes before a popup opens by itself both use it.
 */
const cache = new Map<string, Promise<PopupData | null>>()

export function popupData(slug: string): Promise<PopupData | null> {
  let p = cache.get(slug)
  if (!p) {
    p = fetch(`/next/popups/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<PopupData>) : null))
      .then((d) => (d?.slides?.length ? d : null))
      .catch(() => null)
      // Not kept when it failed, so the next open tries again.
      .then((d) => (d ? d : (cache.delete(slug), null)))
    cache.set(slug, p)
  }
  return p
}
