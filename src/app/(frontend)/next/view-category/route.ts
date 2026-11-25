import config from '@payload-config'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { getLinker } from '@/lib/site/data'
import { termPath } from '@/lib/site/routes'

/**
 * Opened by the "View listing page" button on a category in the admin: /next/view-category?id=3.
 * Sends the browser to the category's public listing page (Settings > Permalinks decides the URL,
 * e.g. /resources/blogs/), so the admin never has to rebuild URLs itself.
 */
export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return new Response('Missing id.', { status: 400 })
  const payload = await getPayload({ config })
  const category = await payload
    .findByID({ collection: 'categories', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!category?.slug) return new Response('Category not found.', { status: 404 })
  redirect(termPath(await getLinker(), 'categories', { id: category.id, slug: category.slug }))
}
