/**
 * Copies webinars from kanerika.com into the CMS (Events & Webinars, "webinar details" layout).
 *
 *   npx tsx scripts/wp-import/samples/webinars.ts --ids=167829,200395 --dry   only print what would be saved
 *   npx tsx scripts/wp-import/samples/webinars.ts --ids=167829,200395         import / update
 *   npx tsx scripts/wp-import/samples/webinars.ts --clean                     remove what it imported
 *
 * The snapshot (wp-exports/cache/content-webinars.json) gives title, slug, dates, taxonomies,
 * featured image and Yoast; it has no ACF values, so the page parts (banner, date and time, intro,
 * learn pointers, speakers, closing text) are read from the live page: one GET per webinar, then one
 * per file it uses, 3 s apart. WordPress is not changed. The CMS URL must equal the live permalink.
 *
 * Works for both webinar page kinds on kanerika.com: the theme template ("ondemand/ongoing
 * webinar details", filled from ACF) and webinars built in Elementor from a copy of it.
 * Webinars built as their own landing pages (FabCon, "... in a Day" workshops) are reported, not copied.
 */
import 'dotenv/config'

import config from '@payload-config'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM, VirtualConsole } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'

import { docPath } from '../../../src/lib/site/routes'
import { getLinker } from '../../../src/lib/site/data'
import { media, text, type MediaRef } from '../../pages/lib'
import { mediaImporter, politeGet, upsertByWpId } from '../live'

const LOG_FILE = 'wp-exports/import-log/sample-webinars.json'
const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

type WPWebinar = {
  id: number
  date_gmt: string
  slug: string
  status: string
  link: string
  title: { raw: string }
  excerpt?: { raw: string }
  featured_media: number
  categories?: number[]
  tags?: number[]
  domains_tag?: number[]
  industries_tag?: number[]
  services_tag?: number[]
  'webinar-status'?: number[]
  yoast_head_json?: { title?: string; description?: string; og_title?: string; og_description?: string; robots?: { index?: string; follow?: string } }
}
type WPMedia = { id: number; alt_text: string; title: { raw: string }; source_url: string }

const cache = <T>(name: string): T => JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache', `${name}.json`), 'utf8'))
const swapDomain = (s: string) => s.replace(/https?:\/\/(www\.)?kanerika\.com(?!\/wp-content)/gi, SITE_URL)

/** What the webinar page shows, read from the live HTML. */
export type WebinarParts = {
  banner: MediaRef | null
  /** False on older webinars (theme template): no title under the banner. */
  hasTitle: boolean
  subtitle: string
  dateText: string
  timeText: string
  introHtml: string
  learnHtml: string
  speakersHeading: string
  speakers: { photo: MediaRef | null; name: string; role: string; bio: string }[]
  contentHtml: string
}

/** Hidden in the Elementor editor's sense: class "hide" or hidden on every screen size. */
const hidden = (el: Element) => {
  for (let e: Element | null = el; e && !e.matches('[data-elementor-type]'); e = e.parentElement) {
    if (e.classList.contains('hide')) return true
    if (['desktop', 'tablet', 'mobile'].every((d) => e!.classList.contains(`elementor-hidden-${d}`))) return true
  }
  return false
}

/** HTML of the heading / text widgets inside a container, in order (headings keep their level). */
function widgetsHtml(container: Element): string {
  const out: string[] = []
  for (const w of container.querySelectorAll('.elementor-widget-heading, .elementor-widget-text-editor')) {
    if (hidden(w)) continue
    if (w.classList.contains('elementor-widget-heading')) {
      const h = w.querySelector('.elementor-heading-title')
      const tag = /^H[1-6]$/.test(h?.tagName ?? '') ? h!.tagName.toLowerCase() : 'h3'
      if (text(h)) out.push(`<${tag === 'h1' ? 'h2' : tag}>${h!.innerHTML.trim()}</${tag === 'h1' ? 'h2' : tag}>`)
    } else {
      const html = (w.querySelector('.elementor-widget-container') ?? w).innerHTML.trim()
      if (text(w)) out.push(html)
    }
  }
  return out.join('\n')
}

/** Reads the webinar page parts from the live page (theme template or Elementor copy of it). */
export function extractWebinar(doc: Document): WebinarParts {
  const root = doc.querySelector('[data-elementor-type="wp-post"], [data-elementor-type="single-post"]')
  if (!root) throw new Error('Webinar content not found on the live page')

  // The registration / video form column is not content.
  const inForm = (el: Element) => Boolean(el.closest('.webinar-sticky, .elementor-widget-template, .elementor-widget-form'))

  const banner = [...root.querySelectorAll('.bdr-rad-img img, .post-head-data img')].find((i) => !inForm(i)) ?? null
  // The title is a heading next to the banner (the theme template has none: its only h1 is the
  // small "You'll Learn..." heading further down).
  const bannerWidget = banner?.closest('.elementor-widget')
  const h1Widget = bannerWidget
    ? [...(bannerWidget.parentElement?.children ?? [])].find((w) => w.classList.contains('elementor-widget-heading') && w.querySelector('h1'))
    : undefined
  // Subtitle: the heading right after the title.
  const next = h1Widget?.nextElementSibling
  const subtitle = next?.classList.contains('elementor-widget-heading') ? text(next) : ''

  const lists = [...root.querySelectorAll('.elementor-widget-icon-list')].filter((w) => !inForm(w) && !hidden(w))
  const dateText = text(lists[0]?.querySelector('.elementor-icon-list-text'))
  const timeText = text(lists[1]?.querySelector('.elementor-icon-list-text'))

  // The sections below the date: the container right after the date / time container (fallback:
  // the container around the first text widget's column).
  const datesBox = lists[0]?.closest('.e-con')
  const afterDates = datesBox?.nextElementSibling
  const firstText = [...root.querySelectorAll('.elementor-widget-text-editor')].find((w) => !inForm(w) && !hidden(w))
  const sectionsBox = afterDates?.classList.contains('e-con') ? afterDates : firstText?.closest('.e-con')?.parentElement?.closest('.e-con')
  const sections = sectionsBox
    ? [...(sectionsBox.querySelector(':scope > .e-con-inner') ?? sectionsBox).children].filter((c) => c.classList.contains('e-con') && !hidden(c))
    : []

  let introHtml = ''
  const learn: string[] = []
  const after: string[] = []
  let speakersHeading = ''
  const speakers: WebinarParts['speakers'] = []
  let seenSpeakers = false
  for (const sec of sections) {
    const photos = [...sec.querySelectorAll('.speaker-img')].filter((p) => !hidden(p))
    if (photos.length) {
      seenSpeakers = true
      speakersHeading = text(sec.querySelector('.elementor-widget-heading .elementor-heading-title'))
      for (const p of photos) {
        // Photo and text sit in two columns of one row.
        const row = p.closest('.e-con')?.parentElement?.closest('.e-con') ?? p.parentElement!
        const textWidget = [...row.querySelectorAll('.elementor-widget-text-editor')].find((w) => !hidden(w))
        const paras = [...(textWidget?.querySelectorAll('p') ?? [])].filter((x) => text(x))
        const first = paras[0]
        const name = text(first?.querySelector('strong, b')) || text(first).split('|')[0].trim()
        const role = text(first).includes('|') ? text(first).split('|').slice(1).join('|').trim() : ''
        const bio = paras
          .slice(1)
          .map((x) => text(x))
          .join('\n\n')
        speakers.push({ photo: media(p.querySelector('img'), name), name, role, bio })
      }
      continue
    }
    // A heading without text under it (e.g. an empty "You'll Learn..." on older webinars) is left out.
    if (![...sec.querySelectorAll('.elementor-widget-text-editor')].some((w) => !hidden(w) && text(w))) continue
    const html = widgetsHtml(sec)
    if (!html) continue
    if (!introHtml && !seenSpeakers && !sec.querySelector('.elementor-widget-heading')) introHtml = html
    else (seenSpeakers ? after : learn).push(html)
  }

  return {
    banner: media(banner),
    hasTitle: Boolean(h1Widget),
    subtitle,
    dateText,
    timeText,
    introHtml,
    learnHtml: learn.join('\n'),
    speakersHeading,
    speakers,
    contentHtml: after.join('\n'),
  }
}

/** "November 17, 2026" → 2026-11-17 (midday UTC, so every time zone shows the same day). */
const parseDate = (s: string) => {
  const d = new Date(`${s.replace(/(\d+)(st|nd|rd|th)/, '$1')} 12:00 UTC`)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

/** "11:00 am (EST)" / "11:00 am - 12:00 pm" → start, end (times of day, stored as UTC on 1 Jan 1970) and zone. */
const parseTime = (s: string) => {
  const times = [...s.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/gi)].map((m) => {
    const h = (Number(m[1]) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)
    return new Date(Date.UTC(1970, 0, 1, h, Number(m[2] ?? 0))).toISOString()
  })
  const zone = s.match(/\(([A-Z]{2,5})\)|\b(EST|EDT|PST|PDT|CST|CDT|MST|MDT|IST|GMT|UTC|CET|BST)\b/)
  return { start: times[0], end: times[1], zone: zone?.[1] ?? zone?.[2] }
}

const baseName = (url: string) =>
  decodeURIComponent(url.split('/').pop()!.split('?')[0])
    .replace(/\.(webp|avif)$/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/-\d+x\d+$/, '')

async function termIds(payload: Payload, collection: string, wpTax: string, ids: number[] | undefined) {
  if (!ids?.length) return { ids: [] as number[], missing: [] as string[] }
  const bySlug = new Map(cache<{ id: number; slug: string }[]>(`tax-${wpTax}`).map((t) => [t.id, t.slug]))
  const slugs = ids.map((i) => bySlug.get(i)).filter(Boolean) as string[]
  const { docs } = await payload.find({ collection: collection as never, where: { slug: { in: slugs } }, depth: 0, limit: 100 })
  const found = docs as unknown as { id: number; slug: string }[]
  return { ids: found.map((d) => d.id), missing: slugs.filter((s) => !found.some((d) => d.slug === s)) }
}

async function main() {
  const payload = await getPayload({ config })
  const dry = process.argv.includes('--dry')
  const files = mediaImporter(payload, LOG_FILE, { dry })
  if (process.argv.includes('--clean')) return files.clean()
  const ids = (process.argv.find((a) => a.startsWith('--ids='))?.slice(6) ?? '').split(',').map(Number).filter(Boolean)
  if (!ids.length) throw new Error('Pass --ids=wpId,wpId')

  const all = cache<WPWebinar[]>('content-webinars')
  const mediaUsed = new Map(cache<WPMedia[]>('media-used').map((m) => [m.id, m]))
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const lexical = (html: string) => (html.trim() ? convertHTMLToLexical({ editorConfig, html: swapDomain(html), JSDOM }) : undefined)
  const linker = await getLinker()

  for (const id of ids) {
    const wp = all.find((w) => w.id === id)
    if (!wp) throw new Error(`#${id} is not in the snapshot`)
    console.log(`\n#${wp.id} ${wp.title.raw}\n    live URL: ${wp.link}`)
    if (wp.status !== 'publish') throw new Error('Only published webinars are copied.')

    const expected = new URL(wp.link).pathname
    const cmsPath = docPath(linker, 'webinars', { slug: wp.slug } as never)
    console.log(`    CMS URL:  ${cmsPath} ${cmsPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
    if (cmsPath !== expected) throw new Error(`URL would change for #${wp.id}; nothing saved.`)

    const res = await politeGet(wp.link)
    if (!res.ok) throw new Error(`Could not read ${wp.link} (${res.status})`)
    const doc = new JSDOM(await res.text(), { virtualConsole: new VirtualConsole() }).window.document
    if (!doc.querySelector('.webinar-sticky, .post-head-data')) {
      console.log('    ! this webinar is a landing page of its own (not the webinar details layout): skipped')
      continue
    }
    const parts = extractWebinar(doc)

    // Taxonomies by slug (terms missing in the CMS are listed, not created).
    const tax = {
      webinarStatus: await termIds(payload, 'webinar-statuses', 'webinar-status', wp['webinar-status']),
      categories: await termIds(payload, 'categories', 'categories', wp.categories),
      tags: await termIds(payload, 'tags', 'tags', wp.tags),
      domains: await termIds(payload, 'domains', 'domains_tag', wp.domains_tag),
      industries: await termIds(payload, 'industries', 'industries_tag', wp.industries_tag),
      services: await termIds(payload, 'services', 'services_tag', wp.services_tag),
    }
    for (const [k, v] of Object.entries(tax)) if (v.missing.length) console.log(`    ${k} not in the CMS (skipped): ${v.missing.join(', ')}`)

    const featured = mediaUsed.get(wp.featured_media)
    const featuredId = featured ? await files.toMedia({ __media: featured.source_url, alt: featured.alt_text || featured.title.raw }) : null
    // Live's banner is only downloaded when there is no featured image to use instead.
    const bannerRef = !featured && parts.banner ? parts.banner : null
    const resolved = await files.resolve({ banner: bannerRef, speakers: parts.speakers })
    const time = parseTime(parts.timeText)

    const y = wp.yoast_head_json ?? {}
    const data = {
      title: wp.title.raw,
      slug: wp.slug,
      _status: 'published',
      publishedAt: new Date(`${wp.date_gmt}Z`).toISOString(),
      excerpt: wp.excerpt?.raw || undefined,
      // The page banner is the Featured Image (live's banner when there is no featured image).
      featuredImage: featuredId ?? resolved.banner ?? undefined,
      ...Object.fromEntries(Object.entries(tax).map(([k, v]) => [k, v.ids])),
      webinar_date: parseDate(parts.dateText),
      start_time: time.start,
      end_time: time.end,
      time_zone: time.zone,
      // One Content: Intro Text, Learn Pointers and the rest, in the page's order (the speakers follow it).
      // The blue subtitle under the title on live becomes the first heading of the Content.
      content: lexical(
        [parts.subtitle ? `<h2>${parts.subtitle}</h2>` : '', parts.introHtml, parts.learnHtml, parts.contentHtml].filter((h) => h?.trim()).join(' '),
      ),
      speakers_heading: parts.speakersHeading || undefined,
      speakers: resolved.speakers.map((s) => ({ ...s, photo: s.photo ?? undefined })),
      meta: {
        title: y.title,
        description: y.description,
        robots: { noindex: y.robots?.index === 'noindex', nofollow: y.robots?.follow === 'nofollow' },
        og: { title: y.og_title, description: y.og_description },
      },
    }
    if (dry) {
      const short = (h: string) => `${h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90)}…`
      console.log(
        '    would save:',
        JSON.stringify(
          { ...data, content: short([parts.introHtml, parts.learnHtml, parts.contentHtml].join(' ')), date: parts.dateText, time: parts.timeText },
          null,
          2,
        ).replace(/\n/g, '\n    '),
      )
      continue
    }
    const saved = await upsertByWpId(payload, 'webinars', wp.id, data, wp.slug)
    if (saved.created) files.created('webinars', saved.id, wp.id)
    const finalPath = docPath(linker, 'webinars', saved.doc as never)
    console.log(`    ${saved.created ? 'saved' : 'updated'} webinar #${saved.id} at ${finalPath} ${finalPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
  }
}

// Run only as a script (import-content-types.ts imports the extractor above).
if (/samples[\\/]webinars\.ts$/.test(process.argv[1] ?? ''))
  main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    if (e?.data?.errors) console.error(JSON.stringify(e.data.errors, null, 2))
    process.exit(1)
  },
)
