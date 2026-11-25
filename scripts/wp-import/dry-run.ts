/**
 * WordPress -> CMS migration, STAGE 1: read-only dry run.
 *
 *   npm run wp:dry-run              (uses the cached snapshot when there is one)
 *   npm run wp:dry-run -- --refresh (downloads everything again)
 *
 * Reads kanerika.com (GET only) and writes a snapshot to wp-exports/cache/ and a report to
 * wp-exports/import-log/. It never writes to the CMS database and never changes WordPress.
 */
import 'dotenv/config'

import fs from 'node:fs'
import path from 'node:path'

import { CONTENT_TYPES, STATUSES, TAXONOMIES, cmsStatus, roleFor } from './map'
import { WP_URL, wpGet, wpGetAll } from './wp'
import { DEFAULT_PERMALINKS } from '../../src/lib/site/permalinks'
import { categoryPath, docPath, emptyLinker, termPath, type Linker } from '../../src/lib/site/routes'

const CACHE = path.resolve('wp-exports/cache')
const LOG = path.resolve('wp-exports/import-log')
const REFRESH = process.argv.includes('--refresh')
const SITE_URL = process.env.SITE_URL || 'http://localhost:3000'

fs.mkdirSync(CACHE, { recursive: true })
fs.mkdirSync(LOG, { recursive: true })

const log = (...a: unknown[]) => console.log(...a)

/** Fetch once, then reuse the snapshot unless --refresh. */
async function cached<T>(name: string, load: () => Promise<T>): Promise<T> {
  const file = path.join(CACHE, `${name}.json`)
  if (!REFRESH && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')) as T
  const data = await load()
  fs.writeFileSync(file, JSON.stringify(data))
  return data
}

type Rendered = { raw?: string; rendered?: string }
type WPItem = {
  id: number
  date: string
  date_gmt: string
  modified_gmt: string
  slug: string
  status: string
  type: string
  link: string
  title: Rendered
  content: Rendered
  excerpt: Rendered
  author: number
  featured_media: number
  parent?: number
  menu_order?: number
  template?: string
  acf?: Record<string, unknown> | unknown[]
  meta?: Record<string, unknown>
  yoast_head_json?: Record<string, unknown>
  [taxonomy: string]: unknown
}
type WPTerm = { id: number; name: string; slug: string; description: string; parent?: number; count: number; link: string }
type WPUser = { id: number; name: string; slug: string; email?: string; roles?: string[]; acf?: Record<string, unknown> | unknown[] }
type WPMedia = {
  id: number
  source_url: string
  mime_type: string
  alt_text: string
  title: Rendered
  caption: Rendered
  media_details?: { filesize?: number; width?: number; height?: number }
}

const pathOf = (link: string) => {
  try {
    const u = new URL(link)
    return decodeURIComponent(u.pathname)
  } catch {
    return ''
  }
}

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '—')

// ---------------------------------------------------------------------------
// 1. Snapshot (read-only)
// ---------------------------------------------------------------------------
async function snapshot() {
  log(`Reading ${WP_URL} (read-only)…`)
  const me = await wpGet<{ name: string; roles: string[] }>('/wp-json/wp/v2/users/me?context=edit&_fields=name,roles')
  log(`  signed in as ${me.body.name} (${me.body.roles.join(', ')})`)

  const settings = await cached('settings', async () => (await wpGet('/wp-json/wp/v2/settings')).body as Record<string, unknown>)

  const terms: Record<string, WPTerm[]> = {}
  for (const t of TAXONOMIES) {
    terms[t.wp] = await cached(`tax-${t.wp}`, () =>
      wpGetAll<WPTerm>(t.wp, { context: 'edit', _fields: 'id,name,slug,description,parent,count,link' }),
    )
    log(`  ${t.label}: ${terms[t.wp].length}`)
  }

  const users = await cached('users', () =>
    wpGetAll<WPUser>('users', { context: 'edit', _fields: 'id,name,slug,email,roles,acf' }),
  )
  log(`  Users: ${users.length}`)

  const content: Record<string, WPItem[]> = {}
  for (const ct of CONTENT_TYPES) {
    const fields = [
      'id', 'date', 'date_gmt', 'modified_gmt', 'slug', 'status', 'type', 'link', 'title', 'content', 'excerpt',
      'author', 'featured_media', 'parent', 'menu_order', 'template', 'acf', 'meta', 'yoast_head_json',
      ...ct.taxonomies,
    ].join(',')
    content[ct.wp] = await cached(`content-${ct.wp}`, () =>
      wpGetAll<WPItem>(ct.wp, { context: 'edit', status: STATUSES.join(','), _fields: fields }, (n, of) =>
        process.stdout.write(`\r  ${ct.label}: page ${n}/${of}   `),
      ),
    )
    process.stdout.write('\n')
    log(`  ${ct.label}: ${content[ct.wp].length}`)
  }

  const redirects = await cached('redirects', fetchRedirects)
  log(`  Redirects: ${redirects.length}`)

  return { settings, terms, users, content, redirects }
}

type Redirect = { id: number; url: string; action_data?: { url?: string } | string; action_code: number; match_type: string; regex: boolean; enabled: boolean }

async function fetchRedirects(): Promise<Redirect[]> {
  const out: Redirect[] = []
  for (let page = 0; page < 200; page++) {
    const { body } = await wpGet<{ items: Redirect[]; total: number }>(`/wp-json/redirection/v1/redirect?page=${page}&per_page=200`)
    out.push(...body.items)
    if (!body.items.length || out.length >= body.total) break
  }
  return out
}

// ---------------------------------------------------------------------------
// 2. Checks
// ---------------------------------------------------------------------------
type Snapshot = Awaited<ReturnType<typeof snapshot>>

function urlParity(s: Snapshot) {
  const cats = s.terms.categories
  const linker: Linker = emptyLinker(DEFAULT_PERMALINKS)
  for (const c of cats) linker.categories.set(c.id, { id: c.id, slug: c.slug, name: c.name, parent: c.parent || null })

  const pagesById = new Map(s.content.pages.map((p) => [p.id, p]))
  const pagePath = (p: WPItem, seen = new Set<number>()): string => {
    if (seen.has(p.id)) return `/${p.slug}/`
    seen.add(p.id)
    const parent = p.parent ? pagesById.get(p.parent) : undefined
    return parent ? `${pagePath(parent, seen).replace(/\/$/, '')}/${p.slug}/` : `/${p.slug}/`
  }

  const rows: { type: string; id: number; wp: string; cms: string; note?: string }[] = []
  const urls = new Map<string, string>() // url -> "type #id", to find collisions

  for (const ct of CONTENT_TYPES) {
    for (const item of s.content[ct.wp]) {
      if (item.status !== 'publish') continue
      const wpPath = pathOf(item.link)
      let cms: string
      let note: string | undefined
      if (ct.cms === 'posts') {
        // Primary category = the category whose path is in the live URL (Yoast primary).
        const catPathInURL = wpPath.split('/').filter(Boolean).slice(0, -1).join('/')
        const ids = (item.categories as number[] | undefined) ?? []
        const primary = ids.find((id) => categoryPath(linker, id) === catPathInURL) ?? cats.find((c) => categoryPath(linker, c.id) === catPathInURL)?.id
        if (!primary) note = `category path "${catPathInURL}" not found among WordPress categories`
        cms = docPath(linker, 'posts', { slug: decodeURIComponent(item.slug), primaryCategory: primary ?? null, categories: ids })
      } else if (ct.cms === 'pages') {
        cms = decodeURIComponent(pagePath(item))
      } else {
        cms = docPath(linker, ct.cms, { slug: decodeURIComponent(item.slug) })
      }
      rows.push({ type: ct.label, id: item.id, wp: wpPath, cms, note })
      const key = cms
      if (urls.has(key)) rows.push({ type: ct.label, id: item.id, wp: wpPath, cms, note: `URL collision with ${urls.get(key)}` })
      urls.set(key, `${ct.label} #${item.id}`)
    }
  }

  // Category and tag archives
  const archives: { kind: string; wp: string; cms: string }[] = []
  for (const c of cats) archives.push({ kind: 'Category', wp: pathOf(c.link), cms: termPath(linker, 'categories', c) })
  for (const t of s.terms.tags.slice(0, 200)) archives.push({ kind: 'Tag', wp: pathOf(t.link), cms: termPath(linker, 'tags', t) })

  const mismatches = rows.filter((r) => r.wp !== r.cms || r.note)
  const archiveMismatches = archives.filter((a) => a.wp !== a.cms)
  return { checked: rows.length, mismatches, archivesChecked: archives.length, archiveMismatches }
}

const UPLOAD_RE = /(?:https?:)?\/\/(?:www\.)?kanerika\.com\/wp-content\/uploads\/[^"'\s)<>\\]+|(?<=["'(\s])\/wp-content\/uploads\/[^"'\s)<>\\]+/gi

/** Original file URL for a resized one: banner-300x200.webp -> banner.webp */
const originalUpload = (u: string) =>
  (u.startsWith('/') ? `https://kanerika.com${u}` : u.replace(/^\/\//, 'https://'))
    .replace(/^http:/, 'https:')
    .replace('://www.', '://')
    .split(/[?#]/)[0]
    .replace(/-\d{2,5}x\d{2,5}(?=\.[a-z0-9]+$)/i, '')

function usedMedia(s: Snapshot) {
  const featured = new Set<number>()
  const acfIds = new Set<number>()
  const inContent = new Set<string>()
  const acfImageFields = new Set([
    'spotlight_banner', 'infographic_preview_image', 'whitepaper_pdf', 'overview', 'technological_arsenal_image_1',
    'technological_arsenal_image_2', 'technological_arsenal_image_3', 'technological_arsenal_image_4',
    'technological_arsenal_image_5', 'business_impact_image', 'why_kanerika_image', 'testimonial_image',
    'carousel_image', 'carousel_image_mobile', 'speaker_photo', 'author_profile_picture',
  ])
  const collectAcf = (acf: unknown) => {
    if (!acf || typeof acf !== 'object' || Array.isArray(acf)) return
    for (const [k, v] of Object.entries(acf)) {
      if (!acfImageFields.has(k) || !v) continue
      if (typeof v === 'number') acfIds.add(v)
      else if (typeof v === 'object' && 'id' in (v as object)) acfIds.add(Number((v as { id: number }).id))
      else if (typeof v === 'string') inContent.add(originalUpload(v))
    }
  }
  for (const ct of CONTENT_TYPES) {
    for (const item of s.content[ct.wp]) {
      if (item.featured_media) featured.add(item.featured_media)
      collectAcf(item.acf)
      const html = `${item.content?.raw ?? ''} ${item.content?.rendered ?? ''} ${JSON.stringify(item.acf ?? '')}`
      for (const m of html.match(UPLOAD_RE) ?? []) inContent.add(originalUpload(m))
    }
  }
  for (const u of s.users) collectAcf(u.acf)
  return { featured, acfIds, inContent }
}

async function mediaDetails(ids: number[]) {
  return cached('media-used', async () => {
    const out: WPMedia[] = []
    for (let i = 0; i < ids.length; i += 100) {
      const chunk = ids.slice(i, i + 100)
      const { body } = await wpGet<WPMedia[]>(
        `/wp-json/wp/v2/media?per_page=100&context=edit&include=${chunk.join(',')}&_fields=id,source_url,mime_type,alt_text,title,caption,media_details`,
      )
      out.push(...body)
      process.stdout.write(`\r  media details ${Math.min(i + 100, ids.length)}/${ids.length}   `)
    }
    process.stdout.write('\n')
    return out
  })
}

function acfCoverage(s: Snapshot) {
  return CONTENT_TYPES.filter((ct) => ct.acf.length).map((ct) => {
    const seen = new Set<string>()
    let withAcf = 0
    for (const item of s.content[ct.wp]) {
      const acf = item.acf
      if (acf && typeof acf === 'object' && !Array.isArray(acf) && Object.keys(acf).length) {
        withAcf++
        Object.keys(acf).forEach((k) => seen.add(k))
      }
    }
    const missing = ct.acf.filter((f) => !seen.has(f))
    return { type: ct.label, items: s.content[ct.wp].length, withAcf, present: ct.acf.length - missing.length, expected: ct.acf.length, missing }
  })
}

const SHORTCODE_RE = /\[([a-z][a-z0-9_-]*)[^\]]*\]/gi

function contentShape(s: Snapshot) {
  const shortcodes = new Map<string, number>()
  let elementor = 0
  let elementorEmptyRaw = 0
  let absoluteLinks = 0
  const elementorByType: Record<string, number> = {}
  for (const ct of CONTENT_TYPES) {
    for (const item of s.content[ct.wp]) {
      const raw = item.content?.raw ?? ''
      for (const m of raw.matchAll(SHORTCODE_RE)) {
        if (/^(\/|https?)/.test(m[1])) continue
        shortcodes.set(m[1], (shortcodes.get(m[1]) ?? 0) + 1)
      }
      absoluteLinks += (raw.match(/https?:\/\/(?:www\.)?kanerika\.com\/(?!wp-content)/gi) ?? []).length
      if (item.meta?._elementor_edit_mode === 'builder') {
        elementor++
        elementorByType[ct.label] = (elementorByType[ct.label] ?? 0) + 1
        if (raw.replace(/<[^>]+>/g, '').trim().length < 50) elementorEmptyRaw++
      }
    }
  }
  const topShortcodes = [...shortcodes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)
  return { elementor, elementorEmptyRaw, elementorByType, topShortcodes, absoluteLinks }
}

async function conversionSample(s: Snapshot) {
  // Loaded lazily: only this check needs the CMS config (no database connection is made).
  const [{ default: configPromise }, { convertHTMLToLexical, editorConfigFactory }, { JSDOM }] = await Promise.all([
    import('../../src/payload.config'),
    import('@payloadcms/richtext-lexical'),
    import('jsdom'),
  ])
  const editorConfig = await editorConfigFactory.default({ config: await configPromise })
  const textOf = (n: unknown): string => {
    const node = n as { text?: string; children?: unknown[] }
    return (node.text ?? '') + (node.children ?? []).map(textOf).join(' ')
  }
  const results: { type: string; id: number; title: string; ok: boolean; kept: number; error?: string }[] = []
  const pick = (ct: string, n: number) => s.content[ct].filter((i) => i.status === 'publish').filter((_, i, arr) => i % Math.max(1, Math.floor(arr.length / n)) === 0).slice(0, n)
  for (const [ct, n] of [['posts', 30], ['pages', 10], ['case-study', 8], ['webinars', 5], ['knowledge-hub', 2]] as const) {
    for (const item of pick(ct, n)) {
      const elementor = item.meta?._elementor_edit_mode === 'builder'
      const html = elementor ? item.content?.rendered ?? '' : (item.content?.raw ?? '').replace(SHORTCODE_RE, '')
      const sourceText = new JSDOM(`<body>${html}</body>`).window.document.body.textContent?.replace(/\s+/g, ' ').trim() ?? ''
      try {
        const state = convertHTMLToLexical({ editorConfig, html, JSDOM })
        const kept = textOf(state.root).replace(/\s+/g, ' ').trim()
        results.push({ type: ct, id: item.id, title: item.title.raw ?? '', ok: true, kept: sourceText ? Math.min(1, kept.length / sourceText.length) : 1 })
      } catch (e) {
        results.push({ type: ct, id: item.id, title: item.title.raw ?? '', ok: false, kept: 0, error: (e as Error).message.slice(0, 120) })
      }
    }
  }
  return results
}

function yoastStats(s: Snapshot) {
  let total = 0, title = 0, desc = 0, noindex = 0, canonicalOther = 0
  for (const ct of CONTENT_TYPES) {
    for (const item of s.content[ct.wp]) {
      if (item.status !== 'publish') continue
      total++
      const y = item.yoast_head_json ?? {}
      if (y.title) title++
      if (y.description) desc++
      const robots = y.robots as { index?: string } | undefined
      if (robots?.index === 'noindex') noindex++
      if (typeof y.canonical === 'string' && pathOf(y.canonical) !== pathOf(item.link)) canonicalOther++
    }
  }
  return { total, title, desc, noindex, canonicalOther }
}

// ---------------------------------------------------------------------------
// 3. Report
// ---------------------------------------------------------------------------
async function main() {
  const s = await snapshot()

  log('\nChecking…')
  const parity = urlParity(s)
  const used = usedMedia(s)
  const media = await mediaDetails([...new Set([...used.featured, ...used.acfIds])].sort((a, b) => a - b))
  const mediaBytes = media.reduce((sum, m) => sum + (m.media_details?.filesize ?? 0), 0)
  const mediaURLs = new Set(media.map((m) => originalUpload(m.source_url)))
  const contentOnlyFiles = [...used.inContent].filter((u) => !mediaURLs.has(u))
  const acf = acfCoverage(s)
  const shape = contentShape(s)
  const yoast = yoastStats(s)
  log('  converting a sample of content to the CMS editor…')
  const conversion = await conversionSample(s)

  const counts = CONTENT_TYPES.map((ct) => {
    const by: Record<string, number> = {}
    for (const i of s.content[ct.wp]) by[i.status] = (by[i.status] ?? 0) + 1
    return { type: ct.label, total: s.content[ct.wp].length, ...by }
  })
  const roleCounts: Record<string, number> = {}
  for (const u of s.users) {
    const r = `${(u.roles ?? []).join('+') || 'none'} -> ${roleFor(u.roles ?? [])}`
    roleCounts[r] = (roleCounts[r] ?? 0) + 1
  }
  const redirects = {
    total: s.redirects.length,
    enabled: s.redirects.filter((r) => r.enabled).length,
    regex: s.redirects.filter((r) => r.regex).length,
    codes: s.redirects.reduce<Record<string, number>>((acc, r) => ((acc[r.action_code] = (acc[r.action_code] ?? 0) + 1), acc), {}),
  }
  const failed = conversion.filter((c) => !c.ok)
  const lowKept = conversion.filter((c) => c.ok && c.kept < 0.9)
  const avgKept = conversion.filter((c) => c.ok).reduce((a, c) => a + c.kept, 0) / Math.max(1, conversion.filter((c) => c.ok).length)

  const md = [
    `# WordPress dry run: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    '',
    `Source: ${WP_URL} (read-only). Nothing was written to the CMS. Placeholder domain for imported links: ${SITE_URL}`,
    '',
    '## Content',
    '| Type | Total | Published | Draft | Pending | Private | Scheduled |',
    '|---|---|---|---|---|---|---|',
    ...counts.map((c: Record<string, unknown>) => `| ${c.type} | ${c.total} | ${c.publish ?? 0} | ${c.draft ?? 0} | ${c.pending ?? 0} | ${c.private ?? 0} | ${c.future ?? 0} |`),
    '',
    `Status mapping: published stays published; draft, pending, private and scheduled arrive as drafts (${cmsStatus('draft')}). Trash is skipped.`,
    '',
    '## Taxonomies and users',
    ...TAXONOMIES.map((t) => `- ${t.label}: ${s.terms[t.wp].length}`),
    `- Users: ${s.users.length} (${Object.entries(roleCounts).map(([r, n]) => `${r}: ${n}`).join(', ')})`,
    '',
    '## URL parity (SEO)',
    `- Published items checked: ${parity.checked}. Mismatches: **${parity.mismatches.length}**.`,
    ...parity.mismatches.slice(0, 40).map((m) => `  - ${m.type} #${m.id}: WordPress \`${m.wp}\` vs CMS \`${m.cms}\`${m.note ? ` (${m.note})` : ''}`),
    `- Archives checked (all categories, first 200 tags): ${parity.archivesChecked}. Mismatches: **${parity.archiveMismatches.length}**.`,
    ...parity.archiveMismatches.slice(0, 20).map((a) => `  - ${a.kind}: WordPress \`${a.wp}\` vs CMS \`${a.cms}\``),
    '',
    '## Media actually used',
    `- Featured images: ${used.featured.size}. ACF images/files (by ID): ${used.acfIds.size}. Library details fetched: ${media.length} (${(mediaBytes / 1024 / 1024).toFixed(0)} MB).`,
    `- Files referenced inside content only (not a featured/ACF image): ${contentOnlyFiles.length}.`,
    `- Total unique files to import: about ${media.length + contentOnlyFiles.length} of 19,432 in the library.`,
    '',
    '## ACF fields coming through the API',
    '| Type | Items with ACF data | Fields present / expected | Missing fields |',
    '|---|---|---|---|',
    ...acf.map((a) => `| ${a.type} | ${a.withAcf} of ${a.items} | ${a.present} / ${a.expected} | ${a.missing.join(', ') || '—'} |`),
    '',
    '## Content',
    `- Elementor-built items: ${shape.elementor} (${Object.entries(shape.elementorByType).map(([k, v]) => `${k}: ${v}`).join(', ')}); of these, ${shape.elementorEmptyRaw} have no usable editor content and need the rendered page text.`,
    `- Links to ${WP_URL} inside content (to be pointed at ${SITE_URL}): ${shape.absoluteLinks}.`,
    `- Shortcodes found (rendered by WordPress plugins; not available in the CMS): ${shape.topShortcodes.map(([k, v]) => `[${k}] ×${v}`).join(', ') || 'none'}.`,
    `- Conversion sample: ${conversion.length} items, ${failed.length} failed, average text kept ${Math.round(avgKept * 100)}%, ${lowKept.length} kept under 90%.`,
    ...failed.map((f) => `  - FAILED ${f.type} #${f.id} "${f.title}": ${f.error}`),
    ...lowKept.slice(0, 15).map((f) => `  - ${f.type} #${f.id} "${f.title}": ${Math.round(f.kept * 100)}% of text kept`),
    '',
    '## Yoast SEO (published items)',
    `- With SEO title: ${pct(yoast.title, yoast.total)}; with meta description: ${pct(yoast.desc, yoast.total)}; noindex: ${yoast.noindex}; canonical pointing elsewhere: ${yoast.canonicalOther}.`,
    '',
    '## Redirects (Redirection plugin)',
    `- ${redirects.total} rules, ${redirects.enabled} enabled, ${redirects.regex} use regular expressions (need review), codes: ${Object.entries(redirects.codes).map(([k, v]) => `${k}: ${v}`).join(', ')}.`,
    '',
    '## Site settings',
    `- Front page: ${s.settings.show_on_front === 'page' ? `static page #${s.settings.page_on_front}` : 'latest posts'}; title "${s.settings.title}"; timezone ${s.settings.timezone}; date format ${s.settings.date_format}.`,
  ].join('\n')

  const reportFile = path.join(LOG, 'dry-run-report.md')
  fs.writeFileSync(reportFile, md)
  fs.writeFileSync(path.join(LOG, 'dry-run-details.json'), JSON.stringify({ counts, parity, acf, shape, yoast, redirects, conversion, contentOnlyFiles }, null, 1))
  log(`\n${md}\n\nReport: ${path.relative(process.cwd(), reportFile)}`)
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error('\nDry run stopped:', e instanceof Error ? e.message : e)
    process.exit(1)
  },
)
