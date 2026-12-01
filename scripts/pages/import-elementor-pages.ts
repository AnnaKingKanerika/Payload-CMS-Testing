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
import postcss from 'postcss'
import { getPayload, type Payload } from 'payload'

import { wpGet } from '../wp-import/wp'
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
const FONT_DIR = path.resolve('public/elementor/fonts')
const PAUSE_MS = 3000
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let lastGet = 0
async function politeFetch(url: string) {
  const wait = lastGet + PAUSE_MS - Date.now()
  if (wait > 0) await sleep(wait)
  lastGet = Date.now()
  return fetch(url, { headers: UA })
}

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true])) as Record<string, string | true>
const DRY = Boolean(args.dry)

/** Media by file URL: reused by file name, otherwise downloaded once (GET, 3 s apart). */
function mediaResolver(payload: Payload) {
  const cache = new Map<string, { id: number; url: string } | null>()
  return async (rawUrl: string, alt = '') => {
    const url = rawUrl.replace(/^\/\//, 'https://').replace(/^\//, 'https://kanerika.com/').split('#')[0]
    if (cache.has(url)) return cache.get(url)!
    const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
    const found = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
    let doc = found.docs[0] as { id: number; url?: string } | undefined
    if (!doc && !DRY) {
      const res = await politeFetch(url)
      if (res.ok) {
        const data = Buffer.from(await res.arrayBuffer())
        const mimetype = res.headers.get('content-type')?.split(';')[0] || 'application/octet-stream'
        const label = alt || filename.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')
        doc = (await payload.create({ collection: 'media', data: { alt: label, title: label } as never, file: { data, mimetype, name: filename, size: data.length }, overrideAccess: true })) as never
        console.log(`    + media ${filename} (${Math.round(data.length / 1024)} KB)`)
      } else console.log(`    ! media ${res.status}: ${url}`)
    }
    const out = doc?.url ? { id: doc.id, url: doc.url } : null
    cache.set(url, out)
    return out
  }
}

/** Font files the CSS needs (Font Awesome…): saved once under public/elementor/fonts. */
const fontJobs = new Map<string, Promise<string | null>>()
const saveFont = (url: string) => {
  if (!fontJobs.has(url)) fontJobs.set(url, saveFontOnce(url))
  return fontJobs.get(url)!
}
async function saveFontOnce(url: string): Promise<string | null> {
  fs.mkdirSync(FONT_DIR, { recursive: true })
  const name = url.split('/').pop()!.split('?')[0]
  const file = path.join(FONT_DIR, name)
  if (!fs.existsSync(file)) {
    const res = await politeFetch(url)
    if (!res.ok) return null
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    console.log(`    + font ${name}`)
  }
  return `/elementor/fonts/${name}`
}

/** Class names used by any selector of a CSS text. */
function cssClassSet(css: string): Set<string> {
  const out = new Set<string>()
  try {
    postcss.parse(css).walkRules((r) => {
      for (const m of r.selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) out.add(m[1])
    })
  } catch {
    /* none */
  }
  return out
}

async function refreshPage(id: number): Promise<WPPage | null> {
  const wait = lastGet + PAUSE_MS - Date.now()
  if (wait > 0) await sleep(wait)
  lastGet = Date.now()
  return wpGet<WPPage>(`/wp-json/wp/v2/pages/${id}?context=edit`).then((r) => r.body).catch(() => null)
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
  if (typeof args.only === 'string') {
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
  fs.writeFileSync(LAST_RUN, runStart)
  // Parents before children.
  pages.sort((a, b) => pathOf(a).split('/').length - pathOf(b).split('/').length || pathOf(a).localeCompare(pathOf(b)))

  const log: Record<string, LogEntry> = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {}
  const save = () => (fs.mkdirSync(path.dirname(LOG), { recursive: true }), fs.writeFileSync(LOG, JSON.stringify(log, null, 1)))
  const media = mediaResolver(payload)
  const baseline = await originalHtml('/privacy-policy/')

  for (const snap of pages) {
    const livePath = pathOf(snap)
    console.log(`\n== ${livePath} (#${snap.id})`)
    try {
      const wp = (await refreshPage(snap.id)) ?? snap
      // Keep the snapshot current (scripts/pages/build-shared-css.ts reads it).
      const at = all.findIndex((p) => p.id === wp.id)
      if (at >= 0) all[at] = { ...all[at], ...wp }
      else all.push(wp)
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
          if (found.docs[0]) return (found.docs[0] as { id: number }).id
          const t = await elementorTemplate(tid)
          if (!t || !tplEl) return null
          const content = await convertTree(t.data, tplEl, ctx)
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

      // Parent page and the URL check.
      const parent = wp.parent
        ? ((await payload.find({ collection: 'pages', where: { wpId: { equals: wp.parent } }, depth: 0, limit: 1, draft: true })).docs[0] as { id: number; slug?: string; parent?: unknown } | undefined)
        : undefined
      if (wp.parent && !parent) throw new Error(`parent page #${wp.parent} is not imported yet`)
      const slug = wp.slug || `page-${wp.id}`
      // The URL: parent's path + slug, as the Pages "path" field builds it; must equal kanerika.com's.
      const parentPath = parent ? String((parent as { path?: string }).path ?? '') : '/'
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
  fs.writeFileSync('wp-exports/cache/content-pages.json', JSON.stringify(all))
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.stack : e)
  process.exit(1)
})
