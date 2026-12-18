import { after } from 'next/server'

import { absoluteUrl } from './siteUrl'

/**
 * Server response time (TTFB): a page with no cached copy is built while its visitor waits (about
 * 2 s); a cached one answers in about 0.1 s. Copies are dropped by every deploy and by saves
 * (siteCache.ts → cachePurge.ts), so the pages are built again right away, before a visitor asks:
 *
 * - after a save or "Clear cache": the cleared addresses (warmSoon, here, a few seconds later);
 * - after a deploy: every page of the site, by .github/workflows/warm-cache.yml, from the list at
 *   /next/warm-paths (sitePaths).
 */

const WARM_HEADER = 'x-kc-warm'
const MAX_PER_REQUEST = 30

/** Fetches the addresses (a few at a time) once the current request has answered. */
export function warmSoon(paths: string[]): void {
  const list = [...new Set(paths)].filter((p) => p.startsWith('/') && !p.startsWith('/api/') && !p.startsWith('/admin')).slice(0, MAX_PER_REQUEST)
  if (!list.length) return
  try {
    after(async () => {
      // The cleared copies are dropped when the request that cleared them ends: wait for that.
      await new Promise((r) => setTimeout(r, 3000))
      const queue = [...list]
      const worker = async () => {
        for (let p = queue.shift(); p; p = queue.shift()) {
          await fetch(absoluteUrl(p), { headers: { [WARM_HEADER]: '1' }, cache: 'no-store', signal: AbortSignal.timeout(30_000) })
            .then((r) => r.arrayBuffer())
            .catch(() => null)
        }
      }
      await Promise.all([worker(), worker(), worker()])
    })
  } catch {
    // Outside a Next.js request (import scripts): pages are built on their next visit.
  }
}

/** Every public address of the site: home, published documents, category listings. */
export async function sitePaths(): Promise<string[]> {
  // Loaded here: data.ts reads the Payload config, which loads the cache plugin that imports this file.
  const { getLinker, getPayloadClient } = await import('./data')
  const { contentCollections, docPath, termPath } = await import('./routes')
  const payload = await getPayloadClient()
  const linker = await getLinker()
  const out = new Set<string>(['/'])
  for (const collection of contentCollections) {
    const { docs } = await payload.find({
      collection,
      where: { _status: { equals: 'published' } },
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { slug: true, path: true, categories: true, author: true, publishedAt: true, createdAt: true } as never,
    })
    for (const doc of docs) out.add(docPath(linker, collection, doc as never))
  }
  for (const term of linker.categories.values()) out.add(termPath(linker, 'categories', { id: term.id, slug: term.slug }))
  return [...out]
}
