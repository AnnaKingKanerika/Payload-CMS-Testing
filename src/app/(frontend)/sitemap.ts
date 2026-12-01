import type { MetadataRoute } from 'next'

import { getLinker, getPayloadClient, getSeoSettings } from '@/lib/site/data'
import { contentCollections, docPath, termPath } from '@/lib/site/routes'
import { absoluteUrl } from '@/lib/site/siteUrl'

/** Rebuilt at most once an hour (new posts appear within the hour). */
export const revalidate = 3600

/**
 * /sitemap.xml: the home page, every published post, page, case study, resource and webinar (not
 * those set to noindex in their SEO box), and the category listing pages. Empty while
 * "Discourage search engines" is on in Plugins → SEO Settings.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if ((await getSeoSettings()).noindexSite) return []
  const payload = await getPayloadClient()
  const linker = await getLinker()
  const seen = new Set<string>()
  const out: MetadataRoute.Sitemap = []
  const add = (path: string, lastModified?: string | null, priority?: number) => {
    const url = absoluteUrl(path)
    if (seen.has(url)) return
    seen.add(url)
    out.push({ url, lastModified: lastModified ? new Date(lastModified) : undefined, priority })
  }

  add('/', null, 1)
  for (const collection of contentCollections) {
    const { docs } = await payload.find({
      collection,
      where: { _status: { equals: 'published' } },
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
    })
    for (const doc of docs as unknown as (Record<string, unknown> & { updatedAt?: string; meta?: { robots?: { noindex?: boolean | null } } })[]) {
      if (doc.meta?.robots?.noindex) continue
      add(docPath(linker, collection, doc as never), doc.updatedAt, collection === 'pages' ? 0.8 : 0.6)
    }
  }
  for (const term of linker.categories.values()) {
    add(termPath(linker, 'categories', { id: term.id, slug: term.slug }), null, 0.5)
  }
  // Author pages: everyone who wrote or reviewed a published post.
  const people = new Set<number>()
  const { docs: posts } = await payload.find({ collection: 'posts', where: { _status: { equals: 'published' } }, depth: 0, limit: 0, pagination: false, overrideAccess: true, select: { author: true, reviewed_by: true } })
  for (const p of posts as unknown as { author?: number | null; reviewed_by?: number | null }[]) {
    if (typeof p.author === 'number') people.add(p.author)
    if (typeof p.reviewed_by === 'number') people.add(p.reviewed_by)
  }
  if (people.size) {
    const { docs: users } = await payload.find({ collection: 'users', where: { id: { in: [...people] } }, depth: 0, limit: 0, pagination: false, overrideAccess: true })
    for (const u of users as unknown as { slug?: string | null; updatedAt?: string }[]) if (u.slug) add(`/author/${u.slug}/`, u.updatedAt, 0.3)
  }
  return out
}
