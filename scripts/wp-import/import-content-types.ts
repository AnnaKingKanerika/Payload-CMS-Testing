/**
 * WordPress custom post types -> CMS: Events & Webinars, Case Studies, Checklists, Data Sheets and
 * Knowledge Hub (pillar pages).
 *
 *   npx tsx scripts/wp-import/import-content-types.ts                        dry run, snapshot only (no request to kanerika.com)
 *   npx tsx scripts/wp-import/import-content-types.ts --live                 dry run that also reads the live pages
 *   npx tsx scripts/wp-import/import-content-types.ts --live --write         import
 *   ... --types=webinars,case-studies  --ids=1,2  --limit=10
 *
 * Rules (memory: wp-migration-rules, vercel-is-master-db), as for the blog import:
 * - WordPress is only read (GET, 3 s apart). Only files the items use are copied into Media.
 * - An item already in the CMS (same WordPress ID or slug) is never changed: the team edits there.
 * - Published items must keep their URL (the live permalink); WordPress drafts come in as drafts.
 * - Links to kanerika.com pages become relative.
 * Where the content comes from:
 * - Checklists, Data Sheets, Knowledge Hub: the snapshot (wp-exports/cache/content-*.json), converted
 *   like the blogs (gutenberg.ts). The checklist PDF is not in the snapshot: --live looks it up in the
 *   public media library by title (please confirm those).
 * - Webinars and Case Studies keep their fields in ACF, which WordPress does not expose: --live reads
 *   them from the published page (samples/webinars.ts, samples/case-study.ts). Drafts have no public
 *   page: webinar drafts get the snapshot's text as Content; case study drafts only title, image, terms.
 *   Webinars built as landing pages of their own (not the webinar layout) are listed, not copied.
 * Report: wp-exports/import-log/content-types-<dry|write>.json; created items: content-types-created.json.
 */
import 'dotenv/config'

import config from '@payload-config'
import { editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM, VirtualConsole } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload, type RichTextField } from 'payload'

import { getLinker } from '../../src/lib/site/data'
import { docPath } from '../../src/lib/site/routes'
import { SITE, type MediaRef } from '../pages/lib'

import { convertBlocks, parseBlocks, rootOf } from './gutenberg'
import { importKit, relativeLinks } from './import-kit'
import { fetchLive, politeGet } from './live'
import { postTags, postTerms } from './post-terms'
import { extractCaseStudy } from './samples/case-study'
import { extractWebinar } from './samples/webinars'

const LOG_DIR = path.resolve('wp-exports/import-log')
const CREATED_FILE = path.join(LOG_DIR, 'content-types-created.json')
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const WRITE = process.argv.includes('--write')
const LIVE = process.argv.includes('--live')
if (WRITE && !LIVE) throw new Error('--write needs --live (webinar and case study fields come from the live pages)')

const TYPES = [
  { cms: 'webinars', wp: 'webinars', label: 'Events & Webinars' },
  { cms: 'case-studies', wp: 'case-study', label: 'Case Studies' },
  { cms: 'checklists', wp: 'checklist', label: 'Checklists' },
  { cms: 'data-sheets', wp: 'datasheet-page', label: 'Data Sheets' },
  { cms: 'pillar-pages', wp: 'knowledge-hub', label: 'Knowledge Hub' },
] as const
type Cms = (typeof TYPES)[number]['cms']

type WPItem = {
  id: number
  date_gmt: string
  slug: string
  status: string
  link: string
  author?: number
  title: { raw: string }
  content?: { raw: string }
  excerpt?: { raw: string }
  featured_media: number
  categories?: number[]
  tags?: number[]
  domains_tag?: number[]
  industries_tag?: number[]
  services_tag?: number[]
  'webinar-status'?: number[]
  acf?: Record<string, unknown> | unknown[]
  meta?: Record<string, unknown>
  yoast_head_json?: { title?: string; description?: string; og_title?: string; og_description?: string; robots?: { index?: string; follow?: string } }
}
type WPMedia = { id: number; alt_text: string; title: { raw: string }; source_url: string }
type Created = { media: number[]; docs: { collection: string; wpId: number; id: number }[] }

const cache = <T>(name: string): T => JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache', `${name}.json`), 'utf8'))
const readJson = <T>(file: string, fallback: T): T => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback)

/** "November 17, 2026" -> 2026-11-17 (midday UTC, so every time zone shows the same day). */
const parseDate = (s: string) => {
  const d = new Date(`${s.replace(/(\d+)(st|nd|rd|th)/, '$1')} 12:00 UTC`)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}
/** "11:00 am (EST)" / "11:00 am - 12:00 pm" -> start, end (times of day, stored on 1 Jan 1970 UTC) and zone. */
const parseTime = (s: string) => {
  const times = [...s.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/gi)].map((m) => {
    const h = (Number(m[1]) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)
    return new Date(Date.UTC(1970, 0, 1, h, Number(m[2] ?? 0))).toISOString()
  })
  const zone = s.match(/\(([A-Z]{2,5})\)|\b(EST|EDT|PST|PDT|CST|CDT|MST|MDT|IST|GMT|UTC|CET|BST)\b/)
  return { start: times[0], end: times[1], zone: zone?.[1] ?? zone?.[2] }
}

async function main() {
  fs.mkdirSync(LOG_DIR, { recursive: true })
  const payload = await getPayload({ config })
  const created = readJson<Created>(CREATED_FILE, { media: [], docs: [] })
  const reusableMap = readJson<Record<string, number>>(path.join(LOG_DIR, 'wp-blocks-map.json'), {})
  const only = (arg('types') ?? TYPES.map((t) => t.cms).join(',')).split(',')
  const ids = (arg('ids') ?? '').split(',').map(Number).filter(Boolean)
  const limit = Number(arg('limit') ?? 0)
  const linker = await getLinker()
  const wpMedia = new Map(cache<WPMedia[]>('media-used').map((m) => [m.id, m]))
  const users = new Map(
    ((await payload.find({ collection: 'users', pagination: false, depth: 0, overrideAccess: true, select: { wpId: true } })).docs as unknown as { id: number; wpId?: string | null }[])
      .filter((u) => u.wpId)
      .map((u) => [Number(u.wpId), u.id]),
  )
  const editorOf = (cms: Cms) =>
    editorConfigFactory.fromField({ field: payload.collections[cms].config.flattenedFields.find((f) => f.name === 'content') as RichTextField })
  const defaultEditor = await editorConfigFactory.default({ config: payload.config })

  const report = {
    mode: `${WRITE ? 'write' : 'dry'}${LIVE ? ' + live pages' : ' (snapshot only)'}`,
    types: {} as Record<string, { wordpress: number; skipped: number; ready: Record<string, number> }>,
    skipped: [] as { type: string; wpId: number; slug: string; why: string }[],
    imported: [] as { type: string; wpId: number; id?: number; url: string; status: string }[],
    urlMismatch: [] as { type: string; wpId: number; live: string; cms: string }[],
    notCopied: [] as { type: string; wpId: number; url: string; why: string }[],
    notes: [] as { type: string; wpId: number; note: string }[],
    missingTerms: {} as Record<string, number>,
    newTags: new Set<string>(),
    blocks: {} as Record<string, number>,
    errors: [] as { type: string; wpId: number; error: string }[],
    filesToDownload: 0,
    pendingLiveReads: 0,
  }
  const count = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1)
  const kit = await importKit(payload, {
    write: WRITE,
    created,
    createdFile: CREATED_FILE,
    editorConfig: editorOf('webinars'),
    reusable: (ref) => reusableMap[String(ref)],
    note: (k) => count(report.blocks, k),
  })
  const save = () => fs.writeFileSync(CREATED_FILE, JSON.stringify(created, null, 1))

  /** A file on kanerika.com (MediaRef or address) -> Media ID. */
  const mediaId = async (ref: MediaRef | string | null | undefined, alt = '') => {
    const url = typeof ref === 'string' ? ref : ref?.__media
    if (!url) return undefined
    return (await kit.ensureMedia(url.startsWith('/') ? `${SITE}${url}` : url, (typeof ref === 'object' && ref?.alt) || alt))?.id
  }
  /** HTML (from a live page or the snapshot) -> rich text for a field with the given editor. */
  const rich = async (html: string, editorConfig = defaultEditor) => {
    if (!html?.trim()) return undefined
    const cv = await kit.converterFor(html, editorConfig)
    return rootOf(cv.lexical(cv.swap(html)))
  }
  /** Gutenberg / classic content (snapshot) -> rich text, as for the blogs. */
  const blocks = async (raw: string, cms: Cms) => {
    if (!raw?.trim()) return undefined
    const cv = await kit.converterFor(raw, editorOf(cms))
    const children = convertBlocks(parseBlocks(raw), cv)
    return children.length ? rootOf(children) : undefined
  }
  /** Term IDs by slug for categories and webinar statuses. */
  const bySlug = async (collection: string, wpTax: string, wpIds: number[] = []) => {
    if (!wpIds.length) return []
    const wpTerms = new Map(cache<{ id: number; slug: string }[]>(`tax-${wpTax}`).map((t) => [t.id, t.slug]))
    const slugs = wpIds.map((i) => wpTerms.get(i)).filter(Boolean) as string[]
    const { docs } = await payload.find({ collection: collection as never, where: { slug: { in: slugs } }, depth: 0, limit: 200, overrideAccess: true })
    slugs.filter((s) => !docs.some((d) => (d as { slug?: string }).slug === s)).forEach((s) => count(report.missingTerms, `${collection} ${s}`))
    return docs.map((d) => (d as { id: number }).id)
  }

  for (const type of TYPES.filter((t) => only.includes(t.cms))) {
    const existing = (await payload.find({ collection: type.cms, pagination: false, depth: 0, draft: true, overrideAccess: true, select: { slug: true, wpId: true } as never }))
      .docs as unknown as { slug: string; wpId?: number | null }[]
    const haveWpId = new Set(existing.map((d) => Number(d.wpId)).filter(Boolean))
    const haveSlug = new Set(existing.map((d) => d.slug))
    const all = cache<WPItem[]>(`content-${type.wp}`).filter((p) => ['publish', 'draft', 'private'].includes(p.status) && (!ids.length || ids.includes(p.id)))
    // A WordPress draft that was never saved with a slug has none, and the slug made from its title
    // is often taken (copies of a published item): such a draft gets "draft-<WordPress ID>".
    for (const p of all) if (p.status !== 'publish' && !p.slug) p.slug = `draft-${p.id}`
    const todo = all.filter((p) => {
      const why = haveWpId.has(p.id) ? 'already in the CMS (WordPress ID)' : p.slug && haveSlug.has(p.slug) ? 'already in the CMS (same slug)' : ''
      if (why) report.skipped.push({ type: type.cms, wpId: p.id, slug: p.slug, why })
      return !why
    })
    const batch = limit ? todo.slice(0, limit) : todo
    const stats = (report.types[type.label] = { wordpress: all.length, skipped: all.length - todo.length, ready: {} as Record<string, number> })
    console.log(`\n${type.label}: ${all.length} on WordPress | ${stats.skipped} already in the CMS (left alone) | ${batch.length} this run`)

    for (const [n, wp] of batch.entries()) {
      try {
        const published = wp.status === 'publish'
        const live = new URL(wp.link).pathname
        const cmsPath = docPath(linker, type.cms, { slug: wp.slug } as never)
        if (published && cmsPath !== live) {
          report.urlMismatch.push({ type: type.cms, wpId: wp.id, live, cms: cmsPath })
          continue
        }
        const acf = (Array.isArray(wp.acf) ? {} : wp.acf) ?? {}
        const featured = wpMedia.get(wp.featured_media)
        if (wp.featured_media && !featured) report.notes.push({ type: type.cms, wpId: wp.id, note: `featured image #${wp.featured_media} not in media-used.json` })
        const featuredImage = featured ? await mediaId(featured.source_url, featured.alt_text || featured.title.raw) : undefined
        const terms = await postTerms(payload, wp)
        terms.missing.forEach((t) => count(report.missingTerms, t))
        const tags = await postTags(payload, wp.tags, !WRITE)
        tags.created.forEach((t) => report.newTags.add(t))
        const y = wp.yoast_head_json ?? {}

        const data: Record<string, unknown> = {
          title: wp.title.raw,
          slug: wp.slug,
          _status: published ? 'published' : 'draft',
          publishedAt: new Date(`${wp.date_gmt}Z`).toISOString(),
          featuredImage,
          categories: await bySlug('categories', 'categories', wp.categories),
          wpId: wp.id,
          meta: {
            title: y.title,
            description: y.description,
            focusKeyphrase: (wp.meta?._yoast_wpseo_focuskw as string) || undefined,
            robots: { noindex: y.robots?.index === 'noindex', nofollow: y.robots?.follow === 'nofollow' },
            og: { title: y.og_title, description: y.og_description },
          },
        }
        if (type.cms !== 'data-sheets' && type.cms !== 'pillar-pages') {
          Object.assign(data, { tags: tags.ids.length ? tags.ids : undefined, domains: terms.domains, industries: terms.industries, services: terms.services })
        }

        if (type.cms === 'webinars') {
          data.webinarStatus = await bySlug('webinar-statuses', 'webinar-status', wp['webinar-status'])
          if (wp.excerpt?.raw) data.excerpt = wp.excerpt.raw
          if (!published) {
            data.content = await blocks(wp.content?.raw ?? '', 'webinars')
          } else if (!LIVE) {
            report.pendingLiveReads++
          } else {
            const res = await politeGet(wp.link)
            if (!res.ok) throw new Error(`could not read the live page (${res.status})`)
            const doc = new JSDOM(await res.text(), { virtualConsole: new VirtualConsole() }).window.document
            if (!doc.querySelector('.webinar-sticky, .post-head-data')) {
              report.notCopied.push({ type: type.cms, wpId: wp.id, url: live, why: 'landing page of its own (not the webinar layout)' })
              continue
            }
            const parts = extractWebinar(doc)
            const time = parseTime(parts.timeText)
            if (!featuredImage && parts.banner) data.featuredImage = await mediaId(parts.banner)
            const speakers = []
            for (const s of parts.speakers) speakers.push({ name: s.name, role: s.role, bio: s.bio, photo: await mediaId(s.photo, s.name) })
            Object.assign(data, {
              webinar_date: parseDate(parts.dateText),
              start_time: time.start,
              end_time: time.end,
              time_zone: time.zone,
              content: await rich(
                [parts.subtitle ? `<h2>${parts.subtitle}</h2>` : '', parts.introHtml, parts.learnHtml, parts.contentHtml].filter((h) => h?.trim()).join(' '),
                editorOf('webinars'),
              ),
              speakers_heading: parts.speakersHeading || undefined,
              speakers,
            })
            if (!parts.dateText) report.notes.push({ type: type.cms, wpId: wp.id, note: 'no date found on the page' })
          }
        }

        if (type.cms === 'case-studies') {
          data.read_time = Number(acf.read_time) || 0
          if (!published) {
            report.notes.push({ type: type.cms, wpId: wp.id, note: 'draft: no public page, so only title, image and terms come in' })
          } else if (!LIVE) {
            report.pendingLiveReads += 2
          } else {
            const r = extractCaseStudy(await fetchLive(wp.link))
            const img = (m: MediaRef | null) => mediaId(m)
            Object.assign(data, {
              banner_subtitle: r.banner_subtitle || undefined,
              ...Object.fromEntries(r.counters.flatMap((c, i) => [[`counter_${i + 1}_number`, c.number || undefined], [`counter_${i + 1}_text`, c.text || undefined]])),
              overview: await img(r.overview),
              overview_title: r.overview_title || undefined,
              overview_text: await rich(r.overview_text),
              challenges_and_solutions_subtitle: r.challenges_and_solutions_subtitle || undefined,
              challenges_and_solutions_title: r.challenges_and_solutions_title || undefined,
              challenges_and_solutions_paragraph: await rich(r.challenges_and_solutions_paragraph),
              challenges_title: r.challenges_title || undefined,
              challenges_list: await rich(r.challenges_list),
              solutions_title: r.solutions_title || undefined,
              solutions_list: await rich(r.solutions_list),
              add_case_study_video: r.add_case_study_video || undefined,
              technological_arsenal_title: r.technological_arsenal_title || undefined,
              business_impact_subtitle: r.business_impact_subtitle || undefined,
              business_impact_title: r.business_impact_title || undefined,
              business_impact_list: await rich(r.business_impact_list),
              business_impact_image: await img(r.business_impact_image),
              why_kanerika: r.why_kanerika || undefined,
              why_kanerika_image: await img(r.why_kanerika_image),
              why_kanerika_text: await rich(r.why_kanerika_text),
              testimonial_content: r.testimonial ? await rich(r.testimonial.content) : undefined,
              testimonial_name: r.testimonial?.name || undefined,
              testimonial_title: r.testimonial?.title || undefined,
              testimonial_image: r.testimonial ? await img(r.testimonial.image) : undefined,
            })
            for (const [i, m] of r.technological_arsenal.entries()) data[`technological_arsenal_image_${i + 1}`] = await img(m)
            if (!r.overview_text && !r.challenges_list) report.notes.push({ type: type.cms, wpId: wp.id, note: 'page has no overview / challenges text' })
          }
        }

        if (type.cms === 'checklists' || type.cms === 'data-sheets' || type.cms === 'pillar-pages') {
          data.content = await blocks(wp.content?.raw ?? '', type.cms)
          if (!data.content) report.notes.push({ type: type.cms, wpId: wp.id, note: 'no content in WordPress' })
        }
        if (type.cms === 'checklists') {
          data.author = wp.author ? users.get(wp.author) : undefined
          if (!LIVE) report.pendingLiveReads++
          else {
            // Not exposed by WordPress: the public media library is searched for a PDF with the title.
            const q = encodeURIComponent(wp.title.raw.replace(/[^\w\s]/g, ' ').trim())
            const res = await politeGet(`${SITE}/wp-json/wp/v2/media?search=${q}&media_type=application&per_page=20&_fields=id,source_url`)
            const found = res.ok ? ((await res.json()) as { source_url: string }[]).filter((m) => /\.pdf$/i.test(m.source_url)) : []
            const words = wp.slug.split('-').filter((w) => w.length > 2)
            const score = (u: string) => words.filter((w) => u.toLowerCase().includes(w)).length
            const pdf = found.sort((a, b) => score(b.source_url) - score(a.source_url))[0]?.source_url
            report.notes.push({ type: type.cms, wpId: wp.id, note: pdf ? `checklist PDF found by title (please confirm): ${pdf}` : 'no checklist PDF found: add it in the CMS' })
            if (pdf) data.checklist_pdf = await mediaId(pdf, `${wp.title.raw} (checklist)`)
          }
        }
        if (type.cms === 'data-sheets') {
          const url = typeof acf.datasheet_download_link === 'string' ? acf.datasheet_download_link.trim() : ''
          if (/kanerika\.com\/wp-content\/uploads\/.+\.pdf$/i.test(url)) data.datasheet_pdf = await mediaId(url, `${wp.title.raw} (datasheet)`)
          else if (url) report.notes.push({ type: type.cms, wpId: wp.id, note: `datasheet file is not a kanerika.com PDF: ${relativeLinks(url)}` })
        }

        count(stats.ready, data._status as string)
        if (!WRITE) {
          report.imported.push({ type: type.cms, wpId: wp.id, url: published ? live : `(draft) ${cmsPath}`, status: data._status as string })
        } else {
          const saved = (await payload.create({ collection: type.cms, data: data as never, overrideAccess: true, draft: !published, context: { disableRevalidate: true } })) as unknown as { id: number }
          created.docs.push({ collection: type.cms, wpId: wp.id, id: saved.id })
          save()
          report.imported.push({ type: type.cms, wpId: wp.id, id: saved.id, url: published ? live : `(draft) ${cmsPath}`, status: data._status as string })
        }
        if ((n + 1) % 25 === 0 || WRITE) console.log(`  ${n + 1}/${batch.length} #${wp.id} ${published ? live : '(draft) ' + wp.slug}`)
      } catch (e) {
        report.errors.push({ type: type.cms, wpId: wp.id, error: (e as Error).message.slice(0, 300) })
        console.log(`  ERROR #${wp.id}: ${(e as Error).message.slice(0, 200)}`)
      }
    }
  }
  report.filesToDownload = kit.toDownload.size
  const file = path.join(LOG_DIR, `content-types-${WRITE ? 'write' : 'dry'}.json`)
  fs.writeFileSync(file, JSON.stringify({ ...report, newTags: [...report.newTags], rejectedFiles: kit.rejected }, null, 1))
  console.log(
    `\nDone. ${report.imported.length} ${WRITE ? 'imported' : 'ready'} | not copied ${report.notCopied.length} | URL mismatches ${report.urlMismatch.length} | errors ${report.errors.length} | files to download ${kit.toDownload.size}${LIVE ? '' : ` (+ those on the live pages)`} | live page reads pending ${report.pendingLiveReads}\nReport: ${file}`,
  )
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    process.exit(1)
  },
)
