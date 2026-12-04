/**
 * Case studies: copies a kanerika.com case study into the CMS (collection "case-studies").
 *
 *   npx tsx scripts/wp-import/samples/case-study.ts                 import / update the sample (wpId 200150)
 *   npx tsx scripts/wp-import/samples/case-study.ts --ids=200150,58018
 *   npx tsx scripts/wp-import/samples/case-study.ts --dry           only print what would be saved
 *   npx tsx scripts/wp-import/samples/case-study.ts --clean         remove what this script created
 *
 * The WordPress snapshot has no ACF values (and no content) for case studies: the REST API does not
 * expose them. They are read from the live page instead, which the Elementor template
 * "Case Study Template-single-post" (54650) builds from those ACF fields, one widget per field
 * (data-ids below). Read-only: GET only, 3 s apart; only the files the page shows are downloaded.
 * The CMS URL must equal the live permalink, or nothing is saved.
 */
import 'dotenv/config'

import config from '@payload-config'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'

import { docPath } from '../../../src/lib/site/routes'
import { getLinker } from '../../../src/lib/site/data'
import { byId, media, settings, text, type MediaRef } from '../../pages/lib'
import { fetchLive, mediaImporter, upsertByWpId, type LivePage } from '../live'

const SAMPLE_IDS = [200150]
const LOG_FILE = 'wp-exports/import-log/sample-case-study.json'
const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

/** Same-site links become SITE_URL links (uploads stay on kanerika.com until migrated). */
const swapDomain = (s: string) => s.replace(/https?:\/\/(www\.)?kanerika\.com(?!\/wp-content)/gi, SITE_URL)

/** Fields of a case study as read from the live page (HTML for the rich-text ACF fields). */
export type CaseStudyLive = {
  title: string
  banner_subtitle: string
  counters: { number: string; text: string }[]
  overview: MediaRef | null
  overview_title: string
  overview_text: string
  challenges_and_solutions_subtitle: string
  challenges_and_solutions_title: string
  challenges_and_solutions_paragraph: string
  challenges_title: string
  challenges_list: string
  solutions_title: string
  solutions_list: string
  add_case_study_video: string
  technological_arsenal_title: string
  technological_arsenal: (MediaRef | null)[]
  business_impact_subtitle: string
  business_impact_title: string
  business_impact_list: string
  business_impact_image: MediaRef | null
  why_kanerika: string
  why_kanerika_image: MediaRef | null
  why_kanerika_text: string
  testimonial: { content: string; name: string; title: string; image: MediaRef | null } | null
}

/** Inner HTML of an Elementor text widget (without the widget wrapper). */
const html = (el: Element | null) => {
  if (!el) return ''
  const box = el.querySelector(':scope > .elementor-widget-container') ?? el
  // Empty paragraphs (Elementor leaves some after lists) are dropped; the layout keeps their spacing.
  return box.innerHTML
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<p(?:\s[^>]*)?>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '')
    .trim()
}
const heading = (root: ParentNode, id: string) => text(byId(root, id)?.querySelector('.elementor-heading-title'))
const image = (root: ParentNode, id: string) => media(byId(root, id)?.querySelector('img'))

/**
 * Reads a case study page built by Elementor template 54650. Widget data-ids are those of the
 * template, so they are the same on every case study.
 */
export function extractCaseStudy(live: LivePage): CaseStudyLive {
  const root = live.doc.querySelector('[data-elementor-type="single-post"]')
  if (!root) throw new Error(`No Elementor single template on ${live.url}`)
  const video = settings(byId(root, 'e5f2143'))
  const testimonialBox = byId(root, '0ec4325')
  const slide = testimonialBox?.querySelector('.elementor-testimonial')
  return {
    title: heading(root, '8a2936c'),
    banner_subtitle: heading(root, '91e4d7b'),
    counters: [
      ['6be9a87', '4b2f6bb'],
      ['6ec5ad2', '5470605'],
      ['12f332f', 'bc93384'],
    ].map(([n, t]) => ({ number: heading(root, n), text: heading(root, t) })),
    overview: image(root, '1b31716'),
    overview_title: heading(root, '5df5143'),
    overview_text: html(byId(root, 'e78f227')),
    challenges_and_solutions_subtitle: heading(root, '799c40f'),
    challenges_and_solutions_title: heading(root, 'ee65584'),
    challenges_and_solutions_paragraph: html(byId(root, 'cd88bcb')),
    challenges_title: heading(root, 'e69dfd3'),
    challenges_list: html(byId(root, '4908835')),
    solutions_title: heading(root, '59dbd34'),
    solutions_list: html(byId(root, 'a9325f7')),
    add_case_study_video: typeof video.youtube_url === 'string' ? video.youtube_url : '',
    technological_arsenal_title: heading(root, '8282b61'),
    technological_arsenal: ['e689cdd', 'dc9318a', 'dc5a47c', '67c436c', '0a0a0a0'].map((id) => image(root, id)),
    business_impact_subtitle: heading(root, '7890f18'),
    business_impact_title: heading(root, 'bf5d104'),
    business_impact_list: html(byId(root, '4377383')),
    business_impact_image: image(root, 'bfabaa4'),
    why_kanerika: heading(root, '7393669'),
    why_kanerika_image: image(root, 'dab3b53'),
    why_kanerika_text: html(byId(root, 'bfaf653')),
    // The testimonial carousel is in the template but hidden on kanerika.com (class "hide"): kept as data.
    testimonial: slide
      ? {
          content: html(slide.querySelector('.elementor-testimonial__text')),
          name: text(slide.querySelector('.elementor-testimonial__name')),
          title: text(slide.querySelector('.elementor-testimonial__title')),
          image: media(slide.querySelector('.elementor-testimonial__image img')),
        }
      : null,
  }
}

type WPCaseStudy = {
  id: number
  date_gmt: string
  slug: string
  status: string
  link: string
  title: { raw: string }
  featured_media: number
  categories?: number[]
  tags?: number[]
  domains_tag?: number[]
  industries_tag?: number[]
  services_tag?: number[]
  acf?: { read_time?: number }
  meta?: Record<string, unknown>
  yoast_head_json?: { title?: string; description?: string; og_title?: string; og_description?: string; robots?: { index?: string; follow?: string } }
}
type WPMedia = { id: number; alt_text: string; title: { raw: string }; source_url: string }

const cache = <T>(name: string): T => JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache', `${name}.json`), 'utf8'))

/** Term IDs in the CMS for WordPress term IDs (matched by slug; terms missing in the CMS are listed). */
async function terms(payload: Payload, wpTax: string, collection: string, ids: number[] = []) {
  if (!ids.length) return []
  const wpTerms = new Map(cache<{ id: number; slug: string }[]>(`tax-${wpTax}`).map((t) => [t.id, t.slug]))
  const slugs = ids.map((i) => wpTerms.get(i)).filter(Boolean) as string[]
  const { docs } = await payload.find({ collection: collection as never, where: { slug: { in: slugs } }, depth: 0, limit: 200 })
  const missing = slugs.filter((s) => !docs.some((d) => (d as { slug?: string }).slug === s))
  if (missing.length) console.log(`    ${collection} not in the CMS (skipped): ${missing.join(', ')}`)
  return docs.map((d) => (d as { id: number }).id)
}

async function main() {
  const payload = await getPayload({ config })
  const dry = process.argv.includes('--dry')
  const files = mediaImporter(payload, LOG_FILE, { dry })
  if (process.argv.includes('--clean')) return files.clean()
  const arg = process.argv.find((a) => a.startsWith('--ids='))
  const ids = arg ? arg.slice(6).split(',').map(Number).filter(Boolean) : SAMPLE_IDS

  const all = cache<WPCaseStudy[]>('content-case-study')
  const wpMedia = new Map(cache<WPMedia[]>('media-used').map((m) => [m.id, m]))
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const rich = (h: string) => (h.trim() ? convertHTMLToLexical({ editorConfig, html: swapDomain(h), JSDOM }) : undefined)
  const linker = await getLinker()

  for (const id of ids) {
    const wp = all.find((c) => c.id === id)
    if (!wp) throw new Error(`Case study ${id} is not in the snapshot`)
    if (wp.status !== 'publish') throw new Error(`Case study ${id} is not published`)
    console.log(`\n#${wp.id} ${wp.title.raw}\n    live URL: ${wp.link}`)

    const expected = new URL(wp.link).pathname
    const cmsPath = docPath(linker, 'case-studies', { slug: wp.slug } as never)
    console.log(`    CMS URL:  ${cmsPath} ${cmsPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
    if (cmsPath !== expected) throw new Error(`URL would change for #${wp.id}; nothing saved.`)

    const live = extractCaseStudy(await fetchLive(wp.link))
    const featured = wpMedia.get(wp.featured_media)
    const featuredImage = featured ? await files.toMedia({ __media: featured.source_url, alt: featured.alt_text || featured.title.raw }) : null
    const r = await files.resolve(live)
    const y = wp.yoast_head_json ?? {}
    const counters = Object.fromEntries(
      r.counters.flatMap((c, i) => [
        [`counter_${i + 1}_number`, c.number || undefined],
        [`counter_${i + 1}_text`, c.text || undefined],
      ]),
    )
    const arsenal = Object.fromEntries(r.technological_arsenal.map((m, i) => [`technological_arsenal_image_${i + 1}`, (m as unknown as number) || undefined]))

    const data: Record<string, unknown> = {
      title: wp.title.raw,
      slug: wp.slug,
      _status: 'published',
      publishedAt: new Date(`${wp.date_gmt}Z`).toISOString(),
      featuredImage: featuredImage || undefined,
      categories: await terms(payload, 'categories', 'categories', wp.categories),
      tags: await terms(payload, 'tags', 'tags', wp.tags),
      domains: await terms(payload, 'domains_tag', 'domains', wp.domains_tag),
      industries: await terms(payload, 'industries_tag', 'industries', wp.industries_tag),
      services: await terms(payload, 'services_tag', 'services', wp.services_tag),
      read_time: Number(wp.acf?.read_time) || 0,
      banner_subtitle: r.banner_subtitle || undefined,
      ...counters,
      overview: r.overview || undefined,
      overview_title: r.overview_title || undefined,
      overview_text: rich(r.overview_text),
      challenges_and_solutions_subtitle: r.challenges_and_solutions_subtitle || undefined,
      challenges_and_solutions_title: r.challenges_and_solutions_title || undefined,
      challenges_and_solutions_paragraph: rich(r.challenges_and_solutions_paragraph),
      challenges_title: r.challenges_title || undefined,
      challenges_list: rich(r.challenges_list),
      solutions_title: r.solutions_title || undefined,
      solutions_list: rich(r.solutions_list),
      add_case_study_video: r.add_case_study_video || undefined,
      technological_arsenal_title: r.technological_arsenal_title || undefined,
      ...arsenal,
      business_impact_subtitle: r.business_impact_subtitle || undefined,
      business_impact_title: r.business_impact_title || undefined,
      business_impact_list: rich(r.business_impact_list),
      business_impact_image: r.business_impact_image || undefined,
      why_kanerika: r.why_kanerika || undefined,
      why_kanerika_image: r.why_kanerika_image || undefined,
      why_kanerika_text: rich(r.why_kanerika_text),
      testimonial_content: r.testimonial ? rich(r.testimonial.content) : undefined,
      testimonial_name: r.testimonial?.name || undefined,
      testimonial_title: r.testimonial?.title || undefined,
      testimonial_image: r.testimonial?.image || undefined,
      meta: {
        title: y.title,
        description: y.description,
        focusKeyphrase: (wp.meta?._yoast_wpseo_focuskw as string) || undefined,
        robots: { noindex: y.robots?.index === 'noindex', nofollow: y.robots?.follow === 'nofollow' },
        og: { title: y.og_title, description: y.og_description },
      },
    }
    if (live.title && live.title !== wp.title.raw) console.log(`    note: page heading differs from the post title: "${live.title}"`)
    if (dry) {
      console.log('    would save:', JSON.stringify(live, null, 2).replace(/\n/g, '\n    '))
      continue
    }
    const saved = await upsertByWpId(payload, 'case-studies', wp.id, data)
    if (saved.created) files.created('case-studies', saved.id, wp.id)
    const finalPath = docPath(linker, 'case-studies', saved.doc as never)
    console.log(`    saved case study #${saved.id} at ${finalPath} ${finalPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
  }
}

// Run only as a script (import-content-types.ts imports the extractor above).
if (/samples[\\/]case-study\.ts$/.test(process.argv[1] ?? ''))
  main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    if (e?.data?.errors) console.error(JSON.stringify(e.data.errors, null, 2))
    process.exit(1)
  },
)
