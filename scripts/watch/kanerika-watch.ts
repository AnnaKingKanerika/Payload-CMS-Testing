/**
 * Nightly watch of kanerika.com (WordPress): what was added, changed, removed
 * or unpublished since the last run — posts, pages, custom post types,
 * Elementor templates/popups, menus, redirects, plugins, theme, front-end assets.
 *
 * Read-only: GET requests only (via scripts/wp-import/wp.ts).
 *
 *   npx tsx scripts/watch/kanerika-watch.ts            run now
 *   npx tsx scripts/watch/kanerika-watch.ts --nightly  run only once per night (22:00–05:00), for Task Scheduler
 *
 * Output (git-ignored): wp-exports/watch/
 *   snapshots/latest.json      state from the last run (the diff baseline)
 *   reports/YYYY-MM-DD.md      the night's report
 *   last-run.txt               night stamp, so the repeating trigger runs once a night
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFile } from 'node:child_process'
import { wpGet, wpGetAll, WP_URL } from '../wp-import/wp'

const OUT = path.resolve('wp-exports/watch')
const SNAP = path.join(OUT, 'snapshots/latest.json')
const STAMP = path.join(OUT, 'last-run.txt')
const nightly = process.argv.includes('--nightly')

/** The "night" a moment belongs to: 00:00–04:59 counts as the previous evening. */
const nightOf = (d: Date) => {
  const n = new Date(d)
  if (n.getHours() < 5) n.setDate(n.getDate() - 1)
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}

const now = new Date()
const night = nightOf(now)
if (nightly) {
  const h = now.getHours()
  if (h >= 5 && h < 22) process.exit(0)
  if (fs.existsSync(STAMP) && fs.readFileSync(STAMP, 'utf8').trim() === night) process.exit(0)
}

type Item = { id: number; type: string; status: string; title: string; link: string; modified: string }
type Snapshot = {
  takenAt: string
  items: Record<string, Item> // key: `${type}:${id}`
  plugins: Record<string, { status: string; version: string }>
  theme: string
  assets: string[] // front-end script/style URLs with ?ver= (homepage + a blog post)
  menuHash: string
  redirects: Record<string, string> // id -> "source => target (code, enabled)"
  sitemapUrls: string[]
  warnings: string[]
}

const CONTENT_TYPES = [
  'posts', 'pages', 'case-study', 'checklist', 'datasheet-page', 'knowledge-hub', 'webinars',
  'elementor_library', 'blocks', 'e-floating-buttons',
]
const STATUSES = 'publish,future,draft,pending,private'
const decode = (s: string) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'")
const sha = (s: string) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12)

async function take(): Promise<Snapshot> {
  const warnings: string[] = []
  const items: Snapshot['items'] = {}

  for (const type of CONTENT_TYPES) {
    try {
      type Raw = { id: number; status: string; link: string; modified_gmt: string; title?: { raw?: string; rendered?: string } }
      const rows = await wpGetAll<Raw>(type, { context: 'edit', status: STATUSES, _fields: 'id,status,link,modified_gmt,title' })
      for (const r of rows) {
        items[`${type}:${r.id}`] = {
          id: r.id, type, status: r.status, link: r.link,
          title: decode(r.title?.raw ?? r.title?.rendered ?? ''), modified: r.modified_gmt,
        }
      }
    } catch (e) {
      warnings.push(`Could not read ${type}: ${(e as Error).message}`)
    }
  }

  // Plugins + theme (need an admin login; otherwise the asset list below still shows plugin versions).
  const plugins: Snapshot['plugins'] = {}
  try {
    const { body } = await wpGet<{ plugin: string; status: string; version: string }[]>('/wp-json/wp/v2/plugins?_fields=plugin,status,version')
    for (const p of body) plugins[p.plugin] = { status: p.status, version: p.version }
  } catch (e) {
    warnings.push(`Plugin list not readable (${(e as Error).message}); relying on front-end assets.`)
  }
  let theme = ''
  try {
    const { body } = await wpGet<{ stylesheet: string; version: string }[]>('/wp-json/wp/v2/themes?status=active&_fields=stylesheet,version')
    theme = body.map((t) => `${t.stylesheet} ${t.version}`).join(', ')
  } catch (e) {
    warnings.push(`Theme not readable: ${(e as Error).message}`)
  }

  // Front-end assets: plugin/theme JS+CSS with versions, plus third-party scripts (trackers, chat, forms).
  const assets = new Set<string>()
  const latestPost = Object.values(items).find((i) => i.type === 'posts' && i.status === 'publish')
  for (const url of [WP_URL + '/', latestPost?.link].filter(Boolean) as string[]) {
    try {
      const html = await (await fetch(url, { headers: { 'User-Agent': 'kanerika-watch' } })).text()
      for (const m of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)=["']([^"']+)["'][^>]*>/gi)) {
        const tag = m[0]
        const src = m[1]
        if (/^<link/i.test(tag) && !/stylesheet|preload/i.test(tag)) continue
        if (!/\.(js|css)(\?|$)|googletagmanager|gtag|hubspot|hs-scripts|clarity|linkedin|facebook|zoho|calendly/i.test(src)) continue
        // Keep plugin/theme name + ver, or a third-party host+path; drop cache-busting noise.
        const u = new URL(src, WP_URL)
        const ver = u.searchParams.get('ver')
        const local = u.hostname.endsWith('kanerika.com')
        assets.add(local ? `${u.pathname}${ver ? `?ver=${ver}` : ''}` : `${u.hostname}${u.pathname}`)
      }
    } catch (e) {
      warnings.push(`Could not fetch ${url}: ${(e as Error).message}`)
    }
  }

  let menuHash = ''
  try {
    const menu = await wpGetAll<{ id: number; title: { rendered: string }; url: string; parent: number; menu_order: number; menus: number }>(
      'menu-items', { _fields: 'id,title,url,parent,menu_order,menus' },
    )
    menuHash = sha(JSON.stringify(menu.map((m) => [m.id, m.title.rendered, m.url, m.parent, m.menu_order, m.menus])))
  } catch (e) {
    warnings.push(`Menus not readable: ${(e as Error).message}`)
  }

  const redirects: Snapshot['redirects'] = {}
  try {
    for (let page = 0; ; page++) {
      type R = { id: number; url: string; action_data?: { url?: string }; action_code: number; enabled: boolean }
      const { body } = await wpGet<{ items: R[]; total: number }>(`/wp-json/redirection/v1/redirect?page=${page}&per_page=200`)
      for (const r of body.items) redirects[r.id] = `${r.url} => ${r.action_data?.url ?? ''} (${r.action_code}${r.enabled ? '' : ', disabled'})`
      if (body.items.length < 200) break
    }
  } catch (e) {
    warnings.push(`Redirects not readable: ${(e as Error).message}`)
  }

  // Public sitemap: catches anything public that the REST API types above do not cover.
  const sitemapUrls: string[] = []
  try {
    const index = await (await fetch(`${WP_URL}/sitemap_index.xml`)).text()
    for (const [, loc] of index.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const xml = await (await fetch(loc)).text()
      for (const [, u] of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)) sitemapUrls.push(u)
    }
  } catch (e) {
    warnings.push(`Sitemap not readable: ${(e as Error).message}`)
  }

  return { takenAt: now.toISOString(), items, plugins, theme, assets: [...assets].sort(), menuHash, redirects, sitemapUrls: sitemapUrls.sort(), warnings }
}

function report(prev: Snapshot | null, cur: Snapshot): { md: string; changes: number } {
  const L: string[] = [`# kanerika.com watch — ${night}`, '', `Run at ${now.toLocaleString()}.`, '']
  let changes = 0
  const line = (i: Item, extra = '') => `- **${i.title || '(no title)'}** — ${i.type} #${i.id}, ${i.status}${extra} — ${i.link}`

  if (!prev) {
    const counts: Record<string, number> = {}
    for (const i of Object.values(cur.items)) counts[`${i.type} (${i.status})`] = (counts[`${i.type} (${i.status})`] ?? 0) + 1
    L.push('First run: baseline recorded, nothing to compare yet.', '', ...Object.entries(counts).sort().map(([k, n]) => `- ${k}: ${n}`))
    L.push(`- plugins: ${Object.keys(cur.plugins).length}, front-end assets: ${cur.assets.length}, redirects: ${Object.keys(cur.redirects).length}, sitemap URLs: ${cur.sitemapUrls.length}`)
  } else {
    const added: Item[] = [], changed: string[] = [], removed: Item[] = []
    for (const [k, i] of Object.entries(cur.items)) {
      const p = prev.items[k]
      if (!p) { added.push(i); continue }
      const what: string[] = []
      if (p.status !== i.status) what.push(`status ${p.status} → ${i.status}`)
      if (p.title !== i.title) what.push(`title was "${p.title}"`)
      if (p.link !== i.link) what.push(`URL was ${p.link}`)
      if (p.modified !== i.modified && !what.length) what.push('content edited')
      if (what.length) changed.push(line(i, ` (${what.join('; ')}, modified ${i.modified}Z)`))
    }
    for (const [k, p] of Object.entries(prev.items)) if (!cur.items[k]) removed.push(p)

    const section = (title: string, rows: string[]) => {
      if (!rows.length) return
      changes += rows.length
      L.push(`## ${title} (${rows.length})`, '', ...rows, '')
    }
    const byType = (a: Item[]) => a.sort((x, y) => x.type.localeCompare(y.type) || y.id - x.id)
    section('New items', byType(added).map((i) => line(i)))
    section('Changed items', changed)
    section('Deleted / trashed items', byType(removed).map((i) => line(i)))

    const pl: string[] = []
    for (const [k, v] of Object.entries(cur.plugins)) {
      const p = prev.plugins[k]
      if (!p) pl.push(`- added: ${k} ${v.version} (${v.status})`)
      else if (p.version !== v.version || p.status !== v.status) pl.push(`- ${k}: ${p.version} ${p.status} → ${v.version} ${v.status}`)
    }
    for (const k of Object.keys(prev.plugins)) if (!cur.plugins[k]) pl.push(`- removed: ${k}`)
    if (prev.theme !== cur.theme) pl.push(`- theme: ${prev.theme} → ${cur.theme}`)
    if (prev.menuHash && prev.menuHash !== cur.menuHash) pl.push('- navigation menus changed (items, links or order)')
    const aAdd = cur.assets.filter((a) => !prev.assets.includes(a))
    const aDel = prev.assets.filter((a) => !cur.assets.includes(a))
    pl.push(...aAdd.map((a) => `- new front-end asset: ${a}`), ...aDel.map((a) => `- front-end asset gone: ${a}`))
    section('Functionality (plugins, theme, menus, scripts)', pl)

    const rd: string[] = []
    for (const [id, v] of Object.entries(cur.redirects)) {
      if (!prev.redirects[id]) rd.push(`- new #${id}: ${v}`)
      else if (prev.redirects[id] !== v) rd.push(`- changed #${id}: ${prev.redirects[id]} → ${v}`)
    }
    for (const id of Object.keys(prev.redirects)) if (!cur.redirects[id]) rd.push(`- deleted #${id}: ${prev.redirects[id]}`)
    section('Redirects', rd)

    const known = new Set(Object.values(cur.items).map((i) => i.link))
    const smNew = cur.sitemapUrls.filter((u) => !prev.sitemapUrls.includes(u) && !known.has(u))
    const smGone = prev.sitemapUrls.filter((u) => !cur.sitemapUrls.includes(u) && !known.has(u))
    section('Sitemap URLs not covered above', [...smNew.map((u) => `- new: ${u}`), ...smGone.map((u) => `- gone: ${u}`)])

    if (!changes) L.push(`No changes since ${new Date(prev.takenAt).toLocaleString()}.`, '')
  }
  if (cur.warnings.length) L.push('## Warnings', '', ...cur.warnings.map((w) => `- ${w}`), '')
  return { md: L.join('\n'), changes }
}

function toast(text: string, file: string) {
  const ps = `
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
$x = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
$t = $x.GetElementsByTagName('text'); $t.Item(0).AppendChild($x.CreateTextNode('kanerika.com watch')) | Out-Null
$t.Item(1).AppendChild($x.CreateTextNode(${JSON.stringify(text).replace(/\$/g, '`$')})) | Out-Null
$x.DocumentElement.SetAttribute('launch', ${JSON.stringify(file)})
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Microsoft.Windows.Explorer').Show([Windows.UI.Notifications.ToastNotification]::new($x))`
  execFile('powershell.exe', ['-NoProfile', '-Command', ps], () => {})
}

const prev: Snapshot | null = fs.existsSync(SNAP) ? JSON.parse(fs.readFileSync(SNAP, 'utf8')) : null
const cur = await take()
if (!Object.keys(cur.items).length) {
  console.error('Nothing read from WordPress (offline or login failed); keeping the previous snapshot.', cur.warnings)
  process.exit(1)
}
const { md, changes } = report(prev, cur)
fs.mkdirSync(path.join(OUT, 'snapshots'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'reports'), { recursive: true })
const reportFile = path.join(OUT, 'reports', `${night}.md`)
fs.writeFileSync(reportFile, md)
if (prev) fs.writeFileSync(path.join(OUT, 'snapshots', `${prev.takenAt.slice(0, 10)}.json`), JSON.stringify(prev))
fs.writeFileSync(SNAP, JSON.stringify(cur))
fs.writeFileSync(STAMP, night)
console.log(md)
if (prev) toast(changes ? `${changes} change(s) found. Report: ${path.basename(reportFile)}` : 'No changes tonight.', reportFile)
