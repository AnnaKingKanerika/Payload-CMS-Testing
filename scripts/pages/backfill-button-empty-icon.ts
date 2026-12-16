/**
 * Button widgets imported before the converter kept empty icon spans lost them, and with them the arrow
 * the page's CSS draws on that span (/partners/ "Learn About Our … Partnership →"). This reads each page on
 * test-web (the look the audit follows; kanerika.com when test-web lacks the page) and sets
 * markup.emptyIcon on the matching button blocks of the page and of the Reuse Templates it shows.
 * Nothing else changes; a button that already has an SVG icon is left alone.
 *
 *   npx tsx scripts/pages/backfill-button-empty-icon.ts --pages=<file with one path per line> [--write]
 *   npx tsx scripts/pages/backfill-button-empty-icon.ts --path=/partners/ [--write]
 *
 * A page or template with unpublished draft changes is left alone (a save would publish them).
 */
import 'dotenv/config'
import fs from 'node:fs'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string?][])
if (!opt.pages && !opt.path) throw new Error('usage: (--pages=<file> | --path=/page/) [--write]')
const WRITE = 'write' in opt
const paths = opt.path ? [opt.path] : fs.readFileSync(opt.pages!, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
type Json = Record<string, unknown>
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)

/** data-ids of the page's button widgets whose icon span is empty. */
async function emptyIconButtons(path: string) {
  for (const base of ['https://test-web.kanerika.com', 'https://kanerika.com']) {
    const res = await fetch(base + path, { headers: UA, redirect: 'follow' }).catch(() => null)
    if (!res || res.status !== 200 || new URL(res.url).pathname.replace(/\/?$/, '/') !== path) continue
    const html = await res.text()
    const out = new Set<string>()
    for (const m of html.matchAll(/data-id="([0-9a-f]+)"[^>]*data-widget_type="button\.default"[\s\S]*?<\/a>/g)) {
      if (/<span class="elementor-button-icon">\s*<\/span>/.test(m[0])) out.add(m[1])
    }
    return out
  }
  return new Set<string>()
}
function fill(x: unknown, want: Set<string>, changed: Set<string>) {
  if (Array.isArray(x)) return x.forEach((v) => fill(v, want, changed))
  if (!x || typeof x !== 'object') return
  const o = x as Json
  if (o.widgetType === 'button' && typeof o.elementId === 'string' && want.has(o.elementId) && !o.icon) {
    const mk = (o.markup && typeof o.markup === 'object' ? o.markup : {}) as Json
    if (mk.emptyIcon !== true) {
      o.markup = { ...mk, emptyIcon: true }
      changed.add(o.elementId)
    }
  }
  for (const v of Object.values(o)) fill(v, want, changed)
}
function templatesIn(x: unknown, out: Set<number>) {
  if (Array.isArray(x)) return x.forEach((v) => templatesIn(v, out))
  if (!x || typeof x !== 'object') return
  const o = x as Json
  if (o.widgetType === 'template' && (typeof o.template === 'number' || typeof o.template === 'string')) out.add(Number(o.template))
  for (const v of Object.values(o)) templatesIn(v, out)
}
const hasDraft = async (collection: 'pages' | 'reuse-templates', id: number) => {
  const v = await payload.findVersions({ collection, where: { parent: { equals: id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
  return (v.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft'
}

const tplWant = new Map<number, Set<string>>()
let saved = 0
for (const p of paths) {
  const want = await emptyIconButtons(p)
  await sleep(1000)
  if (!want.size) continue
  const page = (await payload.find({ collection: 'pages', where: { path: { equals: p } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Json | undefined
  if (!page) continue
  const changed = new Set<string>()
  fill(page.content, want, changed)
  // Buttons not found on the page itself may sit in a Reuse Template it shows.
  const tpls = new Set<number>()
  templatesIn(page.content, tpls)
  for (const t of tpls) {
    const s = tplWant.get(t) ?? new Set<string>()
    for (const d of want) if (!changed.has(d)) s.add(d)
    tplWant.set(t, s)
  }
  if (!changed.size) continue
  if (await hasDraft('pages', page.id as number)) {
    console.log(`${p}: skipped (unpublished draft changes)`)
    continue
  }
  console.log(`${p} (#${page.id}): ${changed.size} button(s) ${[...changed].join(' ')}`)
  if (WRITE) {
    await payload.update({ collection: 'pages', id: page.id as number, data: { content: page.content } as never, overrideAccess: true, context: { skipNotify: true } })
    saved++
  }
}
for (const [tid, want] of tplWant) {
  if (!want.size) continue
  const t = (await payload.findByID({ collection: 'reuse-templates', id: tid, depth: 0, overrideAccess: true }).catch(() => null)) as unknown as { title?: string; block?: Json } | null
  if (!t?.block) continue
  const changed = new Set<string>()
  fill(t.block.content, want, changed)
  if (!changed.size) continue
  if (await hasDraft('reuse-templates', tid)) {
    console.log(`template ${tid}: skipped (unpublished draft changes)`)
    continue
  }
  console.log(`template ${tid} "${t.title}": ${changed.size} button(s) ${[...changed].join(' ')}`)
  if (WRITE) {
    await payload.update({ collection: 'reuse-templates', id: tid, data: { block: t.block } as never, overrideAccess: true, context: { skipNotify: true } })
    saved++
  }
}
console.log(WRITE ? `\nSaved ${saved}.` : '\nDry run: nothing written. Run with --write to save.')
process.exit(0)
