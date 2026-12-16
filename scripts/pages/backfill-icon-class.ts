/**
 * Icon widgets imported before 997e26f lost kanerika.com's class on the icon (e.g.
 * "elementor-icon elementor-animation-bounce-in": its hover animation). This reads each page on
 * test-web (the look the audit follows; kanerika.com when test-web lacks the page) and sets
 * markup.aClass on the matching icon blocks, and markup.iconClass on the matching icon-box blocks (the
 * box's icon, e.g. "elementor-icon elementor-animation-grow"), of the page and of the Reuse Templates it shows.
 * Nothing else changes.
 *
 *   npx tsx scripts/pages/backfill-icon-class.ts --pages=<file with one path per line> [--write]
 *
 * A page or template with unpublished draft changes is left alone (a save would publish them).
 */
import 'dotenv/config'
import fs from 'node:fs'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string?][])
if (!opt.pages) throw new Error('usage: --pages=<file> [--write]')
const WRITE = 'write' in opt
const paths = fs.readFileSync(opt.pages, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
type Json = Record<string, unknown>
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)

/** data-id → icon class, for icon and icon-box widgets whose icon has an animation class. */
async function iconClasses(path: string) {
  for (const base of ['https://test-web.kanerika.com', 'https://kanerika.com']) {
    const res = await fetch(base + path, { headers: UA, redirect: 'follow' }).catch(() => null)
    if (!res || res.status !== 200 || new URL(res.url).pathname.replace(/\/?$/, '/') !== path) continue
    const html = await res.text()
    const out = new Map<string, string>()
    // The first "elementor-icon …" class inside the widget, before the next element starts (an icon box
    // without an icon must not pick up the next widget's icon).
    for (const m of html.matchAll(/data-id="([0-9a-f]+)"[^>]*data-widget_type="icon(?:-box)?\.default"(?:(?!data-id=)[\s\S])*?class="(elementor-icon(?:\s[^"]*)?)"/g)) {
      if (/elementor-animation-/.test(m[2])) out.set(m[1], m[2].trim().replace(/\s+/g, ' '))
    }
    return out
  }
  return new Map<string, string>()
}
function fill(x: unknown, want: Map<string, string>, changed: Set<string>) {
  if (Array.isArray(x)) return x.forEach((v) => fill(v, want, changed))
  if (!x || typeof x !== 'object') return
  const o = x as Json
  if ((o.widgetType === 'icon' || o.widgetType === 'icon-box') && typeof o.elementId === 'string' && want.has(o.elementId)) {
    const mk = (o.markup && typeof o.markup === 'object' ? o.markup : {}) as Json
    const key = o.widgetType === 'icon' ? 'aClass' : 'iconClass'
    if (mk[key] !== want.get(o.elementId)) {
      o.markup = { ...mk, [key]: want.get(o.elementId) }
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

const tplWant = new Map<number, Map<string, string>>()
let saved = 0
for (const p of paths) {
  const want = await iconClasses(p)
  if (!want.size) continue
  const page = (await payload.find({ collection: 'pages', where: { path: { equals: p } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Json | undefined
  if (!page) continue
  const changed = new Set<string>()
  fill(page.content, want, changed)
  const tpls = new Set<number>()
  templatesIn(page.content, tpls)
  for (const t of tpls) {
    const m = tplWant.get(t) ?? new Map<string, string>()
    for (const [k, v] of want) if (!changed.has(k)) m.set(k, v)
    tplWant.set(t, m)
  }
  if (!changed.size) continue
  if (await hasDraft('pages', page.id as number)) {
    console.log(`${p}: skipped (unpublished draft changes)`)
    continue
  }
  console.log(`${p}: ${changed.size} icon(s) ${[...changed].map((d) => `${d}=${want.get(d)}`).join(' ')}`)
  if (WRITE) {
    await payload.update({ collection: 'pages', id: page.id as number, data: { content: page.content } as never, overrideAccess: true, context: { skipNotify: true } })
    saved++
  }
}
for (const [tid, want] of tplWant) {
  const t = (await payload.findByID({ collection: 'reuse-templates', id: tid, depth: 0, overrideAccess: true }).catch(() => null)) as unknown as { title?: string; block?: Json } | null
  if (!t?.block) continue
  const changed = new Set<string>()
  fill(t.block.content, want, changed)
  if (!changed.size) continue
  if (await hasDraft('reuse-templates', tid)) {
    console.log(`template ${tid}: skipped (unpublished draft changes)`)
    continue
  }
  console.log(`template ${tid} "${t.title}": ${changed.size} icon(s)`)
  if (WRITE) {
    await payload.update({ collection: 'reuse-templates', id: tid, data: { block: t.block } as never, overrideAccess: true, context: { skipNotify: true } })
    saved++
  }
}
console.log(WRITE ? `\nSaved ${saved}.` : '\nDry run: nothing written. Run with --write to save.')
process.exit(0)
