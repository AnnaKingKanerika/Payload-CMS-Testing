import config from '@payload-config'
import { cookies, draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { getLinker, TEMPLATE_PREVIEW_COOKIE } from '@/lib/site/data'
import { contentCollections, docPath, termPath, type ContentCollection } from '@/lib/site/routes'

const TEMPLATES = 'reuse-templates'

/**
 * Opened by the admin's "Preview" button and Live Preview: /next/preview?collection=posts&id=12.
 * Logged-in CMS users only. Turns on Next.js draft mode, then sends the browser to the
 * document's real URL, so the page renders with the latest draft.
 * For a Reuse Template (header, footer) it opens the home page showing that template.
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const collection = url.searchParams.get('collection')
  const id = url.searchParams.get('id')

  const isTemplate = collection === TEMPLATES
  if (!collection || !id || (!isTemplate && !contentCollections.includes(collection as ContentCollection))) {
    return new Response('Missing or unknown collection or id.', { status: 400 })
  }

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) {
    return new Response('Log in to the CMS to preview drafts.', { status: 403 })
  }

  let doc: Record<string, unknown>
  try {
    doc = (await payload.findByID({
      collection: collection as ContentCollection | 'reuse-templates',
      id,
      draft: true,
      depth: 1,
      overrideAccess: false,
      user,
    })) as unknown as Record<string, unknown>
  } catch {
    return new Response('Document not found.', { status: 404 })
  }

  const draft = await draftMode()
  draft.enable()

  const jar = await cookies()
  if (isTemplate) {
    jar.set(TEMPLATE_PREVIEW_COOKIE, String(doc.id), { httpOnly: true, sameSite: 'lax', path: '/' })
    // A blog listing template opens the first category page it is used on.
    const listing = doc.listing as { categories?: unknown[] } | null | undefined
    const first = listing?.categories?.find((c): c is { id: number; slug: string } => !!c && typeof c === 'object')
    // A post page template opens the newest post of its first category.
    if (doc.templateType === 'single') {
      const single = doc.single as { categories?: unknown[] } | null | undefined
      const cat = single?.categories?.map((c) => (c && typeof c === 'object' ? (c as { id: number }).id : c)).find((c) => typeof c === 'number')
      const { docs } = cat
        ? await payload.find({ collection: 'posts', where: { categories: { in: [cat] } }, sort: '-publishedAt', limit: 1, depth: 0, draft: true, overrideAccess: true })
        : { docs: [] }
      redirect(docs[0] ? docPath(await getLinker(), 'posts', docs[0]) : '/')
    }
    redirect(doc.templateType === 'listing' && first ? termPath(await getLinker(), 'categories', first) : '/')
  }
  // Previewing a page or post: show the templates that are live, not one previewed earlier.
  jar.delete(TEMPLATE_PREVIEW_COOKIE)
  redirect(docPath(await getLinker(), collection, doc))
}
