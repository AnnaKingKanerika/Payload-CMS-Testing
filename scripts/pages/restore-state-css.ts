/**
 * Restores CSS rules of script-added classes that the page-CSS purge dropped on import.
 *
 * A page's stored CSS (elementor.css) keeps only rules whose classes are in its saved markup. Classes
 * a page's own scripts add later (classList.add("aairoi-is-visible") showing a calculator's results,
 * an "active" tab…) were not, so their rules were lost (scripts/pages/elementor/css.ts tokens() now
 * counts them for new imports). For pages already imported, this finds those classes, takes only the
 * WordPress rules that use them from the cached copy of the page (wp-exports/cache: no request to
 * kanerika.com is made), scopes them as the import did, and appends them to the stored CSS.
 * Nothing else on the page changes. Pages with unpublished draft changes are skipped.
 *
 *   npx tsx scripts/pages/restore-state-css.ts            # dry run: what would be added
 *   npx tsx scripts/pages/restore-state-css.ts --write    # append the rules
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'
import postcss, { type AtRule, type Rule } from 'postcss'

import { pageSheets, parseLikeABrowser, scopeSelector, selectorUsed, tokens } from './elementor/css'
import { originalHtml } from './elementor/live'

const WRITE = process.argv.includes('--write')

// Cached copies only: any network request is refused.
globalThis.fetch = (async (input: unknown) => {
  throw new Error(`no network in this script (wanted ${String(input).slice(0, 80)}): page not cached`)
}) as typeof fetch

const reEsc = (c: string) => c.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')
const hasRule = (css: string, c: string) => new RegExp(`\\.${reEsc(c)}(?![\\w-])`).test(css)

/** Classes the content's scripts add. */
function addedClasses(content: string): Set<string> {
  const out = new Set<string>()
  for (const m of content.matchAll(/classList\.(?:add|toggle|replace)\(([^)]{1,200})\)/g)) {
    for (const q of m[1].matchAll(/["']([A-Za-z_][\w-]*)\\?["']/g)) out.add(q[1])
  }
  return out
}

/** The WordPress rules (scoped, minified) whose selectors use one of `missing` and fit the page. */
async function rulesFor(path: string, missing: string[], wrapperClasses: string[]): Promise<string> {
  const html = await originalHtml(path)
  const sheets = await pageSheets(html)
  const t = tokens(html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (_m, js: string) => js))
  for (const c of [...wrapperClasses, 'kc-el', ...missing]) t.classes.add(c)
  const wrapper = new Set(wrapperClasses)
  const uses = new RegExp(`\\.(?:${missing.map(reEsc).join('|')})(?![\\w-])`)

  const out = postcss.root()
  for (const sheet of sheets) {
    const root = parseLikeABrowser(sheet.css, sheet.source)
    if (!root) continue
    root.walkRules((rule: Rule) => {
      const parent = rule.parent as AtRule | undefined
      if (parent?.type === 'atrule' && /keyframes$/i.test(parent.name)) return
      const kept = rule.selectors.filter((s) => uses.test(s) && selectorUsed(s, t)).map((s) => scopeSelector(s, wrapper))
      if (!kept.length) return
      const copy = rule.clone({ selectors: [...new Set(kept)] })
      // Keep the @media / @supports around it.
      let node: postcss.ChildNode = copy
      for (let p = rule.parent; p && p.type === 'atrule'; p = p.parent) node = (p as AtRule).clone({ nodes: [node] })
      out.append(node)
    })
  }
  out.walk((n) => {
    n.raws.before = ''
    n.raws.after = ''
    if ('between' in n.raws) n.raws.between = n.type === 'decl' ? ':' : ''
    if (n.type === 'rule' || n.type === 'atrule') (n.raws as { semicolon?: boolean }).semicolon = false
    if (n.type === 'atrule') n.raws.afterName = n.params ? ' ' : ''
  })
  return out.toString()
}

const payload = await getPayload({ config })
let changed = 0
let page = 1
for (;;) {
  const r = await payload.find({ collection: 'pages', depth: 0, limit: 25, page, overrideAccess: true })
  for (const d of r.docs as unknown as Record<string, any>[]) {
    const css: string = d.elementor?.css || ''
    if (!css) continue
    const missing = [...addedClasses(JSON.stringify(d.content || {}))].filter((c) => !hasRule(css, c))
    if (!missing.length) continue
    const label = `${d.path || d.slug} (#${d.id})`
    let extra = ''
    try {
      extra = await rulesFor(d.path || `/${d.slug}/`, missing, d.elementor?.bodyClasses || [])
    } catch (e) {
      console.log(`- ${label}: skipped, ${(e as Error).message}`)
      continue
    }
    if (!extra) {
      console.log(`  ${label}: ${missing.join(', ')}: no WordPress rules use them (nothing to restore)`)
      continue
    }
    if (/url\(\s*['"]?https?:\/\/(?:www\.)?kanerika\.com/i.test(extra)) console.log(`  ! ${label}: restored rules point at a kanerika.com file`)
    console.log(`+ ${label}: ${missing.join(', ')}\n    ${extra.slice(0, 600)}${extra.length > 600 ? ` … (${extra.length} chars)` : ''}`)
    if (!WRITE) continue
    // Not over unpublished changes: the latest version must be the published one.
    const latest = await payload.findVersions({ collection: 'pages', where: { parent: { equals: d.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
    if ((latest.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') {
      console.log(`    skipped: the page has unpublished draft changes`)
      continue
    }
    await payload.update({
      collection: 'pages',
      id: d.id,
      data: { elementor: { ...d.elementor, css: css + extra } } as never,
      overrideAccess: true,
      context: { skipNotify: true },
    })
    changed++
    console.log('    saved')
  }
  if (!r.hasNextPage) break
  page++
}
console.log(WRITE ? `Done. ${changed} page(s) updated.` : 'Dry run: nothing written. Run with --write to save.')
process.exit(0)
