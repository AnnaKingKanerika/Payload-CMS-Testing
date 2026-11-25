/**
 * Seeds "Listing page" Reuse Templates from the Elementor archive templates of kanerika.com,
 * downloaded (read-only) to wp-exports/elementor-templates/. One template per category page.
 *
 *   npm run templates:seed-listings -- case-studies     (several slugs allowed; add --dry to only print)
 *
 * Reads the local JSON files; only the images a page uses are downloaded (public GET) into Media,
 * once. WordPress is not changed. Running it again updates the template instead of duplicating it.
 * The Blogs page has its own script (seed-blog-listing.ts) because it reads the live video feed.
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'

const DIR = path.resolve('wp-exports/elementor-templates')
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS template import)' }

type El = { id: string; elType: string; widgetType?: string; settings?: Record<string, unknown>; elements?: El[] }

const load = (prefix: string): { title: string; content: El[] } => {
  const file = fs.readdirSync(DIR).find((f) => f.startsWith(prefix))
  if (!file) throw new Error(`No ${prefix}*.json in ${DIR}`)
  return JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
}

const walk = (els: El[], fn: (el: El) => void) => {
  for (const el of els) {
    fn(el)
    walk(el.elements ?? [], fn)
  }
}

/** Elements whose own or ancestor css class matches, in document order. */
const within = (els: El[], cls: string): El[] => {
  const out: El[] = []
  const visit = (list: El[], inside: boolean) => {
    for (const el of list) {
      const classes = `${el.settings?.css_classes ?? ''} ${el.settings?._css_classes ?? ''}`
      const now = inside || classes.split(/\s+/).includes(cls)
      if (now) out.push(el)
      visit(el.elements ?? [], now)
    }
  }
  visit(els, false)
  return out
}

const widgets = (els: El[], type: string) => els.filter((e) => e.widgetType === type)
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
const imageUrl = (v: unknown) => str((v as { url?: string } | undefined)?.url)

/** Downloads an image a template uses into Media (once; re-runs reuse it). Returns the media id. */
async function uploadImage(payload: Payload, url: string, alt: string): Promise<number | null> {
  if (!url) return null
  const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
  const existing = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
  if (existing.docs[0]) return existing.docs[0].id
  const res = await fetch(url, { headers: UA })
  if (!res.ok) {
    console.warn(`  image not downloaded (${res.status}): ${url}`)
    return null
  }
  const data = Buffer.from(await res.arrayBuffer())
  const mimetype = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg'
  const doc = await payload.create({ collection: 'media', data: { alt, title: alt }, file: { data, mimetype, name: filename, size: data.length }, overrideAccess: true })
  return doc.id
}

/** The "Get Started form" section (Elementor template 662), shared by several pages. */
const contactForm = () => {
  const t = load('loop-662')
  const all: El[] = []
  walk(t.content, (e) => all.push(e))
  const form = all.find((e) => e.widgetType === 'form')
  const fields = (form?.settings?.form_fields ?? []) as { field_type?: string; acceptance_text?: string }[]
  return {
    heading: str(widgets(all, 'heading')[0]?.settings?.title),
    imageUrl: imageUrl(widgets(all, 'image')[0]?.settings?.image),
    consent: str(fields.find((x) => x.field_type === 'acceptance')?.acceptance_text),
    buttonLabel: str(form?.settings?.button_text) || 'Submit',
  }
}

type Seed = { title: string; category: string; listing: Record<string, unknown>; images: Record<string, { url: string; alt: string }> }

type PageSpec = {
  /** Archive template file prefix, e.g. "archive-whitepapers-". */
  file: string
  title: string
  /** Category slug in the CMS. */
  category: string
  source: 'posts' | 'case-studies' | 'data-sheets' | 'checklists'
  cardStyle: 'blog' | 'resource' | 'case' | 'info'
  /** Banner height in px when it is not the usual 350. */
  bannerHeight?: number
  /** false: the banner button exists in Elementor but is hidden on the live site. */
  bannerButton?: boolean
  /** Elementor loop item used by the grid (its button text becomes the card link text). */
  loop: string
  bannerAlt: string
}

/** Reads one Elementor archive template: banner, intro, CTA band, filters, grid and the form. */
function archivePage(spec: PageSpec): Seed {
  const t = load(spec.file)
  const all: El[] = []
  walk(t.content, (e) => all.push(e))
  // The banner section ("blog-banner"); Checklists only marks its gradient box ("grad4").
  const marked = within(t.content, 'blog-banner')
  const banner = marked.length ? marked : within(t.content, 'grad4')
  const bannerBox = banner.find((e) => e.elType === 'container' && imageUrl(e.settings?.background_image))
  const headings = widgets(banner, 'heading')
  const bannerBtn = spec.bannerButton === false ? undefined : widgets(banner, 'button')[0]
  const inBanner = new Set(banner.map((e) => e.id))
  const cta = within(t.content, 'cta-blue-band')
  const inCta = new Set(cta.map((e) => e.id))
  // Heading above the grid: the first heading outside the banner and the CTA band.
  const gridHeading = widgets(all, 'heading').find((e) => !inBanner.has(e.id) && !inCta.has(e.id))
  const filters = widgets(all, 'taxonomy-filter')
  const grid = widgets(all, 'loop-grid')[0]
  // Intro: the "case-intro" text, otherwise the first text block outside the CTA band.
  const intro =
    widgets(within(t.content, 'case-intro'), 'text-editor')[0] ?? widgets(all, 'text-editor').find((e) => !inCta.has(e.id) && plain(str(e.settings?.editor)))
  const loop = load(`loop-${spec.loop}`)
  const loopButtons: El[] = []
  walk(loop.content, (e) => e.widgetType === 'button' && loopButtons.push(e))
  const form = contactForm()
  const dropdown = (tax: string) => filters.find((f) => f.settings?.taxonomy === tax)
  return {
    title: spec.title,
    category: spec.category,
    images: {
      banner: { url: imageUrl(bannerBox?.settings?.background_image), alt: spec.bannerAlt },
      form: { url: form.imageUrl, alt: 'Get started today' },
    },
    listing: {
      source: spec.source,
      cardStyle: spec.cardStyle,
      perPage: Number(grid?.settings?.posts_per_page) || 6, // Elementor's loop grid default
      // The card's button text; empty when the loop item has no button (Newsroom).
      cardButtonLabel: str(loopButtons[0]?.settings?.text).trim(),
      latestHeading: '',
      filters: {
        show: filters.length > 0,
        industries: Boolean(dropdown('industries_tag')),
        services: Boolean(dropdown('services_tag')),
        domains: Boolean(dropdown('domains_tag')),
        servicesLabel: str(dropdown('services_tag')?.settings?.first_item_title) || 'All Services',
        domainsLabel: str(dropdown('domains_tag')?.settings?.first_item_title) || 'All Business Functions',
      },
      banner: {
        eyebrow: str(headings[0]?.settings?.title),
        heading: str(headings[1]?.settings?.title),
        buttonLabel: str(bannerBtn?.settings?.text).trim(),
        buttonUrl: '#listing-grid',
        height: spec.bannerHeight ?? null,
      },
      gridHeading: str(gridHeading?.settings?.title).replace(/\s+/g, ' ').trim(),
      intro: plain(str(intro?.settings?.editor)),
      cta: {
        heading: str(widgets(cta, 'heading')[0]?.settings?.title).replace(/\s+/g, ' ').trim(),
        text: plain(str(widgets(cta, 'text-editor')[0]?.settings?.editor)),
        buttonLabel: str(widgets(cta, 'button')[0]?.settings?.text).trim(),
        buttonUrl: str((widgets(cta, 'button')[0]?.settings?.link as { url?: string } | undefined)?.url) || '#main-footer',
      },
      videos: { items: [] },
      contactForm: { show: all.some((e) => str(e.settings?.shortcode).includes('662')), heading: form.heading, consent: form.consent, buttonLabel: form.buttonLabel },
    },
  }
}

/** One entry per category page, in the order they are copied. */
const PAGES: Record<string, PageSpec> = {
  // Elementor "Case Studies Template" 59938 + loop item 10354.
  'case-studies': {
    file: 'archive-case-studies-',
    title: 'Case Studies Listing',
    category: 'case-studies',
    source: 'case-studies',
    cardStyle: 'case',
    loop: '10354',
    bannerAlt: 'Case studies banner',
  },
  // Elementor "Whitepapers Template" 59983 + loop item 12310 (posts in the Whitepapers category).
  whitepapers: {
    file: 'archive-whitepapers-',
    title: 'Whitepapers Listing',
    category: 'whitepapers',
    source: 'posts',
    cardStyle: 'resource',
    loop: '12310',
    bannerAlt: 'Whitepapers banner',
  },
  // Elementor "Newsroom Template" 59894 + loop item 39221 (posts in the Newsroom category, no button).
  newsroom: {
    file: 'archive-newsroom-',
    title: 'Newsroom Listing',
    category: 'newsroom',
    source: 'posts',
    cardStyle: 'resource',
    loop: '39221',
    bannerAlt: 'Newsroom banner',
  },
  // Elementor "Infographics Archive" 77856 + loop item 77851 (posts in the Infographics category).
  infographics: {
    file: 'archive-infographics-',
    title: 'Infographics Listing',
    category: 'infographics',
    source: 'posts',
    cardStyle: 'info',
    loop: '77851',
    bannerAlt: 'Infographics banner',
    bannerHeight: 252,
    bannerButton: false,
  },
  // Elementor "Kanerika Datasheets" 77860 + loop item 81510 (the Data Sheets content type).
  datasheets: {
    file: 'archive-datasheets-',
    title: 'Datasheets Listing',
    category: 'datasheets',
    source: 'data-sheets',
    cardStyle: 'info',
    loop: '81510',
    bannerAlt: 'Datasheets banner',
    bannerHeight: 336,
  },
  // Elementor "Checklist Archive" 156382 + loop item 81510 (the Checklists content type).
  checklists: {
    file: 'archive-checklists-',
    title: 'Checklists Listing',
    category: 'checklists',
    source: 'checklists',
    cardStyle: 'info',
    loop: '81510',
    bannerAlt: 'Checklists banner',
    bannerHeight: 304,
  },
}

const SEEDS: Record<string, () => Seed> = Object.fromEntries(Object.entries(PAGES).map(([k, spec]) => [k, () => archivePage(spec)]))

async function main() {
  const dry = process.argv.includes('--dry')
  const slugs = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  if (!slugs.length || slugs.some((s) => !SEEDS[s])) {
    throw new Error(`Name the page(s) to seed: ${Object.keys(SEEDS).join(', ')}`)
  }
  const payload = dry ? null : await getPayload({ config })
  for (const slug of slugs) {
    const seed = SEEDS[slug]()
    console.log(`\n${seed.title}:`, JSON.stringify({ ...seed.listing, images: seed.images }, null, 2))
    if (!payload) continue
    const { docs: cats } = await payload.find({ collection: 'categories', where: { slug: { equals: seed.category } }, limit: 1, depth: 0 })
    if (!cats[0]) throw new Error(`No "${seed.category}" category in the CMS.`)
    const listing = structuredClone(seed.listing) as Record<string, Record<string, unknown>>
    listing.categories = [cats[0].id] as never
    if (listing.banner) listing.banner.image = await uploadImage(payload, seed.images.banner?.url ?? '', seed.images.banner?.alt ?? '')
    if (listing.contactForm) listing.contactForm.image = await uploadImage(payload, seed.images.form?.url ?? '', seed.images.form?.alt ?? '')
    const body = { title: seed.title, templateType: 'listing', listing, _status: 'published' as const }
    const { docs } = await payload.find({ collection: 'reuse-templates', where: { title: { equals: seed.title } }, limit: 1, depth: 0, draft: true })
    const saved = docs[0]
      ? await payload.update({ collection: 'reuse-templates', id: docs[0].id, data: body as never, overrideAccess: true })
      : await payload.create({ collection: 'reuse-templates', data: body as never, overrideAccess: true })
    console.log(`Saved "${seed.title}" (#${saved.id}), used on the /${seed.category}/ category page.`)
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)
