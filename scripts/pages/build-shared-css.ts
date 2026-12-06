/**
 * Splits the migrated pages' Elementor CSS into what every page shares and what is the page's own,
 * keeping the original cascade order:
 *   public/elementor/base-pre.css   stylesheets WordPress loads before a page's own CSS
 *                                   (Elementor base, widgets, style kit), purged against all pages;
 *   <page>.elementor.css            the page's own post-<id>.css (+ its templates', loop styles);
 *   public/elementor/base-post.css  stylesheets loaded after it (Additional CSS, custom fonts…).
 * The shared files are cached by the browser once for the whole site; each page inlines only its
 * own part. Run after scripts/pages/import-elementor-pages.ts (reads its cached HTML, read-only).
 *
 *   npx tsx scripts/pages/build-shared-css.ts [--target=local|prod]
 */
import 'dotenv/config'

import config from '@payload-config'
import { createHash } from 'node:crypto'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

import { buttonFocusFixes, dropUnusedVars, localizeAssets, pageSheets, purgeSheets, segmentSheets, varsRead, type Sheet } from './elementor/css'
import { contentHtml, originalHtml } from './elementor/live'

type WPPage = { id: number; status: string; link: string; content: { rendered?: string } }
const OUT = path.resolve('public/elementor')
const FONT_DIR = path.join(OUT, 'fonts')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let last = 0
async function politeFetch(url: string) {
  const wait = last + 3000 - Date.now()
  if (wait > 0) await sleep(wait)
  last = Date.now()
  return fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' } })
}
async function saveFont(url: string): Promise<string | null> {
  fs.mkdirSync(FONT_DIR, { recursive: true })
  const name = url.split('/').pop()!.split('?')[0]
  const file = path.join(FONT_DIR, name)
  if (!fs.existsSync(file)) {
    const res = await politeFetch(url)
    if (!res.ok) return null
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  }
  return `/elementor/fonts/${name}`
}

async function main() {
  const payload = await getPayload({ config })
  const snapshot = new Map((JSON.parse(fs.readFileSync('wp-exports/cache/content-pages.json', 'utf8')) as WPPage[]).map((p) => [p.id, p]))
  const { docs } = await payload.find({ collection: 'pages', where: { 'elementor.wpId': { exists: true } }, limit: 1000, depth: 0, draft: true })
  const baseline = await originalHtml('/privacy-policy/')

  // Media addresses for images in the CSS: found by file name, or downloaded once (images the CSS uses only).
  const mediaJobs = new Map<string, Promise<string | null>>()
  const mediaUrl = (url: string) => {
    if (!mediaJobs.has(url))
      mediaJobs.set(
        url,
        (async () => {
          const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
          const found = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
          const have = (found.docs[0] as { url?: string } | undefined)?.url
          if (have) return have
          if (!/\/wp-content\/uploads\//.test(url)) return null
          const res = await politeFetch(url)
          if (!res.ok) return (console.log(`    ! media ${res.status}: ${url}`), null)
          const data = Buffer.from(await res.arrayBuffer())
          const mimetype = res.headers.get('content-type')?.split(';')[0] || 'application/octet-stream'
          const label = filename.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')
          const doc = (await payload.create({ collection: 'media', data: { alt: label, title: label } as never, file: { data, mimetype, name: filename, size: data.length }, overrideAccess: true })) as { url?: string }
          console.log(`    + media ${filename} (${Math.round(data.length / 1024)} KB)`)
          return doc.url ?? null
        })(),
      )
    return mediaJobs.get(url)!
  }

  // Inline styles are told apart by their content (the same name can hold different CSS on different pages); files by their source.
  const keyOf = (s: Sheet) => (s.source.startsWith('inline:') ? `inline#${createHash('md5').update(s.css).digest('hex')}` : s.source)
  const pre = new Map<string, Sheet>()
  const post = new Map<string, Sheet>()
  const pagesUsing = new Map<string, number>()
  const inPre = new Map<string, number>()
  let allMarkup = ''
  const wrapperAll = new Set<string>()
  type Seg = { pre: Sheet[]; page: Sheet[]; post: Sheet[] }
  const perPage: { id: number; title: string; draft: boolean; seg: Seg; sheets: Sheet[]; markup: string; wrapper: string[] }[] = []

  for (const d of docs as unknown as { id: number; title: string; wpId?: number; _status?: string; elementor: { wpId: number; bodyClasses?: string } }[]) {
    const wp = d.wpId ? snapshot.get(d.wpId) : undefined
    if (!wp) continue
    const cssId = d.elementor.wpId
    const published = wp.status === 'publish'
    const livePath = new URL(wp.link).pathname
    const html = published
      ? await originalHtml(livePath)
      : baseline.replace('</head>', `<link rel="stylesheet" href="https://kanerika.com/wp-content/uploads/elementor/css/post-${wp.id}.css"></head>`)
    let markup: string | null = published ? contentHtml(html, cssId) : `<div class="elementor elementor-${wp.id}">${wp.content.rendered ?? ''}</div>`
    if (!markup) {
      const doc = new JSDOM(html).window.document
      markup = (doc.querySelector('main') ?? doc.body).innerHTML
    }
    const pageMarkup: string = markup ?? ''
    const ids = [cssId, ...[...pageMarkup.matchAll(/data-elementor-id="(\d+)"/g)].map((m) => Number(m[1]))]
    const seg = segmentSheets(await pageSheets(html), ids)
    for (const k of new Set([...seg.pre, ...seg.post].map(keyOf))) pagesUsing.set(k, (pagesUsing.get(k) ?? 0) + 1)
    for (const s of seg.pre) inPre.set(keyOf(s), (inPre.get(keyOf(s)) ?? 0) + 1)
    const wrapper = (d.elementor.bodyClasses ?? '').split(/\s+/).filter(Boolean)
    wrapper.forEach((c) => wrapperAll.add(c))
    allMarkup += pageMarkup
    perPage.push({ id: d.id, title: d.title, draft: d._status !== 'published', seg, sheets: [], markup: pageMarkup, wrapper })
  }

  // Shared: Elementor's widget / theme stylesheets (their rules only match their own widgets, so a
  // page without that widget is unaffected) and whatever (nearly) every page loads. Anything else
  // (font faces, a few pages' inline styles: they can style any text or a class like "page" that the
  // wrapper carries) stays with the pages that load it, so no page gets CSS it did not have.
  const WIDGET_ASSET = /\/wp-content\/(plugins\/elementor(-pro)?\/assets\/(css|lib)\/|uploads\/elementor\/css\/(custom-|post-\d+\.css)|cache\/asset-cleanup\/.*hello-elementor)/
  const shared = (s: Sheet) => WIDGET_ASSET.test(s.source) || (pagesUsing.get(keyOf(s)) ?? 0) >= perPage.length * 0.9
  // A stylesheet some pages load before their own CSS and others after it goes where most pages have it.
  const sharedPre = (s: Sheet) => (inPre.get(keyOf(s)) ?? 0) * 2 >= (pagesUsing.get(keyOf(s)) ?? 0)
  for (const p of perPage) {
    for (const s of [...p.seg.pre, ...p.seg.post].filter(shared)) {
      const bucket = sharedPre(s) ? pre : post
      if (!bucket.has(keyOf(s))) bucket.set(keyOf(s), s)
    }
    p.sheets = [...p.seg.pre.filter((s) => !shared(s)), ...p.seg.page, ...p.seg.post.filter((s) => !shared(s))]
  }

  // Shared files.
  fs.mkdirSync(OUT, { recursive: true })
  let preCss = await localizeAssets(purgeSheets([...pre.values()], allMarkup, [...wrapperAll], true), saveFont, mediaUrl)
  let postCss = await localizeAssets(purgeSheets([...post.values()], allMarkup, [...wrapperAll], false), saveFont, mediaUrl)
  const owns = new Map<number, string>()
  for (const p of perPage) owns.set(p.id, await localizeAssets(purgeSheets(p.sheets, p.markup, p.wrapper, false), saveFont, mediaUrl))

  // CSS variables nothing reads: every var(--x) of the shared files, every page's own CSS, the page
  // markup (inline styles, scripts naming '--x') and the site's voice-input CSS counts as read. The
  // kit's global colours / fonts (--e-global-…) always stay: Additional CSS may use them.
  const read = new Set<string>()
  for (const text of [preCss, postCss, ...owns.values(), allMarkup, fs.readFileSync(path.join(OUT, 'voice-input.css'), 'utf8')]) varsRead(text, read)
  for (const m of allMarkup.matchAll(/['"](--[\w-]+)['"]/g)) read.add(m[1])
  const keep = (css: string) => {
    const kit = new Set([...css.matchAll(/(--e-global-[\w-]+)\s*:/g)].map((m) => m[1]))
    return dropUnusedVars(css, new Set([...read, ...kit]))
  }
  const before = preCss.length + postCss.length + [...owns.values()].reduce((n, c) => n + c.length, 0)
  preCss = buttonFocusFixes(keep(preCss))
  postCss = buttonFocusFixes(keep(postCss))
  for (const [id, css] of owns) owns.set(id, keep(css))
  const after = preCss.length + postCss.length + [...owns.values()].reduce((n, c) => n + c.length, 0)
  console.log(`unused CSS variables removed: ${Math.round((before - after) / 1024)} KB`)

  fs.writeFileSync(path.join(OUT, 'base-pre.css'), preCss)
  fs.writeFileSync(path.join(OUT, 'base-post.css'), postCss)
  const version = createHash('md5').update(preCss + postCss).digest('hex').slice(0, 10)
  fs.writeFileSync(
    path.resolve('src/elementor/assetsVersion.ts'),
    `/** Version of public/elementor/base-*.css (written by scripts/pages/build-shared-css.ts): cache busting. */
export const ELEMENTOR_ASSETS_VERSION = '${version}'
`,
  )
  console.log(`base-pre.css ${Math.round(preCss.length / 1024)} KB, base-post.css ${Math.round(postCss.length / 1024)} KB (from ${pre.size} + ${post.size} stylesheets, ${perPage.length} pages)`)

  // Each page: its own part only.
  for (const p of perPage) {
    const own = owns.get(p.id) ?? ''
    // Drafts stay drafts.
    await payload.update({ collection: 'pages', id: p.id, data: { elementor: { css: own }, ...(p.draft ? {} : { _status: 'published' }) } as never, overrideAccess: true, draft: p.draft })
    console.log(`  ${p.title}: ${Math.round(own.length / 102.4) / 10} KB`)
  }
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.stack : e)
  process.exit(1)
})
