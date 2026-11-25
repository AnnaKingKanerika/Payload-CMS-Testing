/**
 * Copies kanerika.com/submit-guest-blog/ ("Write For Us", WordPress page 103799) into the CMS as a
 * page built from sections (src/sections), at the same URL.
 *
 *   npx tsx scripts/pages/import-guest-post.ts           import / update the page
 *   npx tsx scripts/pages/import-guest-post.ts --dry     only print what would be saved
 *   npx tsx scripts/pages/import-guest-post.ts --clean   remove the page and the files it downloaded
 *
 * Read-only towards WordPress: GET the page and its stylesheet, then one GET per image it uses
 * (3 s apart; files already in Media are reused). The icons are inline SVGs on live; they are saved
 * into Media as .svg files. None of its sections is used on another kanerika.com page, so none is a
 * Reusable Container (see memory: reusable-container-rule).
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'

import { docPath } from '../../src/lib/site/routes'
import { getLinker } from '../../src/lib/site/data'
import { byId, media, mediaUrl, relUrl, text } from './lib'
import { fetchLive, mediaImporter, upsertByWpId } from '../wp-import/live'

const WP_ID = 103799
const URL_LIVE = 'https://kanerika.com/submit-guest-blog/'
const LOG = 'wp-exports/import-log/guest-post-page.json'

type Svg = { __svg: string; name: string; alt: string }
const isSvg = (v: unknown): v is Svg => Boolean(v && typeof v === 'object' && '__svg' in (v as object))

/** An Elementor icon-box's inline SVG, kept for upload as a file. */
const svgOf = (el: Element | null, name: string, alt: string): Svg | null => {
  const svg = el?.querySelector('.elementor-icon svg')
  return svg ? { __svg: svg.outerHTML, name, alt } : null
}

/** Saves an SVG string into Media once (by file name). */
async function svgToMedia(payload: Payload, svg: Svg, created: (c: string, id: number) => void, dry: boolean): Promise<number | null> {
  const { docs } = await payload.find({ collection: 'media', where: { filename: { equals: svg.name } }, limit: 1, depth: 0 })
  if (docs[0]) return docs[0].id as number
  if (dry) return null
  const data = Buffer.from(svg.__svg.includes('xmlns=') ? svg.__svg : svg.__svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))
  const doc = await payload.create({
    collection: 'media',
    data: { alt: svg.alt, title: svg.alt } as never,
    file: { data, mimetype: 'image/svg+xml', name: svg.name, size: data.length },
    overrideAccess: true,
  })
  created('media', doc.id as number)
  console.log(`    saved icon ${svg.name}`)
  return doc.id as number
}

/** The background image Elementor's stylesheet gives an element (desktop, then the phone override if any). */
function backgrounds(css: string, id: string): string[] {
  const re = new RegExp(`\\.elementor-element-${id}[^{]*\\{[^}]*background-image:\\s*url\\(["']?([^"')]+)["']?\\)`, 'g')
  return [...new Set([...css.matchAll(re)].map((m) => m[1]))]
}

async function main() {
  const payload = await getPayload({ config })
  const dry = process.argv.includes('--dry')
  const files = mediaImporter(payload, LOG, { dry })
  if (process.argv.includes('--clean')) return files.clean()

  console.log(`Reading ${URL_LIVE} (GET)…`)
  const live = await fetchLive(URL_LIVE)
  const root = live.doc.querySelector(`[data-elementor-id="${WP_ID}"]`)
  if (!root) throw new Error('Elementor content of the page not found')
  const w = (id: string) => byId(root, id)

  // 1. Breadcrumbs + banner (7c34fb3, e4b8b00).
  const [bannerDesktop, bannerMobile] = backgrounds(live.css, '899904b')
  const pageBanner = {
    blockType: 'pageBanner',
    blockName: 'Banner',
    crumbLabel: text(root.querySelector('.breadcrumb_last')) || 'Write For Us',
    title: text(w('8f2870d')),
    text: text(w('386ae9b')),
    image: mediaUrl(bannerDesktop, 'Guest authors writing at laptops'),
    imageMobile: bannerMobile && bannerMobile !== bannerDesktop ? mediaUrl(bannerMobile, 'Guest authors writing at laptops') : null,
  }

  // 2. Why write for Kanerika? (8be9314): four icon boxes in two columns.
  const whyIds = ['339107e', '3e1c0f3', '422d93a', '142b5bf']
  const why = {
    blockType: 'iconFeatures',
    blockName: 'Why write for Kanerika?',
    heading: text(w('d5215ff')),
    layout: 'list',
    items: whyIds.map((id, i) => ({ icon: svgOf(w(id), `guest-why-${i + 1}.svg`, text(w(id))), text: text(w(id)?.querySelector('.elementor-icon-box-description')) })),
    spacing: { top: 80, bottom: 80, topMobile: 40, bottomMobile: 40 },
  }

  // 3. Topics we welcome (25d9fd8): heading, intro, list, image.
  const topics = {
    blockType: 'textImage',
    blockName: 'Topics we welcome',
    heading: text(w('2dce8a2')),
    intro: text(w('6168599')),
    points: [...(w('7c4855c')?.querySelectorAll('li') ?? [])].map((li) => {
      const label = text(li.querySelector('strong'))
      return { label, text: text(li).slice(label.length).trim() }
    }),
    image: media(w('badd153')?.querySelector('img'), 'Hands typing on a laptop'),
    spacing: { top: 80, bottom: 80, topMobile: 40, bottomMobile: 40 },
  }

  // 4. Writing guidelines & quality checklist (059fa53): an HTML table on live.
  const table = w('9558034')
  const guidelines = {
    blockType: 'guidelinesTable',
    blockName: 'Writing guidelines',
    heading: text(w('056068b')),
    intro: text(w('6388e87')),
    itemLabel: text(table?.querySelectorAll('th')[0]) || 'Item',
    textLabel: text(table?.querySelectorAll('th')[1]) || 'Guideline',
    rows: [...(table?.querySelectorAll('tbody tr') ?? [])].map((tr) => ({ label: text(tr.children[0]), text: text(tr.children[1]) })),
    spacing: { top: 80, bottom: 48, topMobile: 40, bottomMobile: 40 },
  }

  // 5. 3 Simple Steps to Get Featured on Kanerika (e75655f): three cards.
  const stepIds = ['b7eb83c', 'c39d900', '217242a']
  const steps = {
    blockType: 'iconFeatures',
    blockName: '3 Simple Steps',
    heading: text(w('2228319')),
    layout: 'cards',
    items: stepIds.map((id, i) => ({
      icon: svgOf(w(id), `guest-step-${i + 1}.svg`, text(w(id)?.querySelector('.elementor-icon-box-title'))),
      title: text(w(id)?.querySelector('.elementor-icon-box-title')),
      text: text(w(id)?.querySelector('.elementor-icon-box-description')),
    })),
    spacing: { top: 16, bottom: 80, topMobile: 40, bottomMobile: 40 },
  }

  // 6. Collaborate with Kanerika (d2d1d97): the "Write for us" form and its thank-you panel.
  const form = w('d43a5ad')
  const thanksHeading = w('a3f1b4c')?.querySelector('.elementor-heading-title')
  const thanksText = text(thanksHeading?.querySelector('p'))
  const request = {
    blockType: 'requestForm',
    blockName: 'Collaborate with Kanerika (form)',
    eyebrow: text(w('d535f98')),
    heading: text(w('ef89dbf')),
    image: media(w('0b10279')?.querySelector('img'), 'Get started today'),
    choiceLabel: text(form?.querySelector('label[for^="form-field-field_"]')) || 'Select Requirment',
    choices: [...(form?.querySelectorAll('select option') ?? [])].map((o) => ({ label: text(o) })),
    buttonLabel: text(form?.querySelector('.elementor-button-text')) || 'Submit',
    formName: form?.querySelector('form')?.getAttribute('name') || 'Write for us Form',
    thanksTitle: text(thanksHeading).replace(thanksText, '').trim(),
    thanksText,
    thanksLinks: ['de3111b', '514c945'].map((id) => {
      const a = w(id)?.querySelector('a')
      // Live's "Visit the Blogs" points at /blogs/, which redirects to the Blogs listing.
      const url = relUrl(a?.getAttribute('href')) === '/blogs/' ? '/resources/blogs/' : relUrl(a?.getAttribute('href'))
      return { label: text(a), url }
    }),
    connectLabel: text(w('26aca0a')),
  }

  const sections: Record<string, unknown>[] = [pageBanner, why, topics, guidelines, steps, request]

  // Icons first (SVG files), then the images (downloaded).
  const resolveSvgs = async (v: unknown): Promise<unknown> => {
    if (isSvg(v)) return svgToMedia(payload, v, (c, id) => files.created(c, id), dry)
    if (Array.isArray(v)) return Promise.all(v.map(resolveSvgs))
    if (v && typeof v === 'object' && !('__media' in v)) {
      const out: Record<string, unknown> = {}
      for (const [k, x] of Object.entries(v)) out[k] = await resolveSvgs(x)
      return out
    }
    return v
  }
  const resolved: Record<string, unknown>[] = []
  for (const s of sections) resolved.push((await files.resolve((await resolveSvgs(s)) as Record<string, unknown>)) as Record<string, unknown>)

  // SEO values from the WordPress snapshot (Yoast).
  const wp = (JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache/content-pages.json'), 'utf8')) as {
    id: number
    slug: string
    link: string
    date_gmt?: string
    title: { raw: string }
    yoast_head_json?: Record<string, string>
  }[]).find((p) => p.id === WP_ID)
  if (!wp) throw new Error('Page 103799 is not in the WordPress snapshot.')
  const y = wp.yoast_head_json ?? {}

  const expected = new URL(wp.link).pathname
  const linker = await getLinker()
  const cmsPath = docPath(linker, 'pages', { slug: wp.slug, parent: null } as never)
  console.log(`    live URL: ${expected}\n    CMS URL:  ${cmsPath} ${cmsPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
  if (cmsPath !== expected) throw new Error('URL would change; nothing saved.')

  const data = {
    title: wp.title.raw,
    slug: wp.slug,
    _status: 'published',
    publishedAt: wp.date_gmt ? new Date(`${wp.date_gmt}Z`).toISOString() : undefined,
    sections: resolved,
    meta: { title: y.title, description: y.description, og: { title: y.og_title, description: y.og_description } },
  }
  if (dry) {
    console.log(JSON.stringify(data, (k, v) => (k === '__svg' ? `(svg ${String(v).length} chars)` : v), 2))
    return
  }
  const saved = await upsertByWpId(payload, 'pages', WP_ID, data, wp.slug)
  if (saved.created) files.created('pages', saved.id, WP_ID)
  const finalPath = docPath(linker, 'pages', saved.doc as never)
  console.log(`Saved page #${saved.id} "${data.title}" at ${finalPath} ${finalPath === expected ? '(same as live)' : '<< DIFFERENT'} with ${resolved.length} sections.`)
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    if (e?.data?.errors) console.error(JSON.stringify(e.data.errors, null, 2))
    process.exit(1)
  },
)

