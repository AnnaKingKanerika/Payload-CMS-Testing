/**
 * Validates the WordPress Redirection rules (wp-exports/cache/redirects-<date>.json, from
 * fetch-redirects.ts) offline, against the WordPress content snapshot. Writes:
 *   wp-exports/redirects-report.md          what was found, rule by rule
 *   wp-exports/cache/redirects-clean.json   the rules worth importing (chains flattened)
 * Nothing is written to WordPress or the CMS.
 *   npx tsx scripts/wp-import/analyze-redirects.ts [file]
 */
import fs from 'fs'
import path from 'path'

type WPRedirect = {
  id: number
  url: string
  match_data?: { source?: { flag_query?: string; flag_case?: boolean; flag_trailing?: boolean; flag_regex?: boolean } }
  action_code: number
  action_type: string
  action_data?: { url?: string } | null
  match_type: string
  title?: string
  hits: number
  regex: boolean
  position: number
  last_access: string
  enabled: boolean
}

export type CleanRedirect = {
  wpIds: number[]
  from: string
  to: string
  type: '301' | '302'
  title: string
  hits: number
  external: boolean
  /** WordPress regex rule: "from" is a regular expression, "to" may use $1… */
  isPattern?: boolean
  /** WordPress "Pos": lower is checked first. */
  position: number
  /** WordPress's last hit (ISO date), if any. */
  lastAccess?: string
}

/** WordPress shows Last Access as "April 6, 2026" or "-". */
const lastAccessOf = (r: { last_access?: string }) => {
  // A calendar date: read as UTC, so it shows the same day in every time zone.
  const t = r.last_access && r.last_access !== '-' ? Date.parse(`${r.last_access} 12:00 UTC`) : NaN
  return Number.isNaN(t) ? undefined : new Date(t).toISOString()
}
/** The newest of several dates (duplicates merged into one rule). */
const newest = (dates: (string | undefined)[]) => dates.filter(Boolean).sort().pop()

const CACHE = 'wp-exports/cache'
const file =
  process.argv[2] ??
  path.join(
    CACHE,
    fs
      .readdirSync(CACHE)
      .filter((f) => /^redirects-\d{4}-\d\d-\d\d\.json$/.test(f))
      .sort()
      .pop()!,
  )
const rules = JSON.parse(fs.readFileSync(file, 'utf8')) as WPRedirect[]

const OWN_HOST = /^https?:\/\/(www\.)?kanerika\.com/i

/** Site path of a URL: own domain removed, decoded, lower case, query and #hash kept apart, trailing slash. */
function norm(raw: string): { path: string; rest: string; external: boolean } {
  let u = raw.trim()
  if (/^https?:\/\//i.test(u) && !OWN_HOST.test(u)) return { path: u, rest: '', external: true }
  u = u.replace(OWN_HOST, '') || '/'
  if (!u.startsWith('/')) u = '/' + u
  const cut = u.search(/[?#]/)
  const rest = cut >= 0 ? u.slice(cut) : ''
  let p = cut >= 0 ? u.slice(0, cut) : u
  try {
    p = decodeURIComponent(p)
  } catch {}
  p = p.toLowerCase().replace(/\/+/g, '/')
  // WordPress URLs end in "/", files (…/key.txt, …/image.png) do not.
  if (!p.endsWith('/') && !/\.[a-z0-9]{2,5}$/.test(p)) p += '/'
  return { path: p, rest, external: false }
}

// ---- What exists on WordPress (snapshot) ----
const existing = new Map<string, string>() // path -> what it is
const addLinks = (f: string, what: string) => {
  const full = path.join(CACHE, f)
  if (!fs.existsSync(full)) return
  const items = JSON.parse(fs.readFileSync(full, 'utf8')) as { link?: string; status?: string }[]
  for (const it of items) if (it.link && (!it.status || it.status === 'publish')) existing.set(norm(it.link).path, what)
}
addLinks('content-posts.json', 'post')
addLinks('content-pages.json', 'page')
addLinks('content-case-study.json', 'case study')
addLinks('content-checklist.json', 'checklist')
addLinks('content-datasheet-page.json', 'data sheet')
addLinks('content-knowledge-hub.json', 'pillar page')
addLinks('content-webinars.json', 'webinar')
addLinks('tax-categories.json', 'category archive')
addLinks('tax-tags.json', 'tag archive')
existing.set('/', 'home page')

// ---- Sort the rules ----
const report: Record<string, string[]> = {
  disabled: [],
  notRedirect: [],
  regex: [],
  self: [],
  dupSame: [],
  dupConflict: [],
  loop: [],
  chain: [],
  sourceIsContent: [],
  targetMissing: [],
  converted: [],
}
const line = (r: WPRedirect, extra = '') =>
  `#${r.id} \`${r.url}\` → \`${r.action_data?.url ?? '(none)'}\` (${r.action_code}, ${r.hits} hits${r.title ? `, "${r.title}"` : ''})${extra ? ' ' + extra : ''}`

// WordPress checks rules by position, then id: the first match wins.
const ordered = [...rules].sort((a, b) => a.position - b.position || a.id - b.id)
/** Plain-English meaning of WordPress's pattern (regex) rules, shown as their Note in the CMS. */
const PATTERN_NOTES: Record<number, string> = {
  3615: 'Old Medium link /data-blog/everything-you-need-to-know-about-devops (and anything after it) → Custom Software Development',
  3331: 'Author pages of Kanishka Goel, any sub-page (/author/kanishka_goel/…) → Blogs',
  3330: 'Date archives like /2024/05/ or /2024/05/12/ → Blogs',
  3329: 'RSS feed of an article, e.g. /blogs/post-name/feed/ → the article itself',
  3293: 'Old /datasheet-page/name/ addresses → the same data sheet at /datasheets/name/',
  3178: 'Broken links with quotes and the full kanerika.com address inside the path → the clean address',
  3333: 'Junk addresses ending in "*", e.g. /wp-content/uploads/* → Home',
  3332: 'Cookie-banner stylesheet requested with a placeholder name → the real file',
}
const patterns: CleanRedirect[] = []
type Kept = { rule: WPRedirect; from: string; to: string; rest: string; external: boolean; type: '301' | '302'; ids: number[] }
const bySource = new Map<string, Kept>()

for (const r of ordered) {
  if (!r.enabled) {
    report.disabled.push(line(r))
    continue
  }
  if (r.regex || r.match_data?.source?.flag_regex) {
    report.regex.push(line(r))
    if (r.action_type === 'url' && r.action_data?.url) {
      patterns.push({
        wpIds: [r.id],
        from: r.url,
        to: r.action_data.url.replace(OWN_HOST, '') || '/',
        type: r.action_code === 302 || r.action_code === 307 ? '302' : '301',
        title: [PATTERN_NOTES[r.id], r.title].filter(Boolean).join(' · '),
        hits: r.hits,
        external: /^https?:\/\//i.test(r.action_data.url) && !OWN_HOST.test(r.action_data.url),
        isPattern: true,
        position: r.position,
        lastAccess: lastAccessOf(r),
      })
    }
    continue
  }
  if (r.action_type !== 'url' || !r.action_data?.url || ![301, 302, 307, 308].includes(r.action_code)) {
    report.notRedirect.push(line(r, `[action: ${r.action_type} ${r.action_code}]`))
    continue
  }
  const src = norm(r.url)
  const dst = norm(r.action_data.url)
  // Files the new site serves itself (public/), e.g. the IndexNow key: no redirect needed.
  if (!src.external && fs.existsSync(path.join('public', src.path))) {
    report.notRedirect.push(line(r, '[the new site serves this file itself (public/)]'))
    continue
  }
  if (src.external) {
    report.notRedirect.push(line(r, '[source is another domain]'))
    continue
  }
  if (!dst.external && dst.path === src.path && !dst.rest) {
    report.self.push(line(r))
    continue
  }
  const type: '301' | '302' = r.action_code === 302 || r.action_code === 307 ? '302' : '301'
  if (r.action_code === 307 || r.action_code === 308) report.converted.push(line(r, `[${r.action_code} kept as ${type}]`))
  const prev = bySource.get(src.path)
  if (prev) {
    const same = prev.to === dst.path && prev.rest === dst.rest
    ;(same ? report.dupSame : report.dupConflict).push(
      line(r, same ? `[same as #${prev.rule.id}, removed]` : `[WordPress uses #${prev.rule.id} → \`${prev.rule.action_data?.url}\`; this one never runs, removed]`),
    )
    prev.ids.push(r.id)
    continue
  }
  bySource.set(src.path, { rule: r, from: src.path, to: dst.path, rest: dst.rest, external: dst.external, type, ids: [r.id] })
}

// Chains (A → B → C) become A → C; loops are dropped.
for (const k of bySource.values()) {
  if (k.external) continue
  const seen = new Set([k.from])
  let to = k.to
  let rest = k.rest
  let hops = 0
  while (!rest && bySource.has(to) && !seen.has(to)) {
    seen.add(to)
    const next = bySource.get(to)!
    to = next.to
    rest = next.rest
    hops++
    if (next.external) break
  }
  if (seen.has(to) && !bySource.get(to)?.external) {
    report.loop.push(line(k.rule, '[loops back, removed]'))
    bySource.delete(k.from)
    continue
  }
  if (hops) {
    report.chain.push(line(k.rule, `[${hops + 1} hops, now straight to \`${to}${rest}\`]`))
    k.to = to
    k.rest = rest
  }
}

// Sources that are live content (WordPress: the redirect hides the page; the CMS: the page wins).
for (const k of bySource.values()) {
  const what = existing.get(k.from)
  if (what) report.sourceIsContent.push(line(k.rule, `[source is a published ${what}]`))
  if (!k.external && !existing.get(k.to)) report.targetMissing.push(line(k.rule, `[target \`${k.to}\` not found in the WordPress snapshot]`))
}

const clean: CleanRedirect[] = [...bySource.values()].map((k) => ({
  wpIds: k.ids,
  from: k.from,
  to: k.external ? k.to : k.to + k.rest,
  type: k.type,
  title: k.rule.title ?? '',
  hits: k.ids.reduce((n, id) => n + (rules.find((r) => r.id === id)?.hits ?? 0), 0),
  external: k.external,
  position: k.rule.position,
  lastAccess: newest(k.ids.map((id) => lastAccessOf(rules.find((r) => r.id === id) ?? {}))),
}))
// Pattern rules after the exact ones, in WordPress's order (the website checks them in that order).
clean.push(...patterns)
fs.writeFileSync(path.join(CACHE, 'redirects-clean.json'), JSON.stringify(clean, null, 1))

const sections: [keyof typeof report, string, string][] = [
  ['disabled', 'Disabled in WordPress', 'Removed: switched off, they do nothing.'],
  ['self', 'Redirect to itself', 'Removed: source and target are the same address.'],
  ['dupSame', 'Duplicates (same source, same target)', 'Removed: one copy kept.'],
  ['dupConflict', 'Conflicting duplicates (same source, different target)', 'Removed: WordPress only ever runs the first one (kept). Check the kept target is the right one.'],
  ['loop', 'Loops', 'Removed: they send visitors in a circle.'],
  ['chain', 'Chains flattened', 'Kept, pointed straight at the final page (one hop instead of several: better for SEO).'],
  ['regex', 'Pattern (regex) rules', 'Imported as pattern rules ("Pattern (regex)" ticked), checked after the exact addresses, in WordPress order.'],
  ['notRedirect', 'Not a redirect (404 / 410 / pass-through / other domain)', 'Not imported: the CMS answers unknown addresses with 404 by itself.'],
  ['converted', '307 / 308 codes', 'Kept as 302 / 301 (the CMS offers those two).'],
  ['sourceIsContent', 'Source is a live page', 'Kept, but check: on WordPress the redirect hides that page; on the new site the page will show instead. Unpublish the page or delete the redirect.'],
  ['targetMissing', 'Target not found', 'Kept, but check: the target was not in the WordPress snapshot of 19 Nov (deleted, renamed, a listing page, or created later).'],
]
const md = [
  `# WordPress redirects: validation`,
  ``,
  `Source: ${path.basename(file)} (${rules.length} rules, WordPress Redirection plugin). Checked against the WordPress content snapshot (posts, pages, case studies, resources, webinars, categories, tags).`,
  ``,
  `**Result: ${clean.length} redirects to import** (${rules.length - clean.length} removed or not importable).`,
  ``,
  `| Check | Rules | What happens |`,
  `|---|---|---|`,
  ...sections.map(([k, title, what]) => `| ${title} | ${report[k].length} | ${what} |`),
  ``,
  ...sections.flatMap(([k, title, what]) => (report[k].length ? [`## ${title} (${report[k].length})`, ``, what, ``, ...report[k].map((l) => `- ${l}`), ``] : [])),
].join('\n')
fs.writeFileSync('wp-exports/redirects-report.md', md)

console.log(`rules: ${rules.length}  →  to import: ${clean.length}`)
for (const [k, title] of sections) console.log(`  ${title}: ${report[k].length}`)
console.log('external targets:', clean.filter((c) => c.external).length, ' 302s:', clean.filter((c) => c.type === '302').length)
console.log('report: wp-exports/redirects-report.md, clean list: wp-exports/cache/redirects-clean.json')
