/**
 * Seeds the Reuse Template "Blog Listing" (type: Listing page) from the Elementor
 * "Blogs Template" on kanerika.com/resources/blogs/: the headings and the video library
 * (the YouTube feed's videos with their titles and dates). It is used on the Blogs category page.
 *
 *   npm run templates:seed-listing        (add --dry to only print what was found)
 *
 * Reads the public page with a plain GET; WordPress is not changed. Writes one template to the local
 * CMS (published). No images are imported: video thumbnails load from YouTube. Running it again
 * updates the template instead of duplicating it.
 */
import 'dotenv/config'

import config from '@payload-config'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'

const SOURCE = 'https://kanerika.com/resources/blogs/'
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS template import)' }
const TITLE = 'Blog Listing'
const CATEGORY_SLUG = 'blogs'

const clean = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim()

async function main() {
  const dry = process.argv.includes('--dry')
  console.log(`Reading ${SOURCE} (public page, read-only)…`)
  const html = await (await fetch(SOURCE, { headers: UA })).text()
  const doc = new JSDOM(html).window.document

  const latestHeading = clean(doc.querySelector('.latest-articles h1, .latest-articles .elementor-heading-title')?.textContent) || 'Latest Articles'
  const servicesLabel = clean(doc.querySelector('.blog_services_filter select option')?.textContent) || 'All Services'
  const vid = doc.querySelector('.vid-section')
  const videoHeading = clean(vid?.querySelector('h2')?.textContent) || 'Our Informative Video Library'
  const items = [...(vid?.querySelectorAll('.sby_item[data-video-id]') ?? [])].map((el) => {
    const seconds = Number(el.getAttribute('data-date'))
    return {
      title: clean(el.getAttribute('data-video-title')),
      url: `https://www.youtube.com/watch?v=${el.getAttribute('data-video-id')}`,
      date: seconds ? new Date(seconds * 1000).toISOString() : undefined,
    }
  })
  const channel = clean(vid?.querySelector('[data-user]')?.getAttribute('data-user')) || 'Kanerika Inc.'

  const listing = {
    latestHeading,
    perPage: 6,
    filters: { show: true, servicesLabel },
    videos: { heading: videoHeading, channel, items },
  }
  console.log(JSON.stringify(listing, null, 2))
  if (dry) return

  const payload = await getPayload({ config })
  const { docs: cats } = await payload.find({ collection: 'categories', where: { slug: { equals: CATEGORY_SLUG } }, limit: 1, depth: 0 })
  if (!cats[0]) throw new Error(`No "${CATEGORY_SLUG}" category in the CMS yet.`)

  const body = { title: TITLE, templateType: 'listing', listing: { ...listing, categories: [cats[0].id] }, _status: 'published' as const }
  const { docs } = await payload.find({ collection: 'reuse-templates', where: { title: { equals: TITLE } }, limit: 1, depth: 0, draft: true })
  const saved = docs[0]
    ? await payload.update({ collection: 'reuse-templates', id: docs[0].id, data: body as never, overrideAccess: true })
    : await payload.create({ collection: 'reuse-templates', data: body as never, overrideAccess: true })
  console.log(`Saved "${TITLE}" (#${saved.id}) with ${items.length} videos, used on /${CATEGORY_SLUG}/ category pages.`)
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)
