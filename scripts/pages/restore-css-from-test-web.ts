/**
 * Adds back a page's CSS that kanerika.com lost in a later WordPress update but test-web.kanerika.com
 * still has (e.g. About Us: the "Values" image slider, the leaders' photo tabs and the history
 * timeline's scroll box were plain unstyled blocks after the page's custom CSS went missing).
 *
 * For each Elementor stylesheet of the page on test-web (the page's own post-<id>.css and those of the
 * templates in it), the same file is read on kanerika.com; rules only test-web has are kept when
 *   - kanerika.com has no changed version of the same rule (that newer version wins), and
 *   - they style something the CMS page shows (its rendered HTML).
 * Their images are put in the CMS media library (reused by file name, else downloaded) and the rules
 * are stored after the page's CSS between markers, so running it again replaces them instead of
 * adding them twice. Nothing else on the page changes. Pages with unpublished draft changes are skipped.
 *
 *   npx tsx scripts/pages/restore-css-from-test-web.ts --path=/about-us/ --cms=http://localhost:3000            # dry run
 *   npx tsx scripts/pages/restore-css-from-test-web.ts --path=/about-us/ --cms=http://localhost:3000 --write
 * --cms is the CMS website whose page is checked for what it shows (the live one for a live run).
 *
 * --template=<Elementor id>: the rules of that shared template's stylesheet only, stored in the Reuse
 * Template instead of the page, so every page showing it gets them (e.g. --template=170191, the Review
 * Section: four review cards kanerika.com dropped had no styles on any page using it).
 */
import 'dotenv/config'

import { writeFileSync } from 'node:fs'

import config from '@payload-config'
import { getPayload } from 'payload'
import postcss, { type AtRule, type ChildNode, type Rule } from 'postcss'

import { mediaResolver } from './elementor/assets'
import { parseLikeABrowser, scopeSelector, selectorUsed, tokens } from './elementor/css'

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string][])
const WRITE = 'write' in args
const PATH = args.path
const CMS = (args.cms || 'http://localhost:3000').replace(/\/$/, '')
const TEMPLATE = args.template ? Number(args.template) : undefined
const COLLECTION = TEMPLATE ? 'reuse-templates' : 'pages'
if (!PATH?.startsWith('/')) throw new Error('give --path=/the-page/')

const TEST_WEB = 'https://test-web.kanerika.com'
const LIVE = 'https://kanerika.com'
const START = '/*kc-restored:test-web*/'
const END = '/*/kc-restored*/'
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }

async function get(url: string): Promise<string | null> {
  await new Promise((r) => setTimeout(r, 1500))
  const res = await fetch(url, { headers: UA })
  return res.ok ? res.text() : null
}

/** Each top-level rule with its @media / @supports around it: key (where + selector) and full text. */
function rulesOf(css: string, source: string) {
  const out: { key: string; text: string; node: ChildNode }[] = []
  const root = parseLikeABrowser(css, source)
  if (!root) return out
  root.walkRules((rule: Rule) => {
    const parent = rule.parent as AtRule | undefined
    if (parent?.type === 'atrule' && /keyframes$/i.test(parent.name)) return
    let node: ChildNode = rule.clone()
    const where: string[] = []
    for (let p = rule.parent; p && p.type === 'atrule'; p = p.parent) {
      node = (p as AtRule).clone({ nodes: [node] })
      where.unshift(`@${(p as AtRule).name} ${(p as AtRule).params}`)
    }
    const key = `${where.join(' ')}|${rule.selector.replace(/\s+/g, ' ').trim()}`
    out.push({ key, text: `${key}{${rule.nodes.map((n) => n.toString().replace(/\s+/g, ' ').trim()).join(';')}}`, node })
  })
  root.walkAtRules(/keyframes$/i, (at) => {
    out.push({ key: `@${at.name} ${at.params}`, text: at.toString().replace(/\s+/g, ' '), node: at.clone() })
  })
  return out
}

const payload = await getPayload({ config })
const media = mediaResolver(payload, !WRITE)

const page = (await payload.find({ collection: 'pages', where: { path: { equals: PATH } }, depth: 0, limit: 1, draft: true, overrideAccess: true })).docs[0] as unknown as
  | { id: number; elementor?: { css?: string; bodyClasses?: string } }
  | undefined
if (!page) throw new Error(`no CMS page at ${PATH}`)
// What the rules are stored in: the page, or the shared template (--template).
const target = TEMPLATE
  ? ((await payload.find({ collection: 'reuse-templates', where: { 'block.elementor.wpId': { equals: TEMPLATE } }, depth: 0, limit: 1, draft: true, overrideAccess: true }))
      .docs[0] as unknown as { id: number; block?: { elementor?: { css?: string } } } | undefined)
  : page
if (!target) throw new Error(`no Reuse Template with Elementor id ${TEMPLATE}`)
// A template keeps its Elementor layout in its "Reusable block" group.
const targetEl = (TEMPLATE ? (target as { block?: { elementor?: { css?: string } } }).block?.elementor : (target as typeof page).elementor) ?? {}
const saveData = (css: string) =>
  TEMPLATE
    ? { block: { ...(target as { block?: object }).block, elementor: { ...targetEl, css } } }
    : { elementor: { ...targetEl, css } }

const twHtml = await get(TEST_WEB + PATH)
const cmsHtml = await get(CMS + PATH)
if (!twHtml) throw new Error(`test-web has no page at ${PATH}`)
if (!cmsHtml) throw new Error(`the CMS website ${CMS} has no page at ${PATH}`)

const sheets = [...new Set([...twHtml.matchAll(/\/wp-content\/uploads\/elementor\/css\/(post-\d+\.css)/g)].map((m) => m[1]))].filter((s) => s !== 'post-6.css')
  .filter((s) => !TEMPLATE || s === `post-${TEMPLATE}.css`)
const shows = tokens(cmsHtml.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (_m, js: string) => js))
for (const c of (page.elementor?.bodyClasses || '').split(/\s+/).filter(Boolean)) shows.classes.add(c)
const wrapper = new Set((page.elementor?.bodyClasses || '').split(/\s+/).filter(Boolean))
// The stored CSS without an earlier run's rules (those are made again).
const stored = targetEl.css || ''
const from = stored.indexOf(START)
const to = from >= 0 ? stored.indexOf(END, from) : -1
const css = from >= 0 && to > from ? stored.slice(0, from) + stored.slice(to + END.length) : stored
const strip = (x: string) => {
  const a = x.indexOf(START)
  const b = a >= 0 ? x.indexOf(END, a) : -1
  return a >= 0 && b > a ? x.slice(0, a) + x.slice(b + END.length) : x
}
// For a template, what the page already styles counts too: pages carry their own copy of a template's
// CSS from the import, so only what none of it has is added to the template.
const storedCss = TEMPLATE ? `${css}\n${strip(page.elementor?.css || '')}` : css

const out = postcss.root()
const keyframesUsed = new Set<string>()
const keyframes: ChildNode[] = []
for (const sheet of sheets) {
  const tw = await get(`${TEST_WEB}/wp-content/uploads/elementor/css/${sheet}`)
  if (!tw) continue
  // A timeout or server error must not read as an empty sheet: every test-web rule would then look
  // missing and the whole sheet would be written again. Only a 404 (no such sheet) counts as empty.
  const liveUrl = `${LIVE}/wp-content/uploads/elementor/css/${sheet}`
  await new Promise((r) => setTimeout(r, 1500))
  const liveRes = await fetch(liveUrl, { headers: UA }).catch((e: Error) => e)
  if (liveRes instanceof Error || (!liveRes.ok && liveRes.status !== 404))
    throw new Error(`kanerika.com did not answer for ${sheet} (${liveRes instanceof Error ? liveRes.message : liveRes.status}): run again; nothing was written`)
  const live = liveRes.ok ? await liveRes.text() : ''
  const liveRules = rulesOf(live, sheet)
  const liveTexts = new Set(liveRules.map((r) => r.text))
  const liveKeys = new Set(liveRules.map((r) => r.key))
  let kept = 0
  const twRules = rulesOf(tw, sheet)
  // Restored rules come after all of the page's CSS, so a rule for wider screens (max-width:880px)
  // would beat the page's own rule for narrower ones (max-width:767px) that comes before it. Elementor
  // orders them widest first, so after each restored rule test-web's narrower rules for the same
  // selector are repeated: they still win on smaller screens, as on test-web.
  const maxW = (key: string) => {
    const m = key.split('|')[0].match(/max-width:\s*(\d+)px/)
    return m ? Number(m[1]) : Infinity
  }
  const selOf = (key: string) => key.split('|').slice(1).join('|')
  const after: { key: string; node: ChildNode }[] = []
  for (const r of twRules) {
    // Also rules of elements the CMS page shows but its CSS styles nowhere (the import kept only what
    // kanerika.com still showed, e.g. the 4 review cards a shared template has but kanerika.com dropped).
    const unstyled = [...r.key.matchAll(/\.elementor-element-([0-9a-f]{7})\b/g)].some((m) => shows.classes.has(`elementor-element-${m[1]}`) && !storedCss.includes(`elementor-element-${m[1]}`))
    if (!unstyled && (liveTexts.has(r.text) || liveKeys.has(r.key))) continue
    if (r.node.type === 'atrule' && /keyframes$/i.test((r.node as AtRule).name)) {
      keyframes.push(r.node)
      continue
    }
    let rule: Rule | undefined
    if (r.node.type === 'rule') rule = r.node
    else if (r.node.type === 'atrule')
      r.node.walkRules((x: Rule) => {
        rule = x
      })
    if (!rule) continue
    const sels = rule.selectors.filter((s) => selectorUsed(s, shows)).map((s) => scopeSelector(s, wrapper))
    if (!sels.length) continue
    rule.selectors = [...new Set(sels)]
    rule.walkDecls(/^animation(-name)?$/, (d) => d.value.split(/[\s,]+/).forEach((v) => keyframesUsed.add(v)))
    out.append(r.node)
    kept++
    const w = maxW(r.key)
    for (const n of twRules) {
      if (n === r || selOf(n.key) !== selOf(r.key) || !(maxW(n.key) < w) || n.node.type !== 'atrule' || !/^@media\s*\(max-width:\s*\d+px\)$/.test(n.key.split('|')[0])) continue
      if (after.some((a) => a.key === n.key)) continue
      // kanerika.com's newer version of that rule, if it changed it (the CMS has that one).
      const copy = (liveRules.find((l) => l.key === n.key) ?? n).node.clone() as AtRule
      copy.walkRules((x: Rule) => {
        x.selectors = [...new Set(x.selectors.filter((s) => selectorUsed(s, shows)).map((s) => scopeSelector(s, wrapper)))]
      })
      after.push({ key: n.key, node: copy })
    }
  }
  // Narrowest last, as in Elementor's stylesheets.
  for (const a of after.sort((x, y) => maxW(y.key) - maxW(x.key))) out.append(a.node)
  console.log(`  ${sheet}: ${kept} rule(s) only test-web has${after.length ? `, ${after.length} narrower-screen rule(s) repeated after them` : ''}`)
}
for (const k of keyframes) if (keyframesUsed.has((k as AtRule).params.trim())) out.append(k)

// Images: test-web / kanerika.com files into the CMS media library.
const urls = new Set<string>()
out.walkDecls((d) => {
  for (const m of d.value.matchAll(/url\(\s*['"]?(https?:\/\/(?:test-web\.|www\.)?kanerika\.com\/[^'")\s]+)['"]?\s*\)/g)) urls.add(m[1])
})
const local = new Map<string, string | null>()
for (const u of urls) local.set(u, (await media(u))?.url ?? null)
out.walkDecls((d) => {
  d.value = d.value.replace(/url\(\s*['"]?(https?:\/\/(?:test-web\.|www\.)?kanerika\.com\/[^'")\s]+)['"]?\s*\)/g, (m, u: string) => {
    const l = local.get(u)
    return l ? `url(${l})` : m
  })
})
for (const [u, l] of local) console.log(`  image ${u.split('/').pop()}: ${l ?? (WRITE ? 'NOT FOUND' : 'would be added to Media')}`)

out.walk((n) => {
  n.raws.before = ''
  n.raws.after = ''
  if ('between' in n.raws) n.raws.between = n.type === 'decl' ? ':' : ''
  if (n.type === 'rule' || n.type === 'atrule') (n.raws as { semicolon?: boolean }).semicolon = false
  if (n.type === 'atrule') n.raws.afterName = n.params ? ' ' : ''
})
out.walkComments((c) => {
  c.remove()
})
const extra = out.toString()
console.log(`\n${TEMPLATE ? `template ${TEMPLATE} (#${target.id}, seen on ${PATH})` : `${PATH} (#${page.id})`}: ${out.nodes.length} rule(s), ${(extra.length / 1024).toFixed(1)} KB\n${extra.slice(0, 1500)}${extra.length > 1500 ? ' …' : ''}`)

// --out=<file>: the rules also go to a file, e.g. to try them on the website in a browser first.
if (args.out) writeFileSync(args.out, extra)
if (!WRITE) {
  console.log('\nDry run: nothing written. Run with --write to save.')
  process.exit(0)
}
const latest = await payload.findVersions({ collection: COLLECTION, where: { parent: { equals: target.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
if ((latest.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') {
  console.log(`skipped: the ${TEMPLATE ? 'template' : 'page'} has unpublished draft changes`)
  process.exit(0)
}
await payload.update({
  collection: COLLECTION,
  id: target.id,
  data: saveData(extra ? `${css}${START}${extra}${END}` : css) as never,
  overrideAccess: true,
  context: { skipNotify: true },
})
console.log('saved')
process.exit(0)
