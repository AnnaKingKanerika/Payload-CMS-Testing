/**
 * Elementor "CSS ID"s (the id="…" of a container or widget) are kept only since ac76293 (8 Dec): pages
 * imported before then lost them, so #links to a section (e.g. "Calculate ROI" → #roi_calculator)
 * and page scripts that look an element up by id (e.g. the AI Maturity Assessment's progress bar,
 * #segment1…) do nothing. This puts the missing ids back on the saved blocks (htmlId) and changes
 * nothing else, so edits made in the CMS stay.
 *
 * The ids come from a scan of kanerika.com against the CMS: a JSON list of
 *   { p: "/page/", missing: ["<data-id>#<css id>", …] }
 * An element in a shared Reuse Template is fixed in the template, when every page agrees on its id.
 *
 *   npx tsx scripts/pages/restore-css-ids.ts --scan=<file.json> [--only=/page/] [--write]
 *
 * A page or template with unpublished draft changes is left alone (a save would publish them).
 */
import 'dotenv/config'
import fs from 'node:fs'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string?][])
if (!opt.scan) throw new Error('usage: --scan=<file.json> [--only=/page/] [--write]')
const WRITE = 'write' in opt
type Json = Record<string, unknown>
type ScanRow = { p: string; missing?: string[] }
const rows = (JSON.parse(fs.readFileSync(opt.scan, 'utf8')) as ScanRow[]).filter((r) => r.missing?.length && (!opt.only || r.p === opt.only))

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)

/** Sets htmlId on blocks with these element ids that have none: `found` gets every such element id, `changed` the ones it set. */
function fill(x: unknown, want: Map<string, string>, found: Set<string>, changed = new Set<string>()) {
  if (Array.isArray(x)) return x.forEach((v) => fill(v, want, found, changed))
  if (!x || typeof x !== 'object') return
  const o = x as Json
  const id = typeof o.elementId === 'string' ? want.get(o.elementId) : undefined
  if (id) found.add(o.elementId as string)
  if (id && !o.htmlId) {
    o.htmlId = id
    changed.add(o.elementId as string)
  }
  for (const v of Object.values(o)) fill(v, want, found, changed)
}
/** Ids of the Reuse Templates a layout places. */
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

// Template element id → css id, from every page that shows the template (conflicts are left out).
const tplWant = new Map<number, Map<string, string>>()
const tplConflict = new Set<string>()
let pagesSaved = 0
const notFound: string[] = []
const skipped: string[] = []

for (const r of rows) {
  const want = new Map(r.missing!.map((m) => m.split('#') as [string, string]))
  const page = (await payload.find({ collection: 'pages', where: { path: { equals: r.p } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Json | undefined
  if (!page) { skipped.push(`${r.p} (no page)`); continue }
  const done = new Set<string>()
  const changedHere = new Set<string>()
  fill(page.content, want, done, changedHere)
  const rest = new Map([...want].filter(([d]) => !done.has(d)))
  // What is not in the page itself may be in a template it shows.
  if (rest.size) {
    const tpls = new Set<number>()
    templatesIn(page.content, tpls)
    for (let pending = [...tpls]; pending.length; ) {
      const { docs } = await payload.find({ collection: 'reuse-templates', where: { id: { in: pending } }, depth: 0, limit: pending.length, overrideAccess: true })
      pending = []
      for (const t of docs as unknown as { id: number; block?: { content?: unknown } }[]) {
        const found = new Set<string>()
        fill(structuredClone(t.block?.content), rest, found)
        for (const d of found) {
          const m = tplWant.get(t.id) ?? new Map<string, string>()
          if (m.has(d) && m.get(d) !== rest.get(d)) tplConflict.add(`${t.id}:${d}`)
          m.set(d, rest.get(d)!)
          tplWant.set(t.id, m)
          rest.delete(d)
        }
        const more = new Set<number>()
        templatesIn(t.block?.content, more)
        for (const n of more) if (!tpls.has(n)) (tpls.add(n), pending.push(n))
      }
    }
  }
  if (rest.size) notFound.push(`${r.p}: ${[...rest].map(([d, i]) => `${d}#${i}`).join(' ')}`)
  const set = [...changedHere]
  if (!set.length) continue
  if (await hasDraft('pages', page.id as number)) { skipped.push(`${r.p} (unpublished draft changes)`); continue }
  console.log(`${r.p}: ${set.length} id(s) ${set.map((d) => `${d}#${want.get(d)}`).join(' ')}`)
  if (WRITE) {
    await payload.update({ collection: 'pages', id: page.id as number, data: { content: page.content } as never, overrideAccess: true, context: { skipNotify: true } })
    pagesSaved++
  }
}

let tplSaved = 0
for (const [tid, want] of tplWant) {
  for (const c of tplConflict) if (c.startsWith(`${tid}:`)) want.delete(c.split(':')[1])
  if (!want.size) continue
  const t = (await payload.findByID({ collection: 'reuse-templates', id: tid, depth: 0, overrideAccess: true })) as unknown as { id: number; title?: string; block?: Json }
  const changed = new Set<string>()
  fill(t.block?.content, want, new Set(), changed)
  if (!changed.size) continue
  if (await hasDraft('reuse-templates', tid)) { skipped.push(`template ${tid} (unpublished draft changes)`); continue }
  console.log(`template ${tid} "${t.title}": ${[...want].filter(([d]) => changed.has(d)).map(([d, i]) => `${d}#${i}`).join(' ')}`)
  if (WRITE) {
    await payload.update({ collection: 'reuse-templates', id: tid, data: { block: t.block } as never, overrideAccess: true, context: { skipNotify: true } })
    tplSaved++
  }
}

if (tplConflict.size) console.log('\nTemplate ids that differ between pages (left out):', [...tplConflict].join(' '))
if (notFound.length) console.log(`\nNot in any saved block (inside an HTML widget, or not on the page):\n  ${notFound.join('\n  ')}`)
if (skipped.length) console.log(`\nSkipped:\n  ${skipped.join('\n  ')}`)
console.log(WRITE ? `\nSaved ${pagesSaved} page(s), ${tplSaved} template(s).` : '\nDry run: nothing written. Run with --write to save.')
process.exit(0)
