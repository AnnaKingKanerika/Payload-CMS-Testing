/**
 * A loop grid whose kanerika.com version loads more posts as the visitor scrolls ("infinite scroll"):
 * the import kept only the first page of posts. This adds the posts of the next pages (up to the
 * widget's page limit) to the grid's saved HTML, so the CMS shows what a visitor ends up seeing, and
 * drops the now unused "load more" spinner and link. Posts already in the grid are skipped; images
 * become their Media addresses (only files the media library has), links become site paths.
 * Reads kanerika.com with GET only, ?e-page-<widget>=<n>, one request per page.
 *
 *   npx tsx scripts/pages/fix-loop-grid-pages.ts --path=/agentic-ai-roi-calculator/ --widget=a202a22          # dry run
 *   npx tsx scripts/pages/fix-loop-grid-pages.ts --path=/agentic-ai-roi-calculator/ --widget=a202a22 --write
 */
import 'dotenv/config'

import fs from 'node:fs'

import config from '@payload-config'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string][])
const PATH = args.path
const WIDGET = args.widget
const WRITE = 'write' in args
if (!PATH || !WIDGET) throw new Error('--path= and --widget= are required')

type Json = Record<string, unknown>
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)
const page = (await payload.find({ collection: 'pages', where: { path: { equals: PATH } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Json | undefined
if (!page) throw new Error(`no page ${PATH}`)
// A save would publish someone's unpublished draft changes: leave such a page alone.
const latest = await payload.findVersions({ collection: 'pages', where: { parent: { equals: page.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
if ((latest.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') throw new Error(`${PATH} has unpublished draft changes: not changed`)

// The grid's block, and its page limit from the WordPress settings.
let grid: Json | undefined
const find = (x: unknown) => {
  if (grid || !x || typeof x !== 'object') return
  const o = x as Json
  if (o.elementId === WIDGET && typeof o.html === 'string') grid = o
  else for (const v of Object.values(o)) find(v)
}
find(page.content)
if (!grid) throw new Error(`no grid ${WIDGET} on ${PATH}`)
const wp = (JSON.parse(fs.readFileSync('wp-exports/cache/content-pages.json', 'utf8')) as { id: number; meta?: { _elementor_data?: string } }[]).find((d) => d.meta?._elementor_data?.includes(`"${WIDGET}"`))
let settings: Json = {}
const walk = (ns: { id?: string; settings?: Json; elements?: unknown[] }[]) => {
  for (const n of ns ?? []) {
    if (n.id === WIDGET) settings = n.settings ?? {}
    walk((n.elements ?? []) as never)
  }
}
walk(JSON.parse(wp?.meta?._elementor_data ?? '[]'))
if (!/load_more/.test(String(settings.pagination_type))) throw new Error(`grid ${WIDGET} does not load more posts on kanerika.com (${String(settings.pagination_type)})`)
const limit = Number(settings.pagination_page_limit) || 1
console.log(`grid ${WIDGET}: ${String(settings.posts_per_page)} posts a page, up to ${limit} pages`)

const dom = new JSDOM(`<body>${grid.html as string}</body>`).window.document
const container = dom.querySelector('.elementor-loop-container')
if (!container) throw new Error('no .elementor-loop-container in the saved grid')
const have = new Set([...container.querySelectorAll('.e-loop-item')].map((e) => [...e.classList].find((c) => /^e-loop-item-\d+$/.test(c))))

const mediaUrl = new Map<string, string | null>()
async function localize(html: string): Promise<string> {
  for (const url of new Set(html.match(/https?:\/\/(?:www\.)?kanerika\.com\/wp-content\/uploads\/[^"')\s]+/g) ?? [])) {
    const file = decodeURIComponent(url.split('/').pop()!.split('?')[0])
    if (!mediaUrl.has(file)) {
      const m = (await payload.find({ collection: 'media', where: { filename: { equals: file } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Json | undefined
      mediaUrl.set(file, m ? `/api/media/file/${encodeURIComponent(file)}` : null)
    }
    const local = mediaUrl.get(file)
    if (local) html = html.split(url).join(local)
    else console.log(`  ! not in the media library: ${file} (left as is)`)
  }
  return html
    .replace(/(href=["'])https?:\/\/(www\.)?kanerika\.com(?=\/|["'])/gi, '$1')
    .replace(/\s(srcset|sizes)=["'][^"']*["']/gi, '')
    .replace(/\belementor-invisible\b/g, '')
}

let added = 0
for (let n = 2; n <= limit; n++) {
  const url = `https://kanerika.com${PATH}?e-page-${WIDGET}=${n}`
  await new Promise((r) => setTimeout(r, 3000))
  const res = await fetch(url, { headers: UA })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  const src = new JSDOM(await res.text()).window.document.querySelector(`[data-id="${WIDGET}"] .elementor-loop-container`)
  if (!src) break
  let style: Element | null = null
  for (const el of [...src.children]) {
    // Per-post styles (background image) come right before their post; the shared template CSS is already in the grid.
    if (el.tagName === 'STYLE') {
      if (/^loop-dynamic-/.test(el.id)) style = el
      continue
    }
    const key = [...el.classList].find((c) => /^e-loop-item-\d+$/.test(c))
    if (!key) continue
    if (have.has(key)) {
      // Already in the grid (an earlier run) but without its own style: add the style before it.
      const own = style && style.textContent?.includes(`.${key} `) ? style : null
      const there = container.querySelector(`.${key}`)
      if (own && there && ![...container.querySelectorAll('style')].some((s) => s.textContent?.includes(`.${key} `))) {
        there.insertAdjacentHTML('beforebegin', await localize(own.outerHTML))
        console.log(`  page ${n}: style added for ${key}`)
        added++
      }
      style = null
      continue
    }
    have.add(key)
    const title = el.querySelector('h1,h2,h3,h4,h5,h6')?.textContent?.trim()
    console.log(`  page ${n}: + ${title ?? key}`)
    container.insertAdjacentHTML('beforeend', await localize((style?.outerHTML ?? '') + el.outerHTML))
    added++
    style = null
  }
}

// Nothing more to load: the spinner, "no more posts" message and next-page link go.
dom.querySelectorAll('.e-load-more-anchor, .e-load-more-spinner, .e-load-more-message, .e-load-more-pagination').forEach((e: Element) => e.remove())
console.log(`${added} change(s); ${have.size} posts in the grid now.`)

if (WRITE && added) {
  grid.html = dom.body.innerHTML
  await payload.update({ collection: 'pages', id: page.id as number, data: { content: page.content } as never, overrideAccess: true, context: { skipNotify: true } })
  console.log('Saved.')
} else console.log(WRITE ? 'Nothing to save.' : 'Dry run: nothing written. Run with --write to save.')
process.exit(0)
