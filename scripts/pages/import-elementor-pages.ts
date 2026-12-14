/**
 * Imports kanerika.com's Elementor pages into the CMS as layout blocks (src/elementor), one page at
 * a time, keeping their URL, structure, spacing and formatting (their own Elementor CSS, reduced to
 * what each page uses).
 *
 *   npx tsx scripts/pages/import-elementor-pages.ts --only=privacy-policy,about-us
 *   npx tsx scripts/pages/import-elementor-pages.ts --prefix=/services/locations/
 *   npx tsx scripts/pages/import-elementor-pages.ts --all [--fresh]   (--fresh: re-read every page's HTML)
 *   npx tsx scripts/pages/import-elementor-pages.ts --since=last      (pages edited in WordPress since
 *     the previous run started, or --since=2026-11-27T08:00:00Z; their HTML and CSS are re-read)
 *   npx tsx scripts/pages/import-elementor-pages.ts --webinars=158225,82353
 *     (Events & Webinars built as landing pages of their own in Elementor: imported as pages under a
 *     draft parent page at /events-and-webinars/, so they keep their URL; that address itself is a
 *     redirect, which wins over the page)
 *   npx tsx scripts/pages/import-elementor-pages.ts --archive=/resources/podcasts/
 *     (a category page that kanerika.com draws with an Elementor archive template of its own, not a
 *     card grid, e.g. Podcasts: imported as a page at the same URL, which wins over the category
 *     listing; its parent, here /resources/, is made as a draft page, so that address stays as it is)
 *   npx tsx scripts/pages/import-elementor-pages.ts --only=about-us --fresh --refresh-templates=170191
 *     (also re-read the shared Elementor templates listed and update their Reuse Templates; normally
 *     a template already in the CMS is reused as it is)
 *   add --dry to only report.
 *
 * WordPress is only read (GET, 3 s apart, cached). Pages already built by hand from sections (Home,
 * Write for us) are left alone. A page whose CMS URL would differ from kanerika.com is not saved.
 * Results: wp-exports/import-log/elementor-pages.json.
 */
import 'dotenv/config'

import config from '@payload-config'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

import { wpGet } from '../wp-import/wp'
import { cssClassSet, mediaResolver, saveFont } from './elementor/assets'
import { buildPageCss, localizeAssets } from './elementor/css'
import { convertTree, elementorTemplate, type ConvertContext, type ElNode } from './elementor/convert'
import { contentHtml, originalHtml } from './elementor/live'

type WPPage = {
  id: number
  date_gmt: string
  slug: string
  status: string
  link: string
  parent: number
  menu_order: number
  title: { raw?: string; rendered?: string }
  content: { raw?: string; rendered?: string }
  meta?: { _elementor_data?: string; _elementor_edit_mode?: string }
  yoast_head_json?: { title?: string; description?: string; canonical?: string; robots?: Record<string, string>; og_title?: string; og_description?: string }
}

// IMPORT_TARGET=prod keeps a production run's log apart from the local one.
const TAG = process.env.IMPORT_TARGET ? `.${process.env.IMPORT_TARGET}` : ''
const LOG = path.resolve(`wp-exports/import-log/elementor-pages${TAG}.json`)
/** When the last run started (for --since=last). */
const LAST_RUN = path.resolve(`wp-exports/import-log/elementor-pages${TAG}.last-run`)
const PAUSE_MS = 3000
let lastGet = 0
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true])) as Record<string, string | true>
const DRY = Boolean(args.dry)
/**
 * --refresh-templates=<Elementor template IDs>: re-read these shared templates from WordPress and
 * update the Reuse Templates already in the CMS (normally an existing one is reused as it is). The
 * change shows on every page that uses the template.
 */
const REFRESH_TEMPLATES = new Set(typeof args['refresh-templates'] === 'string' ? args['refresh-templates'].split(',').map(Number) : [])
/** --webinars=<WordPress IDs>: Events & Webinars landing pages, imported as pages. */
const WEBINARS = typeof args.webinars === 'string' ? new Set(args.webinars.split(',').map(Number)) : null
const WEBINAR_PARENT_PATH = '/events-and-webinars/'
/** --archive=<category path>: a category page drawn by its own Elementor archive template. */
const ARCHIVE = typeof args.archive === 'string' ? `/${args.archive.replace(/^\/+|\/+$/g, '')}/` : null
const ARCHIVE_PARENT_PATH = ARCHIVE ? ARCHIVE.replace(/[^/]+\/$/, '') : null

/**
 * The archive page as if it were a WordPress page: its id is the archive template's (the page has
 * none of its own, and WordPress ids are unique across types), its title and SEO from its HTML.
 */
async function archiveSnapshot(livePath: string): Promise<WPPage> {
  const html = await originalHtml(livePath)
  const doc = new JSDOM(html).window.document
  const tid = Number(doc.querySelector('[data-elementor-type="archive"]')?.getAttribute('data-elementor-id'))
  if (!tid) throw new Error(`--archive: ${livePath} is not drawn by an Elementor archive template`)
  const meta = (sel: string) => doc.querySelector(sel)?.getAttribute('content') ?? undefined
  const robots = meta('meta[name="robots"]') ?? ''
  const heading = doc.querySelector('[data-elementor-type="archive"] h1')?.textContent?.trim()
  return {
    id: tid,
    date_gmt: '',
    slug: livePath.split('/').filter(Boolean).pop()!,
    status: 'publish',
    link: `https://kanerika.com${livePath}`,
    parent: 0,
    menu_order: 0,
    title: { raw: (doc.querySelector('title')?.textContent ?? heading ?? '').replace(/\s*[|–-]\s*Kanerika\s*$/i, '').trim() || heading },
    content: { raw: '', rendered: '' },
    meta: { _elementor_data: '' },
    yoast_head_json: {
      title: doc.querySelector('title')?.textContent ?? undefined,
      description: meta('meta[name="description"]'),
      canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? undefined,
      robots: { index: /noindex/.test(robots) ? 'noindex' : 'index', follow: /nofollow/.test(robots) ? 'nofollow' : 'follow' },
      og_title: meta('meta[property="og:title"]'),
      og_description: meta('meta[property="og:description"]'),
    },
  }
}

async function refreshPage(id: number): Promise<WPPage | null> {
  const wait = lastGet + PAUSE_MS - Date.now()
  if (wait > 0) await sleep(wait)
  lastGet = Date.now()
  return wpGet<WPPage>(`/wp-json/wp/v2/${WEBINARS ? 'webinars' : 'pages'}/${id}?context=edit`).then((r) => r.body).catch(() => null)
}

type LogEntry = { wpId: number; path: string; status: 'saved' | 'skipped' | 'failed'; cmsId?: number; reason?: string; cssKB?: number; stats?: Record<string, number>; warnings?: string[] }

async function main() {
  const payload = await getPayload({ config })
  const all = JSON.parse(fs.readFileSync('wp-exports/cache/content-pages.json', 'utf8')) as WPPage[]
  const pathOf = (p: WPPage) => new URL(p.link).pathname + (new URL(p.link).search || '')
  let pages = all.filter((p) => p.status !== 'trash')
  const runStart = new Date().toISOString()
  // Re-read the live page HTML (otherwise cached) when importing pages that changed.
  let refreshHtml = false
  if (ARCHIVE) {
    pages = [await archiveSnapshot(ARCHIVE)]
  } else if (WEBINARS) {
    pages = (JSON.parse(fs.readFileSync('wp-exports/cache/content-webinars.json', 'utf8')) as WPPage[]).filter((p) => WEBINARS.has(p.id) && p.status !== 'trash')
    const missing = [...WEBINARS].filter((id) => !pages.some((p) => p.id === id))
    if (missing.length) throw new Error(`--webinars: not in the snapshot: ${missing.join(', ')}`)
  } else if (typeof args.only === 'string') {
    const want = new Set(args.only.split(','))
    pages = pages.filter((p) => want.has(p.slug) || want.has(String(p.id)))
  } else if (typeof args.prefix === 'string') pages = pages.filter((p) => pathOf(p).startsWith(args.prefix as string))
  else if (typeof args.since === 'string') {
    // Pages edited (or created) in WordPress after a time: "--since=last" = the start of the previous run.
    const since = args.since === 'last' ? fs.readFileSync(LAST_RUN, 'utf8').trim() : args.since
    const sinceMs = new Date(since).getTime()
    if (Number.isNaN(sinceMs)) throw new Error(`--since: not a date: ${since}`)
    const changed: number[] = []
    for (let n = 1; ; n++) {
      const r = await wpGet<{ id: number; modified_gmt: string }[]>(`/wp-json/wp/v2/pages?per_page=100&page=${n}&status=publish,draft,private,pending,future&context=edit&_fields=id,modified_gmt&orderby=id&order=asc`)
      for (const p of r.body) if (new Date(`${p.modified_gmt}Z`).getTime() > sinceMs) changed.push(p.id)
      if (n >= r.totalPages) break
      await sleep(PAUSE_MS)
    }
    const known = new Map(pages.map((p) => [p.id, p]))
    const out: WPPage[] = []
    for (const id of changed) {
      const p = known.get(id) ?? (await refreshPage(id))
      if (p && p.status !== 'trash') out.push(p)
    }
    pages = out
    refreshHtml = true
    console.log(`${pages.length} page(s) changed in WordPress since ${since}: ${pages.map(pathOf).join(', ') || '(none)'}`)
  } else if (!args.all) throw new Error('Choose --only=…, --prefix=…, --since=… or --all')
  if (args.fresh) refreshHtml = true
  fs.mkdirSync(path.dirname(LAST_RUN), { recursive: true })
  // A webinar or archive run is not a pages run: --since=last keeps counting from the last pages run.
  if (!WEBINARS && !ARCHIVE) fs.writeFileSync(LAST_RUN, runStart)
  // Parents before children.
  pages.sort((a, b) => pathOf(a).split('/').length - pathOf(b).split('/').length || pathOf(a).localeCompare(pathOf(b)))

  const log: Record<string, LogEntry> = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {}
  const save = () => (fs.mkdirSync(path.dirname(LOG), { recursive: true }), fs.writeFileSync(LOG, JSON.stringify(log, null, 1)))
  const media = mediaResolver(payload, DRY)
  const baseline = await originalHtml('/privacy-policy/')
  /** Templates already refreshed in this run (once each). */
  const refreshedTemplates = new Set<number>()

  for (const snap of pages) {
    const livePath = pathOf(snap)
    console.log(`\n== ${livePath} (#${snap.id})`)
    try {
      const wp = ARCHIVE ? snap : ((await refreshPage(snap.id)) ?? snap)
      // Keep the snapshot current (scripts/pages/build-shared-css.ts reads it). Webinars are not pages.
      const at = all.findIndex((p) => p.id === wp.id)
      if (!WEBINARS && !ARCHIVE) {
        if (at >= 0) all[at] = { ...all[at], ...wp }
        else all.push(wp)
      }
      const published = wp.status === 'publish'
      let tree = JSON.parse(typeof wp.meta?._elementor_data === 'string' && wp.meta._elementor_data ? wp.meta._elementor_data : '[]') as ElNode[]
      /** The Elementor id the page's CSS is scoped to: the page's own, or the theme template's that draws it. */
      let cssId = wp.id

      // Already built by hand from sections: leave it.
      const existing = (await payload.find({ collection: 'pages', where: { wpId: { equals: wp.id } }, depth: 0, limit: 1, draft: true })).docs[0] as { id: number; sections?: unknown[] } | undefined
      if (existing?.sections?.length) {
        log[wp.id] = { wpId: wp.id, path: livePath, status: 'skipped', cmsId: existing.id, reason: 'built by hand from sections' }
        console.log('   skipped: built by hand from sections')
        save()
        continue
      }

      // Rendered HTML: the live page (published) or the API's rendered content (drafts).
      let html: string
      let markup: string | null = null
      if (published) {
        html = await originalHtml(livePath, refreshHtml)
        markup = contentHtml(html, wp.id)
      } else {
        html = baseline.replace('</head>', `<link rel="stylesheet" href="https://kanerika.com/wp-content/uploads/elementor/css/post-${wp.id}.css"></head>`).replace(/<body[^>]*>/, `<body class="page-template-default page page-id-${wp.id} elementor-default elementor-kit-6 elementor-page elementor-page-${wp.id}">`)
        markup = `<div data-elementor-type="wp-page" data-elementor-id="${wp.id}" class="elementor elementor-${wp.id}">${wp.content.rendered ?? ''}</div>`
      }
      if (!tree.length || !markup) {
        // No layout of its own: an Elementor theme template draws the page (display conditions).
        const doc = new JSDOM(html).window.document
        const tpl = [...doc.querySelectorAll('[data-elementor-id]')].find(
          (e) => !['header', 'footer', 'popup'].includes(e.getAttribute('data-elementor-type') ?? '') && !e.parentElement?.closest('[data-elementor-id]'),
        )
        const tid = Number(tpl?.getAttribute('data-elementor-id'))
        const t = tid ? await elementorTemplate(tid) : null
        if (tpl && t?.data.length) {
          tree = t.data
          markup = tpl.outerHTML
          cssId = tid
          console.log(`   drawn by Elementor template #${tid} "${t.title}"`)
        } else {
          // No Elementor at all (plugin pages): the rendered main content, kept as it is.
          const main = doc.querySelector('main') ?? doc.querySelector('.page-content') ?? doc.body
          markup = `<div class="elementor elementor-${wp.id}"><div class="elementor-element elementor-element-kc${wp.id}" data-id="kc${wp.id}" data-element_type="widget" data-widget_type="html.default">${main.innerHTML}</div></div>`
          tree = [{ id: `kc${wp.id}`, elType: 'widget', widgetType: 'html' }]
          console.log('   no Elementor layout: main content kept as rendered')
        }
      }
      const bodyClasses = (html.match(/<body[^>]*class=["']([^"']*)/)?.[1] ?? '').split(/\s+/).filter((c) => c && !/^(wp-custom-logo|wp-embed-responsive|logged-in|admin-bar|customize-support|cmplz-)/.test(c))

      if (!markup) throw new Error('no content to import')
      const rawCss = await buildPageCss({ html, markup, wrapperClasses: bodyClasses })
      const warnings: string[] = []
      const stats: Record<string, number> = {}
      const dom = new JSDOM(markup).window.document

      const ctx: ConvertContext = {
        payload,
        media,
        cssClasses: cssClassSet(rawCss),
        warnings,
        stats,
        template: async (tid, tplEl) => {
          const found = await payload.find({ collection: 'reuse-templates', where: { 'block.elementor.wpId': { equals: tid } }, depth: 0, limit: 1, draft: true })
          const old = found.docs[0] as { id: number; title?: string } | undefined
          if (old && (!REFRESH_TEMPLATES.has(tid) || refreshedTemplates.has(tid))) return old.id
          if (REFRESH_TEMPLATES.has(tid)) fs.rmSync(path.resolve(`wp-exports/elementor-templates/tpl-${tid}.json`), { force: true })
          const t = await elementorTemplate(tid)
          if (!t || !tplEl) return old?.id ?? null
          const content = await convertTree(t.data, tplEl, ctx)
          refreshedTemplates.add(tid)
          if (old) {
            if (DRY) console.log(`    dry: would refresh Reuse Template "${old.title}" (Elementor #${tid})`)
            else {
              await payload.update({ collection: 'reuse-templates', id: old.id, data: { block: { content, elementor: { wpId: tid } } } as never, overrideAccess: true })
              console.log(`    ~ Reuse Template "${old.title}" (Elementor #${tid}) refreshed from WordPress`)
            }
            return old.id
          }
          if (DRY) return null
          const doc = await payload.create({
            collection: 'reuse-templates',
            data: { title: `${t.title}`, templateType: 'block', _status: 'published', block: { content, elementor: { wpId: tid } } } as never,
            overrideAccess: true,
          })
          console.log(`    + Reuse Template "${t.title}" (Elementor #${tid})`)
          return (doc as { id: number }).id
        },
      }

      const content = await convertTree(tree, dom, ctx)
      const css = await localizeAssets(rawCss, saveFont, async (url) => (await media(url))?.url ?? null)

      // Parent page and the URL check. Webinar landing pages: the draft parent at /events-and-webinars/.
      const parent = ARCHIVE
        ? ARCHIVE_PARENT_PATH === '/'
          ? undefined
          : await draftParent(payload, ARCHIVE_PARENT_PATH!)
        : WEBINARS
        ? await draftParent(payload, WEBINAR_PARENT_PATH, 'Events & Webinars')
        : wp.parent
        ? ((await payload.find({ collection: 'pages', where: { wpId: { equals: wp.parent } }, depth: 0, limit: 1, draft: true })).docs[0] as { id: number; slug?: string; parent?: unknown } | undefined)
        : undefined
      if (!WEBINARS && wp.parent && !parent) throw new Error(`parent page #${wp.parent} is not imported yet`)
      const slug = wp.slug || `page-${wp.id}`
      // The URL: parent's path + slug, as the Pages "path" field builds it; must equal kanerika.com's.
      const parentPath = parent ? String((parent as { path?: string }).path ?? '') : WEBINARS ? WEBINAR_PARENT_PATH : (ARCHIVE_PARENT_PATH ?? '/')
      const cmsPath = `${parentPath.replace(/\/?$/, '/')}${slug}/`
      if (published && cmsPath !== livePath) throw new Error(`URL would differ: CMS ${cmsPath} vs live ${livePath}`)

      const y = wp.yoast_head_json ?? {}
      const robots = y.robots ?? {}
      const data = {
        title: wp.title.raw || wp.title.rendered || slug,
        slug,
        parent: parent?.id ?? null,
        menu_order: wp.menu_order ?? 0,
        _status: published ? 'published' : 'draft',
        publishedAt: wp.date_gmt ? new Date(`${wp.date_gmt}Z`).toISOString() : undefined,
        content,
        sections: [],
        elementor: { wpId: cssId, bodyClasses: bodyClasses.join(' '), css },
        meta: {
          title: y.title,
          description: y.description,
          canonical: y.canonical && new URL(y.canonical).pathname !== livePath ? y.canonical.replace(/^https?:\/\/(www\.)?kanerika\.com/, '') : undefined,
          robots: { noindex: robots.index === 'noindex', nofollow: robots.follow === 'nofollow' },
          og: { title: y.og_title, description: y.og_description },
        },
      }
      const kb = Math.round(css.length / 102.4) / 10
      fs.writeFileSync(`wp-exports/cache/dump-${wp.id}.json`, JSON.stringify(content))
      if (DRY) {
        console.log(`   dry: ${stats.containers ?? 0} containers, CSS ${kb} KB, stats ${JSON.stringify(stats)}`)
        continue
      }
      const find = await payload.find({ collection: 'pages', where: { wpId: { equals: wp.id } }, depth: 0, limit: 1, draft: true })
      const saved = find.docs[0]
        ? await payload.update({ collection: 'pages', id: (find.docs[0] as { id: number }).id, data: data as never, overrideAccess: true, draft: false })
        : await payload.create({ collection: 'pages', data: { ...data, wpId: wp.id } as never, overrideAccess: true })
      const savedPath = (saved as { path?: string }).path
      if (published && savedPath !== livePath) throw new Error(`saved with URL ${savedPath}, live is ${livePath}`)
      log[wp.id] = { wpId: wp.id, path: livePath, status: 'saved', cmsId: (saved as { id: number }).id, cssKB: kb, stats, warnings: warnings.length ? warnings : undefined }
      console.log(`   saved #${(saved as { id: number }).id}: ${stats.containers ?? 0} containers, ${Object.entries(stats).filter(([k]) => k !== 'containers').map(([k, v]) => `${k} ${v}`).join(', ')}; CSS ${kb} KB${warnings.length ? `; ${warnings.length} warnings` : ''}`)
    } catch (e) {
      const details = (e as { data?: { errors?: { path?: string; message?: string }[] } }).data?.errors
      const reason = `${e instanceof Error ? e.message : String(e)}${details?.length ? ` [${details.map((d) => `${d.path}: ${d.message}`).join('; ').slice(0, 600)}]` : ''}`
      log[snap.id] = { wpId: snap.id, path: livePath, status: 'failed', reason }
      console.log(`   FAILED: ${reason}`)
    }
    save()
  }
  if (!WEBINARS && !ARCHIVE) fs.writeFileSync('wp-exports/cache/content-pages.json', JSON.stringify(all))
  process.exit(0)
}

/**
 * The parent of pages imported under an address that has no page of its own: /events-and-webinars/
 * for the webinar landing pages (a redirect to the webinar list wins over it), /resources/ for
 * archive pages such as Podcasts. Made as a draft when missing, so it is never shown and that
 * address stays as it is. A dry run only reports it.
 */
const draftParents = new Map<string, { id: number; path?: string }>()
async function draftParent(payload: Awaited<ReturnType<typeof getPayload>>, parentPath: string, title?: string) {
  const known = draftParents.get(parentPath)
  if (known) return known
  const found = (await payload.find({ collection: 'pages', where: { path: { equals: parentPath } }, depth: 0, limit: 1, draft: true })).docs[0] as { id: number; path?: string } | undefined
  if (found) return draftParents.set(parentPath, found), found
  if (DRY) {
    console.log(`   (dry) would create the draft parent page ${parentPath}`)
    return undefined
  }
  const parts = parentPath.split('/').filter(Boolean)
  if (parts.length !== 1) throw new Error(`draft parent ${parentPath}: only top-level parents are made`)
  const slug = parts[0]
  const name = title ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  const doc = (await payload.create({
    collection: 'pages',
    data: { title: name, slug, _status: 'draft', content: [], sections: [] } as never,
    draft: true,
    overrideAccess: true,
  })) as unknown as { id: number; path?: string }
  if (doc.path !== parentPath) throw new Error(`parent page saved at ${doc.path}, expected ${parentPath}`)
  console.log(`   + draft parent page "${name}" (${parentPath}) #${doc.id}`)
  draftParents.set(parentPath, doc)
  return doc
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.stack : e)
  process.exit(1)
})
