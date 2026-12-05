/**
 * WordPress blog posts (Blogs, Listing Blogs, Unlisted Blogs) -> CMS Posts.
 *
 *   npx tsx scripts/wp-import/import-blog-posts.ts                     dry run (nothing written), report only
 *   npx tsx scripts/wp-import/import-blog-posts.ts --ids=1,2 --write   import these WordPress posts
 *   npx tsx scripts/wp-import/import-blog-posts.ts --limit=50 --write  import the next 50 not yet imported
 *
 * Rules (memory: wp-migration-rules, vercel-is-master-db):
 * - WordPress is only read: posts come from the snapshot (refresh-posts.ts); files are downloaded
 *   with GET requests one at a time, 3 s apart.
 * - Only files the posts use are copied (featured image, images in the text, cover backgrounds).
 * - A post already in the CMS (same WordPress ID or same slug) is never changed: the team edits there.
 * - The URL must equal the live permalink: a published post whose CMS URL differs is not saved.
 * - Links to kanerika.com pages become relative (/blogs/…/), so they work before and after go-live.
 * - Published posts stay published; WordPress drafts and private posts come in as drafts.
 * Content conversion: gutenberg.ts. Report: wp-exports/import-log/blog-posts-<dry|write>.json.
 * Created items are listed in wp-exports/import-log/blog-posts-created.json.
 *
 *   --set=other   the other posts instead (Glossary, Newsroom, Spotlight, Infographics, Whitepapers and
 *                 uncategorized drafts): same rules, own logs (other-posts-*.json). Their ACF fields come
 *                 too: whitepaper PDF, infographic PDF / preview / about, spotlight banner, post date.
 */
import 'dotenv/config'

import config from '@payload-config'
import { editorConfigFactory } from '@payloadcms/richtext-lexical'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload, type RichTextField } from 'payload'

import { decode } from './entities'

import { docPath } from '../../src/lib/site/routes'
import { getLinker } from '../../src/lib/site/data'

import { blockNode, convertBlocks, parseBlocks, rootOf } from './gutenberg'
import { importKit } from './import-kit'
import { postTags, postTerms } from './post-terms'

const LOG_DIR = path.resolve('wp-exports/import-log')
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const SET = arg('set') === 'other' ? 'other' : 'blogs'
const LOG_NAME = SET === 'blogs' ? 'blog-posts' : 'other-posts'
const CREATED_FILE = path.join(LOG_DIR, `${LOG_NAME}-created.json`)
const REUSABLE_FILE = path.join(LOG_DIR, 'wp-blocks-map.json')
const BLOG_CATS = ['blogs', 'listing-blogs', 'unlisted-blogs']
const WRITE = process.argv.includes('--write')

type WPPost = {
  id: number
  date_gmt: string
  slug: string
  status: string
  link: string
  author: number
  title: { raw: string }
  content: { raw: string }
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
type WPMedia = { id: number; alt_text: string; title: { raw: string }; source_url: string }
type Created = { posts: { wpId: number; id: number }[]; media: number[] }

const cache = <T>(name: string): T => JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache', `${name}.json`), 'utf8'))
const readJson = <T>(file: string, fallback: T): T => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback)

async function main() {
  fs.mkdirSync(LOG_DIR, { recursive: true })
  const payload = await getPayload({ config })
  const created = readJson<Created>(CREATED_FILE, { posts: [], media: [] })
  const reusableMap = readJson<Record<string, number>>(REUSABLE_FILE, {})
  // The map can outlive the database (e.g. after a reset): forget entries whose Reuse Template is gone,
  // so they are created again below instead of leaving posts pointing at a missing template.
  const templateIds = new Set(
    (await payload.find({ collection: 'reuse-templates', pagination: false, depth: 0, draft: true, overrideAccess: true, select: { title: true } })).docs.map((d) => Number(d.id)),
  )
  for (const [wpBlock, id] of Object.entries(reusableMap)) if (!templateIds.has(id)) delete reusableMap[wpBlock]

  // --- What the CMS has (loaded once) ---
  const postDocs = (await payload.find({ collection: 'posts', pagination: false, depth: 0, draft: true, overrideAccess: true, select: { slug: true, wpId: true } })).docs as unknown as { id: number; slug: string; wpId?: number | null }[]
  const haveWpId = new Set(postDocs.map((p) => Number(p.wpId)).filter(Boolean))
  const haveSlug = new Set(postDocs.map((p) => p.slug))
  const userDocs = (await payload.find({ collection: 'users', pagination: false, depth: 0, overrideAccess: true, select: { wpId: true, name: true } })).docs as unknown as { id: number; wpId?: string | number | null }[]
  const users = new Map(userDocs.filter((u) => u.wpId).map((u) => [Number(u.wpId), u.id]))
  const catDocs = (await payload.find({ collection: 'categories', pagination: false, depth: 0, overrideAccess: true })).docs as unknown as { id: number; slug: string }[]
  const catBySlug = new Map(catDocs.map((c) => [c.slug, c.id]))
  const wpCats = new Map(cache<{ id: number; slug: string }[]>('tax-categories').map((c) => [c.id, c.slug]))
  const wpMedia = new Map(cache<WPMedia[]>('media-used').map((m) => [m.id, m]))
  const linker = await getLinker()
  const contentField = payload.collections.posts.config.flattenedFields.find((f) => f.name === 'content') as RichTextField
  const editorConfig = editorConfigFactory.fromField({ field: contentField })

  // --- Which posts ---
  const ids = (arg('ids') ?? '').split(',').map(Number).filter(Boolean)
  const limit = Number(arg('limit') ?? 0)
  const statuses = (arg('statuses') ?? 'publish,draft,private').split(',')
  const all = cache<WPPost[]>('content-posts').filter(
    (p) =>
      statuses.includes(p.status) &&
      p.categories.some((c) => BLOG_CATS.includes(wpCats.get(c) ?? '')) === (SET === 'blogs') &&
      (!ids.length || ids.includes(p.id)),
  )
  // --redo (with --ids): posts THIS importer created (blog-posts-created.json) are deleted and imported
  // again, e.g. after a converter fix. Posts the team made or edited elsewhere are never touched.
  if (process.argv.includes('--redo') && WRITE && ids.length) {
    for (const c of created.posts.filter((x) => ids.includes(x.wpId))) {
      await payload.delete({ collection: 'posts', id: c.id, overrideAccess: true, context: { disableRevalidate: true } })
      haveWpId.delete(c.wpId)
      const slug = postDocs.find((p) => p.id === c.id)?.slug
      if (slug) haveSlug.delete(slug)
      console.log(`deleted earlier import #${c.id} (WordPress ${c.wpId}) to import it again`)
    }
    created.posts = created.posts.filter((x) => !ids.includes(x.wpId))
    fs.writeFileSync(CREATED_FILE, JSON.stringify(created, null, 1))
  }
  // A WordPress draft that was never saved with a title or slug has none (WordPress makes one on
  // publishing). The CMS needs both: such a draft gets one from its title, or "draft-<WordPress ID>".
  for (const p of all) {
    if (p.status === 'publish') continue
    if (!decode(p.title.raw).trim()) p.title.raw = `Untitled draft (WordPress ${p.id})`
    if (!p.slug) {
      const base = decode(p.title.raw).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 80).replace(/-+$/, '')
      p.slug = base && !base.startsWith('untitled-draft') && !haveSlug.has(base) ? base : `draft-${p.id}`
    }
  }
  const todo: WPPost[] = []
  const skipped: { wpId: number; slug: string; why: string }[] = []
  for (const p of all) {
    if (haveWpId.has(p.id)) skipped.push({ wpId: p.id, slug: p.slug, why: 'already in the CMS (WordPress ID)' })
    else if (p.slug && haveSlug.has(p.slug)) skipped.push({ wpId: p.id, slug: p.slug, why: 'already in the CMS (same slug)' })
    else todo.push(p)
  }
  const batch = limit ? todo.slice(0, limit) : todo
  console.log(`${all.length} ${SET === 'blogs' ? 'blog' : 'other'} posts on WordPress | ${skipped.length} already in the CMS (left alone) | ${todo.length} to import | this run: ${batch.length} (${WRITE ? 'WRITE' : 'dry run'})`)


  const report = {
    mode: WRITE ? 'write' : 'dry',
    wordpress: all.length,
    skipped,
    imported: [] as { wpId: number; id?: number; url: string; status: string }[],
    urlMismatch: [] as { wpId: number; live: string; cms: string }[],
    missingUsers: {} as Record<string, number>,
    missingTerms: {} as Record<string, number>,
    newTags: new Set<string>(),
    blocks: {} as Record<string, number>,
    errors: [] as { wpId: number; error: string }[],
    mediaToDownload: 0,
    byCategory: {} as Record<string, number>,
  }
  const count = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1)

  // Files into Media and the converter (import-kit.ts).
  const { ensureMedia, converterFor, toDownload, rejected } = await importKit(payload, {
    write: WRITE,
    created,
    createdFile: CREATED_FILE,
    editorConfig,
    reusable: (ref) => reusableMap[String(ref)],
    note: (k) => count(report.blocks, k),
  })

  /** ACF fields of the other post kinds (files become Media; the posts' own ACF boxes in Posts.ts). */
  type AcfFile = { url?: string; alt?: string; title?: string } | undefined
  async function acfExtras(wp: WPPost) {
    const acf = wp.acf ?? {}
    const file = async (f: AcfFile, alt: string) => (f?.url ? (await ensureMedia(f.url, decode(f.alt || f.title || alt)))?.id : undefined)
    const out: Record<string, unknown> = {}
    if (typeof acf.post_date_standard === 'string' && acf.post_date_standard) {
      const d = new Date(`${acf.post_date_standard.replace(/^\w+,\s*/, '')} 12:00 UTC`)
      if (!Number.isNaN(d.getTime())) out.post_date_standard = d.toISOString()
    }
    out.spotlight_banner = await file(acf.spotlight_banner as AcfFile, `${wp.title.raw} (banner)`)
    out.whitepaper_pdf = await file(acf.whitepaper_pdf as AcfFile, `${wp.title.raw} (whitepaper)`)
    out.infographic_preview_image = await file(acf.infographic_preview_image as AcfFile, wp.title.raw)
    if (typeof acf.infographic_about === 'string' && acf.infographic_about) out.infographic_about = acf.infographic_about
    const dl = typeof acf.infographics_download_link === 'string' ? acf.infographics_download_link.trim() : ''
    // A file on kanerika.com becomes the Infographic PDF (Media); a link elsewhere stays a link.
    if (/kanerika\.com\/wp-content\/uploads\//.test(dl)) out.infographic_pdf = (await ensureMedia(dl, `${decode(wp.title.raw)} (download)`))?.id
    else if (dl) out.infographics_download_link = dl
    return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined))
  }

  // WordPress reusable blocks the posts use -> Reuse Templates ("Reusable block"), created once.
  if (WRITE) {
    for (const b of cache<{ id: number; title: { raw: string }; content: { raw: string } }[]>('wp-blocks')) {
      if (reusableMap[String(b.id)]) continue
      const cv = await converterFor(b.content.raw)
      // "New CTA" is a gradient box laid out with WordPress's flex classes: kept as HTML with that layout.
      const children = /^\s*<!-- wp:group/.test(b.content.raw)
        ? [
            blockNode('customHtml', {
              allowScripts: false,
              html: `<style>.new-cta-layout{display:flex;flex-wrap:nowrap;justify-content:space-between;align-items:center;gap:24px;box-sizing:border-box}.new-cta-layout>div{display:flex;flex-direction:column;gap:12px}.new-cta-layout p,.new-cta-layout h2,.new-cta-layout h3{margin:0}.new-cta-layout a{text-decoration:none}@media (max-width:767px){.new-cta-layout{flex-direction:column;align-items:flex-start;padding:28px 24px!important}}</style>\n${cv.swap(
                b.content.raw.replace(/<!--[\s\S]*?-->/g, '').replace(/\n{2,}/g, '\n').trim(),
              )}`,
            }),
          ]
        : convertBlocks(parseBlocks(b.content.raw), cv)
      const doc = (await payload.create({
        collection: 'reuse-templates',
        data: { title: `${b.title.raw} (WordPress CTA)`, templateType: 'block', _status: 'published', block: { content: rootOf(children) } } as never,
        overrideAccess: true,
      })) as unknown as { id: number }
      reusableMap[String(b.id)] = doc.id
      fs.writeFileSync(REUSABLE_FILE, JSON.stringify(reusableMap, null, 1))
      console.log(`Reuse Template #${doc.id} created from WordPress reusable block ${b.id} "${b.title.raw}"`)
    }
  }

  for (const [n, wp] of batch.entries()) {
    try {
      const slugs = wp.categories.map((c) => wpCats.get(c)).filter(Boolean) as string[]
      const categories = slugs.map((s) => catBySlug.get(s)).filter(Boolean) as number[]
      if (categories.length !== slugs.length) throw new Error(`categories missing in the CMS: ${slugs.join(', ')}`)
      const published = wp.status === 'publish'
      const live = new URL(wp.link).pathname
      const cmsPath = docPath(linker, 'posts', { slug: wp.slug, categories } as never)
      if (published && cmsPath !== live) {
        report.urlMismatch.push({ wpId: wp.id, live, cms: cmsPath })
        continue
      }

      // Files: every kanerika.com upload in the text, cover backgrounds and the featured image.
      const raw = (wp.content.raw ?? '').replace(/\[blog_faq\b[^\]]*\]/gi, '')
      const cv = await converterFor(raw)
      const swap = cv.swap
      const featured = wpMedia.get(wp.featured_media)
      const featuredDoc = featured ? await ensureMedia(featured.source_url, decode(featured.alt_text || featured.title.raw)) : undefined
      const children = convertBlocks(parseBlocks(raw), cv)
      const extras = await acfExtras(wp)

      // People, terms, SEO.
      const acf = wp.acf ?? {}
      const author = users.get(wp.author)
      if (!author) count(report.missingUsers, `author #${wp.author}`)
      const reviewerWp = Number((acf.reviewed_by as { ID?: number } | number | undefined) && typeof acf.reviewed_by === 'object' ? (acf.reviewed_by as { ID?: number }).ID : acf.reviewed_by)
      const reviewer = reviewerWp ? users.get(reviewerWp) : undefined
      if (reviewerWp && !reviewer) count(report.missingUsers, `reviewer #${reviewerWp}`)
      const tags = await postTags(payload, wp.tags, !WRITE)
      tags.created.forEach((t) => report.newTags.add(t))
      const terms = await postTerms(payload, wp)
      terms.missing.forEach((t) => count(report.missingTerms, t))
      const faqRows = Array.isArray(acf.faq_data_v1) ? (acf.faq_data_v1 as { faq_question_v2?: string; faq_answer_v2?: string }[]) : []
      const y = wp.yoast_head_json ?? {}
      const lastUpdated = typeof acf.substantive_update_date === 'string' && acf.substantive_update_date ? acf.substantive_update_date : undefined

      const data = {
        title: decode(wp.title.raw),
        slug: wp.slug,
        _status: published ? 'published' : 'draft',
        publishedAt: new Date(`${wp.date_gmt}Z`).toISOString(),
        categories,
        author,
        reviewed_by: reviewer,
        tags: tags.ids.length ? tags.ids : undefined,
        domains: terms.domains,
        industries: terms.industries,
        services: terms.services,
        ...(faqRows.length
          ? {
              faq_toggle_button: acf.faq_toggle_button !== false,
              faq_data_v1: faqRows.map((r) => ({
                faq_question_v2: r.faq_question_v2 ?? '',
                faq_answer_v2: r.faq_answer_v2 ? rootOf(cv.lexical(swap(r.faq_answer_v2))) : undefined,
              })),
              faq_shortcode_v2: (acf.faq_shortcode_v2 as string) || '[blog_faq]',
            }
          : {}),
        youtube_video_link: typeof acf.youtube_video_link === 'string' && acf.youtube_video_link ? acf.youtube_video_link : undefined,
        substantive_update_date: lastUpdated ? new Date(lastUpdated).toISOString() : undefined,
        excerpt: wp.excerpt.raw || undefined,
        content: children.length ? rootOf(children) : undefined,
        featuredImage: featuredDoc?.id,
        ...extras,
        // Negative values exist on WordPress (e.g. -2): 0 = worked out from the text.
        read_time: Math.max(0, Number(acf.read_time) || 0),
        wpId: wp.id,
        meta: {
          title: decode(y.title),
          description: decode(y.description),
          focusKeyphrase: (wp.meta?._yoast_wpseo_focuskw as string) || undefined,
          robots: { noindex: y.robots?.index === 'noindex', nofollow: y.robots?.follow === 'nofollow' },
          og: { title: decode(y.og_title), description: decode(y.og_description) },
        },
      }
      count(report.byCategory, `${slugs.join('+')} ${data._status}`)
      if (!WRITE) {
        report.imported.push({ wpId: wp.id, url: published ? live : `(draft) ${cmsPath}`, status: data._status })
      } else {
        const saved = (await payload.create({ collection: 'posts', data: data as never, overrideAccess: true, draft: !published, context: { disableRevalidate: true } })) as unknown as { id: number }
        created.posts.push({ wpId: wp.id, id: saved.id })
        fs.writeFileSync(CREATED_FILE, JSON.stringify(created, null, 1))
        report.imported.push({ wpId: wp.id, id: saved.id, url: published ? live : `(draft) ${cmsPath}`, status: data._status })
      }
      if ((n + 1) % 25 === 0 || WRITE) console.log(`  ${n + 1}/${batch.length} #${wp.id} ${published ? live : '(draft) ' + wp.slug}`)
    } catch (e) {
      report.errors.push({ wpId: wp.id, error: (e as Error).message.slice(0, 300) })
      console.log(`  ERROR #${wp.id}: ${(e as Error).message.slice(0, 200)}`)
    }
  }
  report.mediaToDownload = toDownload.size
  const file = path.join(LOG_DIR, `${LOG_NAME}-${WRITE ? 'write' : 'dry'}.json`)
  fs.writeFileSync(file, JSON.stringify({ ...report, newTags: [...report.newTags], rejectedFiles: rejected }, null, 1))
  console.log(
    `\nDone. ${report.imported.length} ${WRITE ? 'imported' : 'ready'} | URL mismatches ${report.urlMismatch.length} | errors ${report.errors.length} | files to download ${toDownload.size} | new tags ${report.newTags.size}\nReport: ${file}`,
  )
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    process.exit(1)
  },
)
