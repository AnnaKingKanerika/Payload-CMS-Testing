/**
 * Sample import of checklists, datasheets and Knowledge Hub pillar pages, to review their page
 * layouts (src/components/site/templates/resource/) with real content.
 *
 *   npx tsx scripts/wp-import/samples/resources.ts                 the three samples below
 *   npx tsx scripts/wp-import/samples/resources.ts --ids=158058    only these WordPress IDs
 *   npx tsx scripts/wp-import/samples/resources.ts --dry           only print what would be saved
 *   npx tsx scripts/wp-import/samples/resources.ts --clean         remove what this script created
 *
 * Read-only towards WordPress: content comes from the snapshot (wp-exports/cache); files are
 * downloaded with GET, 3 s apart, only the ones a page uses (featured image, images in the text,
 * the PDF behind the download form). The checklist PDF is not in the snapshot (WordPress does not
 * show that ACF field), so it is looked up in the public media library by the checklist's title
 * and reported for review. The CMS URL must equal the live permalink, or nothing is saved.
 * Re-runs update the same documents.
 */
import 'dotenv/config'

import config from '@payload-config'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'

import { getLinker } from '../../../src/lib/site/data'
import { docPath } from '../../../src/lib/site/routes'
import { SITE } from '../../pages/lib'
import { mediaImporter, politeGet, upsertByWpId } from '../live'

const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
const LOG_FILE = 'wp-exports/import-log/sample-resources.json'

/** WordPress type -> CMS collection, and the sample copied by default. */
const TYPES = [
  { wp: 'checklist', cms: 'checklists', sample: 158058, taxonomies: ['categories', 'tags', 'domains_tag', 'industries_tag', 'services_tag'] },
  { wp: 'datasheet-page', cms: 'data-sheets', sample: 193055, taxonomies: ['categories'] },
  { wp: 'knowledge-hub', cms: 'pillar-pages', sample: 84897, taxonomies: ['categories'] },
] as const

/** WordPress taxonomy (REST name) -> CMS collection and field. */
const TAX: Record<string, { cms: string; field: string }> = {
  categories: { cms: 'categories', field: 'categories' },
  tags: { cms: 'tags', field: 'tags' },
  domains_tag: { cms: 'domains', field: 'domains' },
  industries_tag: { cms: 'industries', field: 'industries' },
  services_tag: { cms: 'services', field: 'services' },
}

type WPItem = {
  id: number
  date_gmt: string
  slug: string
  status: string
  link: string
  title: { raw: string }
  content: { raw: string }
  featured_media: number
  acf?: Record<string, unknown> | unknown[]
  yoast_head_json?: { title?: string; description?: string; og_title?: string; og_description?: string; robots?: { index?: string; follow?: string } }
  meta?: Record<string, unknown>
  [taxonomy: string]: unknown
}
type WPMedia = { id: number; alt_text: string; title: { raw: string }; source_url: string }

const cache = <T>(name: string): T => JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache', `${name}.json`), 'utf8'))
const swapDomain = (s: string) => s.replace(/https?:\/\/(www\.)?kanerika\.com(?!\/wp-content)/gi, SITE_URL)

type LNode = { type?: string; children?: LNode[]; pending?: { src?: string }; [k: string]: unknown }

/** Links the image nodes convertHTMLToLexical leaves "pending" to their Media documents. */
function linkUploads(state: { root: LNode }, byUrl: Map<string, number>) {
  const fix = (nodes: LNode[]): LNode[] =>
    nodes.flatMap((n) => {
      if (n.type === 'upload' && n.pending) {
        const id = byUrl.get(decodeURI(n.pending.src ?? '')) ?? byUrl.get(n.pending.src ?? '')
        if (!id) return []
        const { pending: _pending, ...rest } = n
        return [{ ...rest, fields: {}, relationTo: 'media', value: id }]
      }
      const children = n.children ? fix(n.children) : undefined
      if (n.type === 'paragraph' && children?.length === 1 && children[0].type === 'upload') return children
      return [children ? { ...n, children } : n]
    })
  state.root.children = fix(state.root.children ?? [])
  return state
}

/** WordPress HTML -> rich text, with the images it shows copied into Media. */
async function htmlToContent(
  payload: Payload,
  media: ReturnType<typeof mediaImporter>,
  raw: string,
  editorConfig: Awaited<ReturnType<typeof editorConfigFactory.default>>,
) {
  let html = swapDomain(
    (raw ?? '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\[[a-z_-]+[^\]]*\](?:[\s\S]*?\[\/[a-z_-]+\])?/gi, '')
      // Empty paragraphs go; a line break at the start of one stays (kanerika.com shows it as a blank line).
      .replace(/<p>\s*(<br\s*\/?>\s*)*<\/p>/g, ''),
  )
  const byUrl = new Map<string, number>()
  for (const src of [...html.matchAll(/<img[^>]+src="(https?:\/\/(?:www\.)?kanerika\.com\/wp-content\/uploads\/[^"]+)"/gi)].map((m) => m[1])) {
    const id = await media.toMedia({ __media: src })
    if (!id) continue
    const doc = await payload.findByID({ collection: 'media', id, depth: 0 })
    if (doc.url) {
      html = html.split(src).join(doc.url)
      byUrl.set(doc.url, id)
    }
  }
  if (!html.trim()) return undefined
  return linkUploads(convertHTMLToLexical({ editorConfig, html, JSDOM }) as unknown as { root: LNode }, byUrl)
}

/**
 * The checklist PDF: not exposed by WordPress, so the public media library is searched for a PDF
 * with the checklist's title (GET). Returns its address, or '' when nothing matches.
 */
async function findChecklistPdf(title: string, slug: string): Promise<string> {
  const q = encodeURIComponent(title.replace(/[^\w\s]/g, ' ').trim())
  const res = await politeGet(`${SITE}/wp-json/wp/v2/media?search=${q}&media_type=application&per_page=20&_fields=id,source_url,mime_type`)
  if (!res.ok) return ''
  const found = ((await res.json()) as { source_url: string; mime_type?: string }[]).filter((m) => /\.pdf$/i.test(m.source_url))
  const words = slug.split('-').filter((w) => w.length > 2)
  const score = (u: string) => words.filter((w) => u.toLowerCase().includes(w)).length
  return found.sort((a, b) => score(b.source_url) - score(a.source_url))[0]?.source_url ?? ''
}

async function main() {
  const payload = await getPayload({ config })
  const dry = process.argv.includes('--dry')
  const media = mediaImporter(payload, LOG_FILE, { dry })
  if (process.argv.includes('--clean')) return media.clean()

  const only = (process.argv.find((a) => a.startsWith('--ids='))?.slice(6) ?? '').split(',').map(Number).filter(Boolean)
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const linker = await getLinker()
  const wpMedia = new Map(cache<WPMedia[]>('media-used').map((m) => [m.id, m]))

  for (const type of TYPES) {
    const items = cache<WPItem[]>(`content-${type.wp}`).filter((i) => (only.length ? only.includes(i.id) : i.id === type.sample))
    for (const wp of items) {
      console.log(`\n${type.cms} #${wp.id} ${wp.title.raw}\n    live URL: ${wp.link}`)
      if (wp.status !== 'publish') throw new Error('Only published items are imported in this test.')

      // URL check before anything is written.
      const expected = new URL(wp.link).pathname
      const cmsPath = docPath(linker, type.cms as never, { slug: wp.slug } as never)
      console.log(`    CMS URL:  ${cmsPath} ${cmsPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
      if (cmsPath !== expected) throw new Error(`URL would change for #${wp.id}; nothing saved.`)

      // Taxonomies by slug (terms missing in the CMS are listed, not created).
      const terms: Record<string, number[]> = {}
      for (const tax of type.taxonomies) {
        const ids = (wp[tax] as number[] | undefined) ?? []
        if (!ids.length) continue
        const wpTerms = new Map(cache<{ id: number; slug: string }[]>(`tax-${tax}`).map((t) => [t.id, t.slug]))
        const slugs = ids.map((i) => wpTerms.get(i)).filter(Boolean) as string[]
        const { docs } = await payload.find({ collection: TAX[tax].cms as never, where: { slug: { in: slugs } }, depth: 0, limit: 100 })
        const missing = slugs.filter((s) => !docs.some((d) => (d as { slug?: string }).slug === s))
        if (missing.length) console.log(`    ${tax} not in the CMS (skipped): ${missing.join(', ')}`)
        if (docs.length) terms[TAX[tax].field] = docs.map((d) => (d as { id: number }).id)
      }

      const featured = wpMedia.get(wp.featured_media)
      const featuredId = featured ? await media.toMedia({ __media: featured.source_url, alt: featured.alt_text || featured.title.raw }) : null
      const content = await htmlToContent(payload, media, wp.content.raw, editorConfig)

      // The file behind the download form becomes a Media PDF.
      const acf = (Array.isArray(wp.acf) ? {} : wp.acf) ?? {}
      const extra: Record<string, unknown> = {}
      if (type.cms === 'checklists') {
        const url = await findChecklistPdf(wp.title.raw, wp.slug)
        console.log(url ? `    checklist PDF (found by title, please confirm): ${url}` : '    ! no checklist PDF found: add it in the CMS')
        if (url) extra.checklist_pdf = (await media.toMedia({ __media: url, alt: `${wp.title.raw} (checklist)` })) ?? undefined
      }
      if (type.cms === 'data-sheets') {
        const url = typeof acf.datasheet_download_link === 'string' ? acf.datasheet_download_link : ''
        if (/kanerika\.com\/wp-content\/uploads\/.+\.pdf$/i.test(url)) {
          extra.datasheet_pdf = (await media.toMedia({ __media: url, alt: `${wp.title.raw} (datasheet)` })) ?? undefined
        } else if (url) console.log(`    ! datasheet file is not a kanerika.com PDF (${url}): upload it as the Datasheet PDF`)
      }

      const y = wp.yoast_head_json ?? {}
      const data: Record<string, unknown> = {
        title: wp.title.raw,
        slug: wp.slug,
        _status: 'published',
        publishedAt: new Date(`${wp.date_gmt}Z`).toISOString(),
        content,
        featuredImage: featuredId ?? undefined,
        ...terms,
        ...extra,
        meta: {
          title: y.title,
          description: y.description,
          focusKeyphrase: (wp.meta?._yoast_wpseo_focuskw as string) || undefined,
          robots: { noindex: y.robots?.index === 'noindex', nofollow: y.robots?.follow === 'nofollow' },
          og: { title: y.og_title, description: y.og_description },
        },
      }
      if (dry) {
        console.log('    would save:', JSON.stringify({ ...data, content: content ? '(rich text)' : undefined }, null, 2).replace(/\n/g, '\n    '))
        continue
      }
      const saved = await upsertByWpId(payload, type.cms, wp.id, data)
      if (saved.created) media.created(type.cms, saved.id, wp.id)
      const finalPath = docPath(linker, type.cms as never, saved.doc as never)
      console.log(`    saved #${saved.id} at ${finalPath} ${finalPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
    }
  }
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    if (e?.data?.errors) console.error(JSON.stringify(e.data.errors, null, 2))
    process.exit(1)
  },
)
