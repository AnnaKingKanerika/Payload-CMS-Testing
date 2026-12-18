import { revalidatePath, revalidateTag } from 'next/cache'

import { REDIRECTS_TAG } from '@/lib/redirects/tags'

import { warmSoon } from './warm'

/**
 * The website's caches, from small to large (the admin bar's "Clear cache" menu and the automatic
 * clearing after saves, src/lib/site/siteCache.ts):
 *
 * - one page: its cached HTML, rebuilt on the next visit;
 * - a section: a page and everything under its address (a listing and its /page/2/...);
 * - redirect rules and the YouTube / podcast feeds: data the pages read, not the pages;
 * - the whole website: every cached page (header, footer, menus and templates are on all of them).
 *
 * Every function is a no-op outside a Next.js request (import scripts): there pages rebuild on their
 * own within the hour. Cleared pages are built again a few seconds later (warm.ts), so the next
 * visitor gets a cached page, not a 2 s wait.
 */

export const FEEDS_TAG = 'feeds'

const run = (fn: () => void): boolean => {
  try {
    fn()
    return true
  } catch {
    return false
  }
}

/** "/blogs/x" and "/blogs/x/": both spellings, so the cached entry is found whichever was stored. */
const spellings = (path: string) => {
  const p = path.startsWith('/') ? path : `/${path}`
  if (p === '/') return ['/']
  const bare = p.replace(/\/+$/, '')
  return [bare, `${bare}/`]
}

/** A web address typed by a person ("https://site/blogs/x/?a=1#b", "blogs/x") → "/blogs/x/". */
export function toSitePath(input: string): string | null {
  const raw = input.trim()
  if (!raw) return null
  let path = raw
  try {
    if (/^https?:\/\//i.test(raw)) path = new URL(raw).pathname
  } catch {
    return null
  }
  path = path.split(/[?#]/)[0]
  if (!path.startsWith('/')) path = `/${path}`
  if (/\.\.|\/\/|[<>"\s]/.test(path) || path.startsWith('/admin') || path.startsWith('/api/')) return null
  return path === '/' || path.endsWith('/') || /\.[a-z0-9]+$/i.test(path) ? path : `${path}/`
}

export const purgePage = (path: string) => run(() => (spellings(path).forEach((p) => revalidatePath(p)), warmSoon([spellings(path).pop()!])))

export const purgeSection = (path: string) => run(() => (spellings(path).forEach((p) => revalidatePath(p, 'layout')), warmSoon([spellings(path).pop()!])))

export const purgeRedirects = () => run(() => revalidateTag(REDIRECTS_TAG, 'max'))

export const purgeFeeds = () => run(() => revalidateTag(FEEDS_TAG, 'max'))

// The home page is built again at once; the other pages on their next visit (or the deploy warm-up).
export const purgeWholeSite = () => run(() => (revalidatePath('/', 'layout'), warmSoon(['/'])))
