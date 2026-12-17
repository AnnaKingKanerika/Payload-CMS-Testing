import config from '@payload-config'
import { getPayload } from 'payload'

import { mediaURL } from '@/components/site/Media'
import { getHomePage, getListingTemplate, resolvePath } from '@/lib/site/data'
import type { Media } from '@/payload-types'

/**
 * Data for the WordPress-style admin bar on the website (src/components/site/SiteAdminBar.tsx):
 * GET /next/admin-bar?path=/resources/blogs/  ->  who is logged in, the "+ New" menu and the
 * "Edit …" link for that page. Visitors who are not logged in get { user: null }.
 */

/** "+ New" menu, in WordPress's order. Only what the user may create is listed. */
const NEW_ITEMS = ['posts', 'pages', 'case-studies', 'webinars', 'checklists', 'data-sheets', 'pillar-pages', 'reuse-templates', 'media', 'users']

export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user, permissions } = await payload.auth({ headers: request.headers })
  const noStore = { headers: { 'Cache-Control': 'private, no-store' } }
  if (!user || user.collection !== 'users') return Response.json({ user: null }, noStore)

  const admin = payload.config.routes.admin
  const singular = (slug: string) => {
    const label = (payload.collections as Record<string, { config: { labels?: { singular?: unknown } } } | undefined>)[slug]?.config.labels?.singular
    return typeof label === 'string' ? label : slug
  }
  const editURL = (collection: string, id: number | string) => `${admin}/collections/${collection}/${id}`

  // "Edit …" for the page being viewed.
  const edit: { label: string; href: string }[] = []
  const path = new URL(request.url).searchParams.get('path') || '/'
  const segments = path.split('/').filter(Boolean).map(decodeURIComponent)
  try {
    if (!segments.length) {
      const home = await getHomePage()
      if (home) edit.push({ label: 'Edit Page', href: editURL('pages', home.id) })
    } else {
      const resolved = await resolvePath(segments)
      if (resolved.kind === 'doc') {
        edit.push({ label: `Edit ${singular(resolved.collection)}`, href: editURL(resolved.collection, resolved.doc.id) })
      } else if (resolved.kind === 'archive') {
        edit.push({ label: resolved.taxonomy === 'tags' ? 'Edit Tag' : 'Edit Category', href: editURL(resolved.taxonomy, resolved.term.id) })
        if (resolved.taxonomy === 'categories') {
          const template = await getListingTemplate(resolved.term.id)
          if (template) {
            const { docs } = await payload.find({
              collection: 'reuse-templates',
              where: { and: [{ templateType: { equals: 'listing' } }, { 'listing.categories': { in: [resolved.term.id] } }] },
              depth: 0,
              limit: 1,
              draft: true,
            })
            if (docs[0]) edit.push({ label: 'Edit Listing Template', href: editURL('reuse-templates', docs[0].id) })
          }
        }
      }
    }
  } catch {
    // An unknown path simply has no "Edit" link.
  }

  const newItems = NEW_ITEMS.filter((slug) => permissions?.collections?.[slug]?.create).map((slug) => ({
    label: slug === 'reuse-templates' ? 'Reuse Template' : singular(slug),
    href: `${admin}/collections/${slug}/create`,
  }))

  const pic = (user as { author_profile_picture?: number | Media | null }).author_profile_picture
  let avatar: string | null = null
  if (pic) {
    const media = typeof pic === 'object' ? pic : await payload.findByID({ collection: 'media', id: pic, depth: 0 }).catch(() => null)
    avatar = media ? mediaURL(media, 'thumbnail') : null
  }

  return Response.json(
    {
      // role: popups set to "Hide for logged in users" check it (src/components/site/popups).
      user: { name: (user as { name?: string | null }).name || user.email, email: user.email, avatar, role: (user as { role?: string | null }).role || null },
      admin,
      profile: `${admin}/account`,
      newItems,
      edit,
    },
    noStore,
  )
}
