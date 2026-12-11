/**
 * Videos page (/resources/videos/): the "Product Demos" tab, as on kanerika.com (second, after Case
 * Studies). Its YouTube feed ("Kanerika Product Demos (Videos page)", Smash Balloon feed 4) pointed
 * at a playlist that is no longer public; it now shows the "FLIP by Kanerika" playlist the team gave
 * (PLfbEcSIKEtQc). The tab is added to the "Video tabs" listing template if it is not there yet.
 * Nothing else changes.
 *
 *   npx tsx scripts/videos/setup-product-demos.ts [--dry]
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

const DRY = process.argv.includes('--dry')
const PLAYLIST = 'https://www.youtube.com/playlist?list=PLfbEcSIKEtQc'
const WP_FEED = 4
const LABEL = 'Product Demos'
const AFTER = 'Case Studies'

const payload = await getPayload({ config })

const feed = (await payload.find({ collection: 'youtube-feeds', where: { wpFeedId: { equals: WP_FEED } }, depth: 0, limit: 1 })).docs[0] as
  | { id: number; name: string; source?: string }
  | undefined
if (!feed) throw new Error(`no YouTube feed for Smash Balloon feed ${WP_FEED}`)
if (feed.source === PLAYLIST) console.log(`Feed #${feed.id} "${feed.name}": already ${PLAYLIST}`)
else if (DRY) console.log(`Feed #${feed.id} "${feed.name}": would change ${feed.source} → ${PLAYLIST}`)
else {
  await payload.update({ collection: 'youtube-feeds', id: feed.id, data: { source: PLAYLIST } as never, overrideAccess: true })
  console.log(`Feed #${feed.id} "${feed.name}": now ${PLAYLIST}`)
}

type Tab = { id?: string; label?: string; feed?: number | { id: number } }
const templates = (await payload.find({ collection: 'reuse-templates', limit: 100, depth: 0, draft: true, pagination: false })).docs as unknown as {
  id: number
  title: string
  listing?: { videoTabs?: { tabs?: Tab[] } } & Record<string, unknown>
}[]
const withTabs = templates.filter((t) => t.listing?.videoTabs?.tabs?.length)
if (!withTabs.length) throw new Error('no "Video tabs" listing template found')
for (const t of withTabs) {
  const tabs = t.listing!.videoTabs!.tabs!.map((x) => ({ ...x, feed: typeof x.feed === 'object' ? x.feed.id : x.feed }))
  if (tabs.some((x) => x.label === LABEL || x.feed === feed.id)) {
    console.log(`Template #${t.id} "${t.title}": already has the ${LABEL} tab`)
    continue
  }
  const at = tabs.findIndex((x) => x.label === AFTER)
  tabs.splice(at >= 0 ? at + 1 : tabs.length, 0, { label: LABEL, feed: feed.id })
  if (DRY) {
    console.log(`Template #${t.id} "${t.title}": would add the ${LABEL} tab → ${tabs.map((x) => x.label).join(' | ')}`)
    continue
  }
  await payload.update({ collection: 'reuse-templates', id: t.id, data: { listing: { ...t.listing, videoTabs: { ...t.listing!.videoTabs, tabs } } } as never, overrideAccess: true })
  console.log(`Template #${t.id} "${t.title}": added the ${LABEL} tab → ${tabs.map((x) => x.label).join(' | ')}`)
}
process.exit(0)
