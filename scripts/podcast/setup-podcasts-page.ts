/**
 * Puts the podcast plugin (Tools → Podcast Episodes) on the Podcasts page (/resources/podcasts/):
 *  1. adds "The Digital Shift by Kanerika" (RSS feed below) if there is no podcast yet;
 *  2. on the page, replaces the Spotify players WordPress had added by hand (156 "HTML" widgets and
 *     their Load More script, in the container #spoti-grid-play-cus-id) with one "HTML" widget
 *     holding [podcast-feed id=N]. The container stays, so "Start Listening" (#spoti-grid-play-cus-id)
 *     still scrolls to the episodes. WordPress's "Load More" button for those players (an "HTML"
 *     widget with #load-more-spoti and its script, after the container) is removed too. Nothing else
 *     on the page changes.
 *
 *   npx tsx scripts/podcast/setup-podcasts-page.ts [--dry]
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

const DRY = process.argv.includes('--dry')
const PAGE_PATH = '/resources/podcasts/'
const GRID_ID = 'spoti-grid-play-cus-id'
const FEED = {
  name: 'The Digital Shift by Kanerika',
  feedUrl: 'https://feed.podbean.com/marketingfy/feed.xml',
  listenUrl: 'https://open.spotify.com/show/0W8JgebHNXKemxf3qh5r4t',
  listenText: 'Listen on Spotify',
}

type LexNode = { type?: string; fields?: Record<string, unknown>; children?: LexNode[] }
type Lex = { root: LexNode }

/** The elContainer whose HTML id is GRID_ID, anywhere in the page. */
function findGrid(nodes: LexNode[] | undefined): LexNode | null {
  for (const n of nodes ?? []) {
    if (n.type === 'block' && n.fields?.blockType === 'elContainer') {
      if (n.fields.htmlId === GRID_ID) return n
      const inner = findGrid((n.fields.content as Lex | undefined)?.root?.children)
      if (inner) return inner
    }
  }
  return null
}

/** Removes the "HTML" widgets holding WordPress's Load More button for the players; how many. */
function dropOldLoadMore(nodes: LexNode[] | undefined): number {
  if (!nodes) return 0
  let n = 0
  for (let i = nodes.length - 1; i >= 0; i--) {
    const f = nodes[i].fields
    if (nodes[i].type !== 'block' || !f) continue
    if (f.blockType === 'elWidget' && /load-more-spoti/.test(String(f.html ?? ''))) {
      nodes.splice(i, 1)
      n++
    } else if (f.blockType === 'elContainer') n += dropOldLoadMore((f.content as Lex | undefined)?.root?.children)
  }
  return n
}

async function main() {
  const payload = await getPayload({ config })

  // 1. The podcast.
  let feed = (await payload.find({ collection: 'podcast-feeds', limit: 1, depth: 0, overrideAccess: true, where: { feedUrl: { equals: FEED.feedUrl } } })).docs[0] as { id: number } | undefined
  if (feed) console.log(`Podcast: #${feed.id} already set up`)
  else if (DRY) console.log(`Podcast: would add "${FEED.name}" (${FEED.feedUrl})`)
  else {
    feed = (await payload.create({ collection: 'podcast-feeds', data: FEED as never, overrideAccess: true })) as unknown as { id: number }
    console.log(`Podcast: added #${feed.id} "${FEED.name}"`)
  }

  // 2. The page.
  const page = (await payload.find({ collection: 'pages', where: { path: { equals: PAGE_PATH } }, limit: 1, depth: 0, draft: true, overrideAccess: true })).docs[0] as
    | { id: number; _status?: string; content?: Lex }
    | undefined
  if (!page?.content) throw new Error(`No page at ${PAGE_PATH}`)
  const grid = findGrid(page.content.root.children)
  if (!grid) throw new Error(`The page has no container #${GRID_ID}`)
  const inner = grid.fields!.content as Lex
  const kids = inner.root.children ?? []
  const widgets = kids.filter((k) => k.type === 'block')
  const shortcode = `[podcast-feed id=${feed?.id ?? 'N'}]`
  const done = widgets.length === 1 && String(widgets[0].fields?.html ?? '').includes('[podcast-feed')
  const loadMore = dropOldLoadMore(page.content.root.children)
  if (done) console.log(`Page #${page.id}: already shows ${String(widgets[0].fields?.html).trim()}`)
  else {
    const spotify = widgets.filter((w) => /open\.spotify\.com\/embed\/episode/.test(String(w.fields?.html ?? ''))).length
    console.log(`Page #${page.id}: container #${GRID_ID} has ${widgets.length} widgets (${spotify} Spotify players) → one HTML widget "${shortcode}"`)
  }
  console.log(`Page #${page.id}: ${loadMore} old Load More widget(s) to remove`)
  if (DRY || !feed || (done && !loadMore)) return

  const first = widgets[0]
  if (done) {
    await payload.update({ collection: 'pages', id: page.id, data: { content: page.content } as never, overrideAccess: true, draft: page._status !== 'published', depth: 0 })
    console.log(`Page #${page.id}: saved (${page._status})`)
    return
  }
  const widget: LexNode = {
    ...first,
    fields: {
      ...first.fields,
      id: `pcf${feed.id}${Date.now().toString(36)}`,
      blockName: '',
      widgetType: 'html',
      elementId: 'kcpodcast',
      htmlId: undefined,
      classes: 'elementor-widget elementor-widget-html',
      html: shortcode,
      dataSettings: undefined,
    },
  }
  inner.root.children = [widget]
  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { content: page.content } as never,
    overrideAccess: true,
    draft: page._status !== 'published',
    depth: 0,
  })
  console.log(`Page #${page.id}: saved (${page._status})`)
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('ERR', e instanceof Error ? e.message : e)
    process.exit(1)
  })
