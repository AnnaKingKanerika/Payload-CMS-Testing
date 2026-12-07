/**
 * Webinars built in Elementor as landing pages of their own ("in a Day" workshops, FabCon...) were
 * first imported as Pages under a draft "Events & Webinars" page (import-elementor-pages.ts
 * --webinars). As Pages they had no Webinar Status, date or featured image, so the Events & Webinars
 * listing could not show them. This moves each into Events & Webinars, as in WordPress:
 *
 *   npx tsx scripts/wp-import/move-webinar-pages.ts           dry run: what would be created / removed
 *   npx tsx scripts/wp-import/move-webinar-pages.ts --write    create the webinars, then remove the pages
 *
 * Per page (a child of the page at /events-and-webinars/, with a WordPress ID):
 * - from the page as imported and checked: title, slug, Content (Elementor layout blocks), Elementor
 *   CSS, SEO, published date and status. The URL (/events-and-webinars/<slug>/) stays the same.
 * - from WordPress now (read only): Webinar Status, categories, tags, domains / industries / services,
 *   excerpt and the featured image (copied into Media if needed).
 * - from the kanerika.com listing card: date, start time and time zone (ACF, not in the WordPress API).
 * The webinar is created first, then the page removed; the draft parent page goes last, once empty.
 *
 * Also --statuses: webinars whose Webinar Status on live is still the one from the 2 Dec snapshot
 * but has since changed in WordPress get WordPress's status (a status the team changed in the CMS is
 * left alone).
 * Report: wp-exports/import-log/move-webinar-pages-<dry|write>.json.
 */
import 'dotenv/config'

import config from '@payload-config'
import { editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM, VirtualConsole } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type RichTextField } from 'payload'

import { SITE } from '../pages/lib'

import { importKit } from './import-kit'
import { politeGet } from './live'
import { postTags, postTerms } from './post-terms'
import { wpGet, wpGetAll } from './wp'

const WRITE = process.argv.includes('--write')
const STATUSES = process.argv.includes('--statuses')
const PARENT_PATH = '/events-and-webinars/'
const LOG_DIR = path.resolve('wp-exports/import-log')
const CREATED_FILE = path.join(LOG_DIR, 'move-webinar-pages-created.json')
const LISTING = `${SITE}/resources/events-and-webinars/`

type WP = {
  id: number
  slug: string
  status: string
  featured_media: number
  categories?: number[]
  tags?: number[]
  domains_tag?: number[]
  industries_tag?: number[]
  services_tag?: number[]
  'webinar-status'?: number[]
  excerpt?: { raw: string }
}
type Page = {
  id: number
  title: string
  slug: string
  path: string
  wpId?: string | number | null
  _status: 'draft' | 'published'
  publishedAt?: string | null
  content?: unknown
  meta?: Record<string, unknown> | null
  elementor?: { wpId?: number | null; bodyClasses?: string | null; css?: string | null } | null
}

/** "November 17, 2026" -> 2026-11-17 at midday UTC (as import-content-types.ts). */
const parseDate = (s?: string) => {
  if (!s) return undefined
  const d = new Date(`${s} 12:00 UTC`)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}
/** "9:00 am (EST)" -> time of day on 1 Jan 1970 UTC, and the zone. */
const parseTime = (s?: string) => {
  const m = s?.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i)
  if (!m) return { start: undefined, zone: undefined }
  const h = (Number(m[1]) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)
  return { start: new Date(Date.UTC(1970, 0, 1, h, Number(m[2] ?? 0))).toISOString(), zone: s?.match(/\(([A-Z]{2,5})\)/)?.[1] }
}

/** The kanerika.com listing's cards: slug -> date and time as shown ("To Be Announced" -> none). */
async function listingCards() {
  const res = await politeGet(LISTING)
  if (!res.ok) throw new Error(`could not read ${LISTING} (${res.status})`)
  const doc: Document = new JSDOM(await res.text(), { virtualConsole: new VirtualConsole() }).window.document
  const cards = new Map<string, { date?: string; time?: string }>()
  ;(Array.from(doc.querySelectorAll('.e-loop-item')) as Element[]).forEach((card) => {
    const slug = card.querySelector('a[href*="/events-and-webinars/"]')?.getAttribute('href')?.match(/events-and-webinars\/([^/]+)\//)?.[1]
    if (!slug || cards.has(slug)) return
    const text = (card.textContent ?? '').replace(/\s+/g, ' ')
    const date = text.match(/(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}/)?.[0]
    const time = text.match(/\d{1,2}:\d{2} ?[ap]m\s*\(?[A-Z]{2,5}\)?/i)?.[0]
    cards.set(slug, { date, time })
  })
  return cards
}

async function main() {
  fs.mkdirSync(LOG_DIR, { recursive: true })
  const payload = await getPayload({ config })
  const report = {
    mode: WRITE ? 'write' : 'dry',
    moved: [] as { wpId: number; page: number; webinar?: number; url: string; status: string; webinarStatus: string[]; date?: string; time?: string; image?: string }[],
    removedPages: [] as number[],
    statusFixes: [] as { webinar: number; slug: string; from: string[]; to: string[] }[],
    notes: [] as string[],
    errors: [] as string[],
  }

  // Webinar Status: WordPress term ID -> CMS term (id, name).
  const statuses = (await payload.find({ collection: 'webinar-statuses', pagination: false, depth: 0, overrideAccess: true })).docs as unknown as {
    id: number
    name: string
    wpId?: string | number | null
  }[]
  const statusOf = new Map(statuses.filter((s) => s.wpId).map((s) => [Number(s.wpId), s]))
  const statusIds = (wpIds: number[] = []) => {
    const out = wpIds.map((i) => statusOf.get(i))
    if (out.some((s) => !s)) report.notes.push(`Webinar Status #${wpIds.filter((i) => !statusOf.get(i)).join(', #')} not in the CMS`)
    return out.filter(Boolean) as { id: number; name: string }[]
  }

  const parent = (await payload.find({ collection: 'pages', where: { path: { equals: PARENT_PATH } }, depth: 0, draft: true, limit: 1, overrideAccess: true }))
    .docs[0] as unknown as Page | undefined
  const pages = parent
    ? ((await payload.find({ collection: 'pages', where: { parent: { equals: parent.id } }, pagination: false, depth: 0, overrideAccess: true }))
        .docs as unknown as Page[])
    : []
  console.log(parent ? `Parent page #${parent.id} (${parent._status}), ${pages.length} webinar pages under it` : `No page at ${PARENT_PATH}: nothing to move`)

  const created = fs.existsSync(CREATED_FILE) ? JSON.parse(fs.readFileSync(CREATED_FILE, 'utf8')) : { media: [] as number[], webinars: [] as number[] }
  const editorConfig = editorConfigFactory.fromField({
    field: payload.collections.webinars.config.flattenedFields.find((f) => f.name === 'content') as RichTextField,
  })
  const kit = await importKit(payload, { write: WRITE, created, createdFile: CREATED_FILE, editorConfig })
  const cards = pages.length ? await listingCards() : new Map()
  const tax = new Map((JSON.parse(fs.readFileSync('wp-exports/cache/tax-categories.json', 'utf8')) as { id: number; slug: string }[]).map((t) => [t.id, t.slug]))

  for (const page of pages) {
    const wpId = Number(page.wpId)
    try {
      if (!wpId) throw new Error(`page #${page.id} ${page.path} has no WordPress ID`)
      const exists = (await payload.find({
        collection: 'webinars',
        where: { or: [{ wpId: { equals: wpId } }, { slug: { equals: page.slug } }] },
        depth: 0,
        draft: true,
        limit: 1,
        overrideAccess: true,
      })).docs[0]
      if (exists) throw new Error(`a webinar with WordPress ID ${wpId} or slug "${page.slug}" already exists (#${exists.id}): page left as it is`)
      // Full page: the stored Content, SEO and Elementor CSS (the published version for a published page).
      const full = (await payload.findByID({ collection: 'pages', id: page.id, depth: 0, overrideAccess: true })) as unknown as Page
      const wp = (await wpGet<WP>(`/wp-json/wp/v2/webinars/${wpId}?context=edit`)).body
      const status = statusIds(wp['webinar-status'])
      const card = cards.get(page.slug) ?? {}
      const time = parseTime(card.time)
      if (!cards.has(page.slug)) report.notes.push(`${page.slug}: not on the kanerika.com listing, so no date or time`)

      let featuredImage: number | undefined
      let imageUrl: string | undefined
      if (wp.featured_media) {
        const m = (await wpGet<{ source_url: string; alt_text: string; title: { raw: string } }>(`/wp-json/wp/v2/media/${wp.featured_media}?context=edit`)).body
        imageUrl = m.source_url
        featuredImage = (await kit.ensureMedia(m.source_url, m.alt_text || m.title.raw || full.title))?.id
      }
      const terms = await postTerms(payload, wp)
      terms.missing.forEach((t) => report.notes.push(`${page.slug}: ${t} not in the CMS`))
      const tags = await postTags(payload, wp.tags ?? [], !WRITE)
      const catSlugs = (wp.categories ?? []).map((i) => tax.get(i)).filter(Boolean) as string[]
      const categories = catSlugs.length
        ? ((await payload.find({ collection: 'categories', where: { slug: { in: catSlugs } }, depth: 0, limit: 100, overrideAccess: true })).docs.map((d) => d.id) as number[])
        : []

      const { id: _metaId, ...meta } = (full.meta ?? {}) as Record<string, unknown>
      const data: Record<string, unknown> = {
        title: full.title,
        slug: full.slug,
        _status: full._status,
        publishedAt: full.publishedAt,
        wpId,
        content: full.content,
        elementor: { wpId: full.elementor?.wpId, bodyClasses: full.elementor?.bodyClasses, css: full.elementor?.css },
        meta,
        featuredImage,
        webinarStatus: status.map((s) => s.id),
        categories,
        tags: tags.ids.length ? tags.ids : undefined,
        domains: terms.domains,
        industries: terms.industries,
        services: terms.services,
        excerpt: wp.excerpt?.raw || undefined,
        webinar_date: parseDate(card.date),
        start_time: time.start,
        time_zone: time.zone,
      }
      const entry = { wpId, page: page.id, url: full.path, status: full._status, webinarStatus: status.map((s) => s.name), date: card.date, time: card.time, image: imageUrl } as (typeof report.moved)[number]
      report.moved.push(entry)
      console.log(`  ${full.path}  [${entry.webinarStatus.join(', ')}]  ${card.date ?? 'no date'} ${card.time ?? ''}`)
      if (!WRITE) continue

      const doc = await payload.create({ collection: 'webinars', data: data as never, draft: full._status !== 'published', overrideAccess: true })
      entry.webinar = doc.id as number
      created.webinars = [...(created.webinars ?? []), doc.id]
      fs.writeFileSync(CREATED_FILE, JSON.stringify(created, null, 1))
      await payload.delete({ collection: 'pages', id: page.id, overrideAccess: true })
      report.removedPages.push(page.id)
      console.log(`    -> webinar #${doc.id}; page #${page.id} removed`)
    } catch (e) {
      report.errors.push(`${page.path}: ${(e as Error).message}`)
      console.log(`  ERROR ${page.path}: ${(e as Error).message}`)
    }
  }

  // The draft parent page, once no page is left under it.
  if (parent && WRITE) {
    const left = (await payload.find({ collection: 'pages', where: { parent: { equals: parent.id } }, depth: 0, draft: true, limit: 1, overrideAccess: true })).totalDocs
    if (left) report.notes.push(`parent page #${parent.id} kept: ${left} page(s) still under it`)
    else {
      await payload.delete({ collection: 'pages', id: parent.id, overrideAccess: true })
      report.removedPages.push(parent.id)
      console.log(`Parent page #${parent.id} removed`)
    }
  }

  if (STATUSES) {
    // Statuses imported on 6 Dec came from the 2 Dec snapshot; WordPress may have changed since.
    const snapshot = new Map((JSON.parse(fs.readFileSync('wp-exports/cache/content-webinars.json', 'utf8')) as WP[]).map((p) => [p.id, p['webinar-status'] ?? []]))
    const webinars = (await payload.find({ collection: 'webinars', pagination: false, depth: 0, draft: true, overrideAccess: true })).docs as unknown as {
      id: number
      slug: string
      wpId?: string | null
      webinarStatus?: number[]
    }[]
    const key = (ids: number[]) => [...ids].sort((a, b) => a - b).join()
    // WordPress's statuses now, every webinar in one listing request.
    const current = new Map(
      (await wpGetAll<WP>('webinars', { status: 'publish,draft,pending,private,future', context: 'edit', _fields: 'id,webinar-status' })).map((p) => [p.id, p['webinar-status'] ?? []]),
    )
    for (const w of webinars) {
      const old = snapshot.get(Number(w.wpId))
      if (!old || key(statusIds(old).map((s) => s.id)) !== key(w.webinarStatus ?? [])) continue // changed in the CMS: left alone
      const now = current.get(Number(w.wpId))
      if (!now) continue
      const to = statusIds(now)
      if (key(to.map((s) => s.id)) === key(w.webinarStatus ?? [])) continue
      const name = (ids: number[]) => ids.map((i) => statuses.find((s) => s.id === i)?.name ?? `#${i}`)
      report.statusFixes.push({ webinar: w.id, slug: w.slug, from: name(w.webinarStatus ?? []), to: to.map((s) => s.name) })
      console.log(`  status ${w.slug}: ${name(w.webinarStatus ?? []).join(', ')} -> ${to.map((s) => s.name).join(', ')}`)
      if (WRITE) await payload.update({ collection: 'webinars', id: w.id, data: { webinarStatus: to.map((s) => s.id) } as never, overrideAccess: true })
    }
  }

  const file = path.join(LOG_DIR, `move-webinar-pages-${WRITE ? 'write' : 'dry'}.json`)
  fs.writeFileSync(file, JSON.stringify(report, null, 1))
  console.log(`\n${report.moved.length} to move, ${report.statusFixes.length} status fixes, ${report.errors.length} errors, ${report.notes.length} notes. Report: ${file}`)
  report.notes.forEach((n) => console.log(`  note: ${n}`))
  process.exit(report.errors.length ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
