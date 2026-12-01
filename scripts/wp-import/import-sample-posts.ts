/**
 * Test import of a few WordPress posts, to review a Post page template with real content.
 *
 *   npx tsx scripts/wp-import/import-sample-posts.ts --ids=172904,167228 --dry   (only print)
 *   npx tsx scripts/wp-import/import-sample-posts.ts --ids=172904,167228         (import)
 *   npx tsx scripts/wp-import/import-sample-posts.ts --clean                     (remove what it imported)
 *
 * Rules (MIGRATION_NOTES / memory):
 * - WordPress is only read: posts come from the snapshot (wp-exports/cache), files are downloaded
 *   with plain GET requests, one at a time with a pause between them.
 * - Only the files the posts use: featured image, ACF images, images inside the text, ACF files.
 * - The URL must equal the live permalink: the import stops before saving a post whose CMS URL differs.
 * - https://kanerika.com in links becomes SITE_URL (http://localhost:3000).
 * - Yoast title / description are kept as WordPress renders them.
 * Everything created is listed in wp-exports/import-log/sample-posts.json for --clean.
 */
import 'dotenv/config'

import config from '@payload-config'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload, type RichTextField } from 'payload'

import { docPath } from '../../src/lib/site/routes'
import { getLinker } from '../../src/lib/site/data'

import { postTags, postTerms } from './post-terms'

const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
const LOG_FILE = path.resolve('wp-exports/import-log/sample-posts.json')
const PAUSE_MS = 3000
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS test import)' }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type WPPost = {
  id: number
  date_gmt: string
  modified_gmt: string
  slug: string
  status: string
  link: string
  title: { raw: string }
  content: { raw: string; rendered?: string }
  excerpt: { raw: string }
  categories: number[]
  tags?: number[]
  domains_tag?: number[]
  industries_tag?: number[]
  services_tag?: number[]
  featured_media: number
  meta?: Record<string, unknown>
  acf?: Record<string, unknown>
  yoast_head_json?: { title?: string; description?: string; og_title?: string; og_description?: string; robots?: { index?: string; follow?: string } }
}
type WPMedia = { id: number; alt_text: string; title: { raw: string }; source_url: string; mime_type: string }
type Log = { posts: { wpId: number; id: number }[]; media: number[] }

const readLog = (): Log => (fs.existsSync(LOG_FILE) ? JSON.parse(fs.readFileSync(LOG_FILE, 'utf8')) : { posts: [], media: [] })
const writeLog = (log: Log) => {
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true })
  fs.writeFileSync(LOG_FILE, JSON.stringify(log, null, 2))
}
const cache = <T>(name: string): T => JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache', `${name}.json`), 'utf8'))
const swapDomain = (s: string) => s.replace(/https?:\/\/(www\.)?kanerika\.com(?!\/wp-content)/gi, SITE_URL)

const BLOCK = 'h[1-6]|p|ul|ol|li|table|thead|tbody|tr|td|th|blockquote|figure|figcaption|div|pre|hr|iframe|section|dl|dd|dt|address|form'
/**
 * WordPress's wpautop for classic-editor content (no block markup, e.g. older glossary terms):
 * text separated by blank lines, or loose text between headings, becomes paragraphs, as WordPress
 * shows it. Block-editor content is returned unchanged.
 */
function autop(html: string): string {
  if (/<!--\s*wp:/.test(html) || !html.trim()) return html
  const spaced = html
    .replace(/\r\n?/g, '\n')
    .replace(new RegExp(`(<(?:${BLOCK})[\\s/>])`, 'gi'), '\n\n$1')
    .replace(new RegExp(`(</(?:${BLOCK})>)`, 'gi'), '$1\n\n')
  return spaced
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => (new RegExp(`^</?(?:${BLOCK})[\\s/>]`, 'i').test(c) ? c : `<p>${c.replace(/\n/g, '<br />')}</p>`))
    .join('\n')
}

type LNode = { type?: string; children?: LNode[]; pending?: { src?: string }; [k: string]: unknown }

/**
 * convertHTMLToLexical leaves each <img> as a "pending" upload node holding only its address.
 * Links them to their Media documents (by file URL), drops images that are not in Media, and lifts
 * an image that is alone in a paragraph to its own block, as the editor stores them.
 */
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

let downloads = 0
/** Downloads a WordPress upload into Media once (re-runs reuse it). */
async function uploadFile(payload: Payload, log: Log, url: string, alt: string, dry: boolean): Promise<number | null> {
  if (!url) return null
  const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
  const existing = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
  if (existing.docs[0]) return existing.docs[0].id as number
  if (dry) {
    console.log(`    would download ${url}`)
    return -1
  }
  if (downloads++) await sleep(PAUSE_MS)
  const res = await fetch(url, { method: 'GET', headers: UA })
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`)
  const data = Buffer.from(await res.arrayBuffer())
  const mimetype = res.headers.get('content-type')?.split(';')[0] || 'application/octet-stream'
  const doc = await payload.create({
    collection: 'media',
    data: { alt: alt || filename, title: alt || filename } as never,
    file: { data, mimetype, name: filename, size: data.length },
    overrideAccess: true,
  })
  log.media.push(doc.id as number)
  writeLog(log)
  console.log(`    downloaded ${filename} (${Math.round(data.length / 1024)} KB)`)
  return doc.id as number
}

async function clean(payload: Payload) {
  const log = readLog()
  for (const p of log.posts) await payload.delete({ collection: 'posts', id: p.id, overrideAccess: true }).catch(() => undefined)
  for (const id of log.media) await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
  console.log(`Removed ${log.posts.length} posts and ${log.media.length} media files.`)
  writeLog({ posts: [], media: [] })
}

async function main() {
  const payload = await getPayload({ config })
  if (process.argv.includes('--clean')) return clean(payload)
  const dry = process.argv.includes('--dry')
  const ids = (process.argv.find((a) => a.startsWith('--ids='))?.slice(6) ?? '').split(',').map(Number).filter(Boolean)
  if (!ids.length) throw new Error('Pass --ids=wpId,wpId')

  const posts = cache<WPPost[]>('content-posts').filter((p) => ids.includes(p.id))
  const media = new Map(cache<WPMedia[]>('media-used').map((m) => [m.id, m]))
  const wpCats = new Map(cache<{ id: number; slug: string }[]>('tax-categories').map((c) => [c.id, c.slug]))
  // The Posts content editor's own settings (tables, our blocks…): Payload's default editor has no
  // table support and silently dropped every <table> (1,000+ blog posts have one).
  const contentField = payload.collections.posts.config.flattenedFields.find((f) => f.name === 'content') as RichTextField
  const editorConfig = editorConfigFactory.fromField({ field: contentField })
  const linker = await getLinker()
  const log = readLog()

  for (const wp of posts) {
    console.log(`\n#${wp.id} ${wp.title.raw}\n    live URL: ${wp.link}`)
    if (wp.status !== 'publish') throw new Error('Only published posts are imported in this test.')

    // Categories by slug.
    const slugs = wp.categories.map((c) => wpCats.get(c)).filter(Boolean) as string[]
    const { docs: cats } = await payload.find({ collection: 'categories', where: { slug: { in: slugs } }, depth: 0, limit: 50 })
    if (cats.length !== slugs.length) throw new Error(`Missing categories in the CMS: ${slugs.join(', ')}`)
    const categories = cats.map((c) => c.id as number)

    // URL check before anything is written.
    const expected = new URL(wp.link).pathname
    const cmsPath = docPath(linker, 'posts', { slug: wp.slug, categories } as never)
    console.log(`    CMS URL:  ${cmsPath} ${cmsPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
    if (cmsPath !== expected) throw new Error(`URL would change for #${wp.id}; nothing saved.`)

    // Files the post uses.
    const acf = wp.acf ?? {}
    const featured = media.get(wp.featured_media)
    const preview = acf.infographic_preview_image as { url?: string; alt?: string } | undefined
    const html = swapDomain(
      autop(wp.content.raw ?? '')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\[[a-z_-]+[^\]]*\](?:[\s\S]*?\[\/[a-z_-]+\])?/gi, '')
        .replace(/<p>\s*<\/p>/g, ''),
    )
    const inline = [...html.matchAll(/<img[^>]+src="(https?:\/\/(?:www\.)?kanerika\.com\/wp-content\/uploads\/[^"]+)"/gi)].map((m) => m[1])
    const featuredId = featured ? await uploadFile(payload, log, featured.source_url, featured.alt_text || featured.title.raw, dry) : null
    const previewId = preview?.url ? await uploadFile(payload, log, preview.url, preview.alt ?? '', dry) : null
    const downloadUrl = typeof acf.infographics_download_link === 'string' ? acf.infographics_download_link : ''
    // A file on kanerika.com becomes the post's "Infographic PDF" (Media); other links stay links.
    let downloadLink = downloadUrl
    let pdfId: number | null = null
    if (/kanerika\.com\/wp-content\/uploads\//.test(downloadUrl)) {
      pdfId = await uploadFile(payload, log, downloadUrl, `${wp.title.raw} (download)`, dry)
      if (pdfId) downloadLink = ''
    }
    // ACF "Whitepaper Fields": the PDF (an ACF file) becomes the post's Whitepaper PDF (Media).
    const wpPdf = acf.whitepaper_pdf as { url?: string; title?: string } | undefined
    const whitepaperId = wpPdf?.url ? await uploadFile(payload, log, wpPdf.url, wpPdf.title || `${wp.title.raw} (whitepaper)`, dry) : null
    let content = html
    const mediaByUrl = new Map<string, number>()
    for (const src of inline) {
      const id = await uploadFile(payload, log, src, '', dry)
      if (id && id > 0) {
        const doc = await payload.findByID({ collection: 'media', id, depth: 0 })
        content = content.split(src).join(doc.url ?? src)
        if (doc.url) mediaByUrl.set(doc.url, id)
      }
    }

    // ACF "ACF FAQ Data" (Blogs): the questions and answers below the post.
    const faqRows = Array.isArray(acf.faq_data_v1) ? (acf.faq_data_v1 as { faq_question_v2?: string; faq_answer_v2?: string }[]) : []
    const faq = faqRows.map((r) => ({
      faq_question_v2: r.faq_question_v2 ?? '',
      faq_answer_v2: r.faq_answer_v2 ? convertHTMLToLexical({ editorConfig, html: swapDomain(r.faq_answer_v2), JSDOM }) : undefined,
    }))
    // Tags that already exist in the CMS (by slug); the others are listed, not created.
    // Tags: created when a post uses them (only the tags posts use are copied, not all 3,000+).
    const tags = await postTags(payload, wp.tags)
    if (tags.created.length) console.log(`    new tags: ${tags.created.join(', ')}`)

    // Domains / Industries / Services (the listing pages' filters).
    const terms = await postTerms(payload, wp)
    if (terms.missing.length) console.log(`    terms not in the CMS (skipped): ${terms.missing.join(', ')} - run import-terms.ts first`)

    const y = wp.yoast_head_json ?? {}
    const data = {
      title: wp.title.raw,
      slug: wp.slug,
      _status: 'published',
      publishedAt: new Date(`${wp.date_gmt}Z`).toISOString(),
      categories,
      tags: tags.ids.length ? tags.ids : undefined,
      domains: terms.domains,
      industries: terms.industries,
      services: terms.services,
      ...(faqRows.length
        ? { faq_toggle_button: acf.faq_toggle_button !== false, faq_data_v1: faq, faq_shortcode_v2: (acf.faq_shortcode_v2 as string) || '[blog_faq]' }
        : {}),
      excerpt: wp.excerpt.raw || undefined,
      content: content.trim()
        ? linkUploads(convertHTMLToLexical({ editorConfig, html: content, JSDOM }) as unknown as { root: LNode }, mediaByUrl)
        : undefined,
      featuredImage: featuredId && featuredId > 0 ? featuredId : undefined,
      infographic_preview_image: previewId && previewId > 0 ? previewId : undefined,
      infographic_about: typeof acf.infographic_about === 'string' ? acf.infographic_about : undefined,
      infographic_pdf: pdfId && pdfId > 0 ? pdfId : undefined,
      whitepaper_pdf: whitepaperId && whitepaperId > 0 ? whitepaperId : undefined,
      infographics_download_link: downloadLink || undefined,
      read_time: Number(acf.read_time) || 0,
      wpId: wp.id,
      meta: {
        title: y.title,
        description: y.description,
        focusKeyphrase: (wp.meta?._yoast_wpseo_focuskw as string) || undefined,
        robots: { noindex: y.robots?.index === 'noindex', nofollow: y.robots?.follow === 'nofollow' },
        og: { title: y.og_title, description: y.og_description },
      },
    }
    if (dry) {
      console.log('    would save:', JSON.stringify({ ...data, content: data.content ? '(rich text)' : undefined }, null, 2).replace(/\n/g, '\n    '))
      continue
    }
    const { docs: existing } = await payload.find({ collection: 'posts', where: { wpId: { equals: wp.id } }, limit: 1, depth: 0, draft: true })
    const saved = existing[0]
      ? await payload.update({ collection: 'posts', id: existing[0].id, data: data as never, overrideAccess: true, context: { disableRevalidate: true } })
      : await payload.create({ collection: 'posts', data: data as never, overrideAccess: true })
    if (!existing[0]) log.posts.push({ wpId: wp.id, id: saved.id as number })
    writeLog(log)
    const finalPath = docPath(linker, 'posts', saved as never)
    console.log(`    saved post #${saved.id} at ${finalPath} ${finalPath === expected ? '(same as live)' : '<< DIFFERENT'}`)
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
