/**
 * Puts the YouTube feeds (Plugins → YouTube Feeds) where kanerika.com shows them:
 *  - Blogs (Reuse Template "Blog Listing"): the "Our Informative Video Library" section shows
 *    WordPress feed 9 instead of the videos listed by hand (they stay saved, unused).
 *  - Videos (category "videos"): a new "Videos Listing" template with the "Video tabs" layout, as
 *    WordPress's archive template 74799: "Video Hub" banner, then one tab per feed.
 * Feeds are found by their WordPress number (wpFeedId). Never overwrites: a template that already
 * has a feed / exists is left as it is. Tabs whose feed is not in the CMS yet are skipped.
 *
 *   npx tsx scripts/youtube/setup-listing-feeds.ts [--dry]
 *
 * WordPress is only read (the two banner images, GET).
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

import { mediaResolver } from '../pages/elementor/assets'

const DRY = process.argv.includes('--dry')

const BLOG_FEED = 9
const VIDEO_TABS: { label: string; wpFeed: number }[] = [
  { label: 'Case Studies', wpFeed: 3 },
  { label: 'Product Demos', wpFeed: 4 },
  { label: 'Migration', wpFeed: 18 },
  { label: 'Pre-Migration Utility', wpFeed: 20 },
  { label: 'Leaders Speak', wpFeed: 17 },
  { label: 'AI Agents', wpFeed: 19 },
  { label: 'AI, Analytics & Automation', wpFeed: 21 },
]
const BANNER = {
  eyebrow: 'Video Hub',
  heading: 'Visual Insights: Our Solutions at Work',
  image: 'https://kanerika.com/wp-content/uploads/2026/11/Video-Library-banner-image.webp',
  imageMobile: 'https://kanerika.com/wp-content/uploads/2026/11/Video-Library-banner-image-mobile.webp',
}

async function feedId(payload: Payload, wp: number) {
  const doc = (await payload.find({ collection: 'youtube-feeds', where: { wpFeedId: { equals: wp } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  return (doc as { id: number } | undefined)?.id ?? null
}

async function main() {
  const payload = await getPayload({ config })

  // Blogs: the video library from feed 9.
  const blog = (await payload.find({ collection: 'reuse-templates', where: { title: { equals: 'Blog Listing' } }, limit: 1, depth: 0, draft: true, overrideAccess: true }))
    .docs[0] as { id: number; listing?: { videos?: Record<string, unknown> } & Record<string, unknown> } | undefined
  const blogFeed = await feedId(payload, BLOG_FEED)
  if (!blog) console.log('Blogs: no "Blog Listing" template')
  else if (!blogFeed) console.log(`Blogs: feed ${BLOG_FEED} is not in the CMS`)
  else if (blog.listing?.videos?.feed) console.log(`Blogs: template #${blog.id} already has a feed: left as it is`)
  else {
    console.log(`Blogs: template #${blog.id} → video library from feed #${blogFeed} (WordPress ${BLOG_FEED})`)
    if (!DRY)
      await payload.update({
        collection: 'reuse-templates',
        id: blog.id,
        data: { listing: { ...blog.listing, videos: { ...blog.listing?.videos, feed: blogFeed } } } as never,
        overrideAccess: true,
        draft: false,
      })
  }

  // Videos: a "Video tabs" listing template for the videos category.
  const category = (await payload.find({ collection: 'categories', where: { wpId: { equals: 656 } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number; name: string } | undefined
  if (!category) return void console.log('Videos: category "videos" (WordPress 656) is not in the CMS')
  const existing = (await payload.find({ collection: 'reuse-templates', where: { and: [{ templateType: { equals: 'listing' } }, { 'listing.categories': { in: [category.id] } }] }, limit: 1, depth: 0, draft: true, overrideAccess: true })).docs[0] as { id: number; title?: string } | undefined
  if (existing) return void console.log(`Videos: category already has a listing template (#${existing.id} "${existing.title}"): left as it is`)

  const tabs: { label: string; feed: number }[] = []
  for (const t of VIDEO_TABS) {
    const id = await feedId(payload, t.wpFeed)
    if (id) tabs.push({ label: t.label, feed: id })
    else console.log(`Videos: tab "${t.label}" skipped: feed ${t.wpFeed} is not in the CMS`)
  }
  const media = mediaResolver(payload, DRY)
  const image = await media(BANNER.image, 'Video Library banner')
  const imageMobile = await media(BANNER.imageMobile, 'Video Library banner on phones')
  console.log(`Videos: new "Videos Listing" for category #${category.id}: ${tabs.length} tabs (${tabs.map((t) => t.label).join(', ')}); banner images ${image ? `#${image.id}` : DRY ? '(uploaded on the real run)' : 'missing'}`)
  if (DRY) return
  const doc = await payload.create({
    collection: 'reuse-templates',
    data: {
      title: 'Videos Listing',
      templateType: 'listing',
      _status: 'published',
      listing: {
        categories: [category.id],
        layout: 'videos',
        banner: { eyebrow: BANNER.eyebrow, heading: BANNER.heading, image: image?.id, imageMobile: imageMobile?.id, buttonUrl: '' },
        videoTabs: { tabs },
        videos: { items: [] },
      },
    } as never,
    overrideAccess: true,
  })
  console.log(`Videos: saved template #${(doc as { id: number }).id}`)
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('ERR', e instanceof Error ? e.stack : e)
    process.exit(1)
  })
