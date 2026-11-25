/**
 * Seeds "Post page" Reuse Templates from the Elementor Single templates of kanerika.com,
 * downloaded (read-only) to wp-exports/elementor-templates/ by scripts/wp-import/fetch-single-templates.ts.
 *
 *   npx tsx scripts/reuse-templates/seed-single-pages.ts infographics     (add --dry to only print)
 *
 * Reads local files only: nothing is fetched from or written to WordPress. Running it again updates
 * the template instead of duplicating it. Post URLs are not touched.
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

const DIR = path.resolve('wp-exports/elementor-templates')

type El = { id: string; elType: string; widgetType?: string; settings?: Record<string, unknown>; elements?: El[] }

const load = (prefix: string): { title: string; content: El[] } => {
  const file = fs.readdirSync(DIR).find((f) => f.startsWith(prefix))
  if (!file) throw new Error(`No ${prefix}*.json in ${DIR}`)
  return JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
}

const all = (els: El[]): El[] => els.flatMap((e) => [e, ...all(e.elements ?? [])])
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

type Seed = {
  title: string
  category: string
  sidebarCategories?: string[]
  single: Record<string, unknown>
  /** Files the template shows (downloaded once into Media, plain GET). */
  downloads?: { promoImage?: { url?: string; alt?: string } | null }
  carouselTemplate?: string
}

/** WordPress category id -> slug (the CMS categories have the same slugs). */
const wpCategorySlug = (id: string | number) =>
  (JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache/tax-categories.json'), 'utf8')) as { id: number; slug: string }[]).find(
    (c) => String(c.id) === String(id),
  )?.slug

/** Infographics: "Infographic Single Page" 90073 + its download popup 77880. */
function infographics(): Seed {
  const page = all(load('single-infographic-single-page-').content)
  const popup = all(load('part-77880').content)
  const button = page.find((e) => e.widgetType === 'button')
  // "Read Your Blogs": a heading and a loop grid of the newest posts (loop item 77851).
  const loop = page.find((e) => e.widgetType === 'loop-grid')
  const sideHeading = page.find((e) => e.widgetType === 'heading' && /read/i.test(str(e.settings?.title)))
  const loopItem = all(load('loop-77851').content)
  const readMore = loopItem.find((e) => e.widgetType === 'button' || /read more/i.test(str(e.settings?.text)))
  const form = popup.find((e) => e.widgetType === 'form')
  const fields = (form?.settings?.form_fields ?? []) as { field_type?: string; acceptance_text?: string }[]
  return {
    title: 'Infographic Post Page',
    category: 'infographics',
    sidebarCategories: ((loop?.settings?.post_query_include_term_ids ?? []) as string[]).map(wpCategorySlug).filter(Boolean) as string[],
    single: {
      layout: 'infographic',
      gate: {
        buttonLabel: str(button?.settings?.text).trim() || 'See Full Infographic',
        heading: plain(str(popup.find((e) => e.widgetType === 'heading')?.settings?.title)),
        submitLabel: str(form?.settings?.button_text).trim() || 'View Infographic',
        consent: str(fields.find((f) => f.field_type === 'acceptance')?.acceptance_text),
        businessEmailOnly: true,
        formName: str(form?.settings?.form_name) || 'Infographics Download Form',
      },
      // Previous / next links are not copied to post pages (left off on purpose).
      navigation: { show: false },
      sidebar: {
        show: Boolean(loop),
        heading: plain(str(sideHeading?.settings?.title)) || 'Read Your Blogs',
        count: Number(loop?.settings?.posts_per_page) || 3,
        buttonLabel: str(readMore?.settings?.text).trim() || 'Read More',
      },
    },
  }
}

/** Whitepapers: "whitepaper-details" 54493 + its form template 53757 ("Whitepaper Form"). */
function whitepapers(): Seed {
  const page = all(load('single-whitepaper-details-').content)
  const formPart = all(load('part-53757').content)
  const heading = page.find((e) => e.widgetType === 'heading')
  const form = formPart.find((e) => e.widgetType === 'form')
  const fields = (form?.settings?.form_fields ?? []) as { field_type?: string; acceptance_text?: string }[]
  return {
    title: 'Whitepaper Post Page',
    category: 'whitepapers',
    single: {
      layout: 'whitepaper',
      gate: {
        heading: plain(str(heading?.settings?.title)) || 'Download Your Whitepaper Now',
        submitLabel: str(form?.settings?.button_text).trim() || 'Download Now',
        consent: str(fields.find((f) => f.field_type === 'acceptance')?.acceptance_text),
        businessEmailOnly: true,
        formName: str(form?.settings?.form_name) || 'Whitepaper Form',
      },
      // Previous / next links are not copied to post pages (left off on purpose).
      navigation: { show: false },
      sidebar: { show: false },
    },
  }
}

/** Blogs: "blog details" 5614 (same layout as the "Blog Listing Page" template export). */
function blogs(): Seed {
  const page = all(load('single-blog-details-').content)
  const text = (id: string) => page.find((e) => e.id === id)
  const toc = page.find((e) => e.widgetType === 'table-of-contents')
  const share = page.find((e) => e.widgetType === 'heading' && /share/i.test(str(e.settings?.title)))
  const guest = page.find((e) => e.widgetType === 'button' && /guest/i.test(str(e.settings?.text)))
  const headings = page.filter((e) => e.widgetType === 'heading').map((e) => plain(str(e.settings?.title)))
  const viewAll = page.find((e) => e.widgetType === 'button' && /view all/i.test(str(e.settings?.text)))
  const promoTitle = page.find((e) => e.widgetType === 'heading' && /write for us/i.test(str(e.settings?.title)))
  const promoInfo = page.find((e) => e.widgetType === 'post-info')
  const promoImage = page.find((e) => e.widgetType === 'image' && /guest/i.test(JSON.stringify(e.settings?.image ?? '')))
  const promoButton = page.find((e) => e.widgetType === 'button' && /read more/i.test(str(e.settings?.text)))
  const carousel = page.find((e) => e.widgetType === 'loop-carousel')
  void text
  return {
    title: 'Blog Post Page',
    category: 'blogs',
    downloads: { promoImage: (promoImage?.settings?.image as { url?: string; alt?: string } | undefined) ?? null },
    single: {
      layout: 'blog',
      navigation: { show: false },
      sidebar: { show: false },
      blog: {
        tocTitle: str(toc?.settings?.title) || 'Table of Contents',
        shareLabel: plain(str(share?.settings?.title)) || 'Social Share',
        preferredSource: true,
        guestLabel: str(guest?.settings?.text) || 'Submit Guest Post',
        guestUrl: str((guest?.settings?.link as { url?: string } | undefined)?.url) || '/submit-guest-blog/',
        authoredBy: headings.find((h) => /authored/i.test(h)) || 'Authored by',
        reviewedBy: headings.find((h) => /reviewed/i.test(h)) || 'Reviewed by',
        profileLabel: 'View Profile ⇒',
        relatedHeading: headings.find((h) => /related/i.test(h)) || 'Related resources',
        relatedCount: 6,
        readMoreLabel: str(promoButton?.settings?.text) || 'Read More',
        viewAllLabel: str(viewAll?.settings?.text) || 'View all blogs',
        viewAllUrl: str((viewAll?.settings?.link as { url?: string } | undefined)?.url) || '/resources/blogs/',
        promo: {
          show: true,
          label: str(((promoInfo?.settings?.icon_list as { custom_text?: string }[] | undefined) ?? [])[0]?.custom_text) || 'Guest Blog Post',
          title: plain(str(promoTitle?.settings?.title)).replace(/ /g, ' ') || 'Write for Us - Become a Guest Author at Kanerika',
          url: str((promoButton?.settings?.link as { url?: string } | undefined)?.url) || '/submit-guest-blog/',
        },
        // Filled from the listing templates' contact section (same "Let’s Transform Your Business").
        contact: { show: true },
      },
    },
    carouselTemplate: str(carousel?.settings?.template_id),
  } as Seed
}

const SEEDS: Record<string, () => Seed> = { infographics, whitepapers, blogs }

async function main() {
  const dry = process.argv.includes('--dry')
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  if (!names.length || names.some((n) => !SEEDS[n])) throw new Error(`Name the template(s) to seed: ${Object.keys(SEEDS).join(', ')}`)
  const payload = dry ? null : await getPayload({ config })
  for (const name of names) {
    const seed = SEEDS[name]()
    console.log(`\n${seed.title}:`, JSON.stringify(seed.single, null, 2))
    if (!payload) continue
    const { docs: cats } = await payload.find({ collection: 'categories', where: { slug: { equals: seed.category } }, limit: 1, depth: 0 })
    if (!cats[0]) throw new Error(`No "${seed.category}" category in the CMS.`)
    const { docs: side } = seed.sidebarCategories?.length
      ? await payload.find({ collection: 'categories', where: { slug: { in: seed.sidebarCategories } }, limit: 20, depth: 0 })
      : { docs: [] }
    const sidebar = { ...(seed.single.sidebar as object), categories: side.map((c) => c.id) }
    const single: Record<string, unknown> = { ...seed.single, sidebar, categories: [cats[0].id] }
    if (single.blog) {
      const blog = single.blog as Record<string, any>
      // Contact section: the same values as the listing templates'.
      const { docs: listings } = await payload.find({ collection: 'reuse-templates', where: { templateType: { equals: 'listing' } }, depth: 0, limit: 20 })
      const form = (listings as any[]).map((l) => l.listing?.contactForm).find((f) => f?.show && f.image)
      if (form) blog.contact = { show: true, heading: form.heading, image: form.image, consent: form.consent, buttonLabel: form.buttonLabel }
      // "Write for Us" image: reuse it from Media, else download it once.
      const img = seed.downloads?.promoImage
      if (img?.url) {
        const filename = decodeURIComponent(img.url.split('/').pop()!)
        const found = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
        let id = found.docs[0]?.id as number | undefined
        if (!id) {
          const res = await fetch(img.url, { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS template import)' } })
          if (!res.ok) throw new Error(`Download failed (${res.status}): ${img.url}`)
          const data = Buffer.from(await res.arrayBuffer())
          const doc = await payload.create({
            collection: 'media',
            data: { alt: img.alt || filename, title: img.alt || filename } as never,
            file: { data, mimetype: res.headers.get('content-type')?.split(';')[0] || 'image/webp', name: filename, size: data.length },
            overrideAccess: true,
          })
          id = doc.id as number
          console.log(`Downloaded ${filename}`)
        }
        blog.promo = { ...blog.promo, image: id }
      }
    }
    const body = { title: seed.title, templateType: 'single', single, _status: 'published' as const }
    const { docs } = await payload.find({ collection: 'reuse-templates', where: { title: { equals: seed.title } }, limit: 1, depth: 0, draft: true })
    const saved = docs[0]
      ? await payload.update({ collection: 'reuse-templates', id: docs[0].id, data: body as never, overrideAccess: true })
      : await payload.create({ collection: 'reuse-templates', data: body as never, overrideAccess: true })
    console.log(`Saved "${seed.title}" (#${saved.id}): every post in "${cats[0].name}" uses it.`)
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)
