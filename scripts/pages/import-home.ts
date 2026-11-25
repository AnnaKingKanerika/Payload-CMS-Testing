/**
 * Copies the kanerika.com home page into the CMS as a page built from sections (src/sections).
 *
 *   npx tsx scripts/pages/import-home.ts           import / update the "Home" page (path /home/, shown at /)
 *   npx tsx scripts/pages/import-home.ts --dry     only print what would be saved (no downloads)
 *   npx tsx scripts/pages/import-home.ts --clean   remove the media files this script downloaded
 *
 * Read-only towards WordPress: one GET for the page, then one GET per file the page uses
 * (3 s apart; files already in Media are reused). Nothing on kanerika.com is changed.
 * Running it again updates the page instead of creating a second one.
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { JSDOM, VirtualConsole } from 'jsdom'
import { getPayload, type Payload } from 'payload'

import { isMediaRef, SITE, type MediaRef } from './lib'
import { extractCardCarousel } from './home/cardCarousel'
import { extractCaseStudySlider } from './home/caseStudySlider'
import { extractContact } from './home/contact'
import { extractCtaBanner } from './home/ctaBanner'
import { extractFlipTabs } from './home/flipTabs'
import { extractHero } from './home/hero'
import { extractLogos } from './home/logos'
import { extractStackedCards } from './home/stackedCards'
import { extractTestimonials } from './home/testimonials'
import { extractToolTabs } from './home/toolTabs'
import { extractVideoCarousel } from './home/videoCarousel'

const WP_ID = 130674
const PAUSE_MS = 3000
// Accept image/webp: LiteSpeed then serves the page with links to the smaller .webp copies, as browsers get.
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page import)', Accept: 'text/html,application/xhtml+xml,image/webp,*/*;q=0.8' }
const LOG_FILE = path.resolve('wp-exports/import-log/home-page.json')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Extractor = (section: Element, html: string) => Record<string, unknown> | null
type SectionDef = { id: string; name: string; extract?: Extractor }

/**
 * The home page's top-level Elementor containers, in order, with the extractor for each.
 * Sections without an extractor yet are listed and skipped.
 */
const SECTIONS: SectionDef[] = [
  { id: 'ab0eebd', name: 'Hero slider', extract: extractHero },
  { id: 'ad799d2', name: 'Client logos', extract: extractLogos },
  { id: 'ba7e6a9', name: 'FLIP platform tabs', extract: extractFlipTabs },
  { id: '00c2eb0', name: 'AI agents (stacked cards)', extract: (s) => extractStackedCards(s) },
  { id: '29c64c0', name: 'Assessment / ROI tabs', extract: extractToolTabs },
  { id: '0cc54af', name: 'Customer success stories', extract: extractCaseStudySlider },
  { id: '3ddccd5', name: 'Industries carousel', extract: (s, h) => extractCardCarousel(s, h, 'industry') },
  { id: 'e929150', name: 'Testimonials and reviews', extract: extractTestimonials },
  { id: '5e45a7f', name: 'Microsoft funding banner', extract: extractCtaBanner },
  { id: 'a5388c5', name: 'Partnerships carousel', extract: (s, h) => extractCardCarousel(s, h, 'partner') },
  { id: '2e59436', name: 'Recognitions carousel', extract: (s, h) => extractCardCarousel(s, h, 'recognition') },
  { id: '9cf062d', name: 'Video carousel', extract: (s) => extractVideoCarousel(s) },
  { id: '48b0166', name: 'Contact form', extract: (s) => extractContact(s) },
]

type Log = { media: number[] }
const readLog = (): Log => (fs.existsSync(LOG_FILE) ? JSON.parse(fs.readFileSync(LOG_FILE, 'utf8')) : { media: [] })
const writeLog = (log: Log) => {
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true })
  fs.writeFileSync(LOG_FILE, JSON.stringify(log, null, 2))
}

let downloads = 0
/** Downloads a file into Media once; later runs (and other pages) reuse it by file name. */
async function toMedia(payload: Payload, log: Log, ref: MediaRef, dry: boolean): Promise<number | null> {
  const url = ref.__media.startsWith('/') ? `${SITE}${ref.__media}` : ref.__media
  const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
  const existing = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
  if (existing.docs[0]) return existing.docs[0].id as number
  if (dry) {
    console.log(`    would download ${url}`)
    return null
  }
  if (downloads++) await sleep(PAUSE_MS)
  const res = await fetch(url, { headers: UA })
  if (!res.ok) {
    console.log(`    ! download failed (${res.status}): ${url}`)
    return null
  }
  const data = Buffer.from(await res.arrayBuffer())
  const mimetype = res.headers.get('content-type')?.split(';')[0] || 'application/octet-stream'
  const alt = ref.alt || filename.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')
  const doc = await payload.create({
    collection: 'media',
    data: { alt, title: alt } as never,
    file: { data, mimetype, name: filename, size: data.length },
    overrideAccess: true,
  })
  log.media.push(doc.id as number)
  writeLog(log)
  console.log(`    downloaded ${filename} (${Math.round(data.length / 1024)} KB)`)
  return doc.id as number
}

/** Replaces every media reference in the section data with a Media ID (null if not available). */
async function resolveMedia(payload: Payload, log: Log, value: unknown, dry: boolean): Promise<unknown> {
  if (isMediaRef(value)) return toMedia(payload, log, value, dry)
  if (Array.isArray(value)) {
    const out = []
    for (const v of value) out.push(await resolveMedia(payload, log, v, dry))
    return out
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) out[k] = await resolveMedia(payload, log, v, dry)
    return out
  }
  return value
}

async function clean(payload: Payload) {
  const log = readLog()
  for (const id of log.media) await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
  console.log(`Removed ${log.media.length} media files.`)
  writeLog({ media: [] })
}

async function main() {
  const payload = await getPayload({ config })
  if (process.argv.includes('--clean')) return clean(payload)
  const dry = process.argv.includes('--dry')

  console.log(`Reading ${SITE}/ (GET)…`)
  const res = await fetch(`${SITE}/`, { headers: UA })
  if (!res.ok) throw new Error(`Could not read the home page (${res.status})`)
  const page = await res.text()
  // Elementor's per-element CSS (widths, heights, cards per view) is in LiteSpeed's combined
  // stylesheet: read it too (one more GET), so extractors can look values up in page + CSS.
  const cssHref = page.match(/<link[^>]+href=["']([^"']+\/litespeed\/css\/[^"']+\.css[^"']*)["']/)?.[1]
  const css = cssHref ? await (await fetch(cssHref, { headers: UA })).text().catch(() => '') : ''
  const html = `${page}\n${css}`
  // A silent console: jsdom cannot parse some of WordPress's CSS, which is not needed here.
  const doc = new JSDOM(page, { virtualConsole: new VirtualConsole() }).window.document
  const root = doc.querySelector(`[data-elementor-id="${WP_ID}"]`)
  if (!root) throw new Error('Elementor content of the home page not found')

  const log = readLog()
  const sections: Record<string, unknown>[] = []
  for (const def of SECTIONS) {
    const el = root.querySelector(`:scope > [data-id="${def.id}"]`)
    if (!el) {
      console.log(`  ! ${def.name}: container ${def.id} not found on the live page`)
      continue
    }
    if (!def.extract) {
      console.log(`  - ${def.name}: no section type yet, skipped`)
      continue
    }
    const data = def.extract(el, html)
    if (!data) continue
    console.log(`  + ${def.name}`)
    // blockName: the row title editors see in "Page Sections".
    sections.push({ ...((await resolveMedia(payload, log, data, dry)) as Record<string, unknown>), blockName: def.name })
  }

  // SEO values from the WordPress snapshot (Yoast), if the dry run downloaded it.
  const snapshot = path.resolve('wp-exports/cache/content-pages.json')
  const wp = fs.existsSync(snapshot)
    ? (JSON.parse(fs.readFileSync(snapshot, 'utf8')) as { id: number; date_gmt?: string; yoast_head_json?: Record<string, string> }[]).find((p) => p.id === WP_ID)
    : undefined
  const y = wp?.yoast_head_json ?? {}

  const data = {
    title: 'Home',
    slug: 'home',
    _status: 'published',
    publishedAt: wp?.date_gmt ? new Date(`${wp.date_gmt}Z`).toISOString() : undefined,
    wpId: WP_ID,
    sections,
    meta: { title: y.title, description: y.description, og: { title: y.og_title, description: y.og_description } },
  }
  if (dry) {
    console.log(JSON.stringify(data, null, 2))
    process.exit(0)
  }
  const { docs } = await payload.find({ collection: 'pages', where: { wpId: { equals: WP_ID } }, limit: 1, depth: 0, draft: true })
  const saved = docs[0]
    ? await payload.update({ collection: 'pages', id: docs[0].id, data: data as never, overrideAccess: true })
    : await payload.create({ collection: 'pages', data: data as never, overrideAccess: true })
  console.log(`Saved page #${saved.id} "${saved.title}" (${(saved as { path?: string }).path}) with ${sections.length} sections.`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
