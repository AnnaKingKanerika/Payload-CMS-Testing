/**
 * Pages imported before the counter / image fixes in convert.ts: counters lost Elementor's thousands
 * separator and the space before their word ("2280Hours" for "2,280 Hours"), and image widgets lost
 * the size WordPress printed on the <img> (an image no CSS sizes is drawn at it). This reads each
 * page on kanerika.com and puts both back on the matching blocks of the page. Nothing else changes.
 *
 *   npx tsx scripts/pages/backfill-counters-images.ts --pages=<file with one path per line> [--write]
 *
 * A page with unpublished draft changes is left alone (a save would publish them).
 */
import 'dotenv/config'
import fs from 'node:fs'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string?][])
if (!opt.pages) throw new Error('usage: --pages=<file> [--write]')
const WRITE = 'write' in opt
const paths = fs.readFileSync(opt.pages, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
type Json = Record<string, unknown>
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }
const delimited = (n: string, d: string) => (d && /^\d{4,}$/.test(n) ? n.replace(/\B(?=(\d{3})+(?!\d))/g, d) : n)

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)

type Want = { counter?: { prefix: string; number: string; suffix: string }; size?: { imgWidth: number; imgHeight: number } }
async function fromProd(path: string) {
  const out = new Map<string, Want>()
  const res = await fetch('https://kanerika.com' + path, { headers: UA }).catch(() => null)
  if (!res || res.status !== 200) return out
  const doc = new JSDOM(await res.text()).window.document
  for (const w of doc.querySelectorAll('[data-widget_type="counter.default"]')) {
    const num = w.querySelector('.elementor-counter-number')
    out.set(w.getAttribute('data-id')!, {
      counter: {
        prefix: (w.querySelector('.elementor-counter-number-prefix')?.textContent ?? '').replace(/\s+/g, ' ').trimStart(),
        number: delimited(num?.getAttribute('data-to-value') ?? num?.textContent?.trim() ?? '', num?.getAttribute('data-delimiter') ?? ''),
        suffix: (w.querySelector('.elementor-counter-number-suffix')?.textContent ?? '').replace(/\s+/g, ' ').trimEnd(),
      },
    })
  }
  for (const w of doc.querySelectorAll('[data-widget_type="image.default"]')) {
    const img = w.querySelector('img')
    const iw = Number(img?.getAttribute('width'))
    const ih = Number(img?.getAttribute('height'))
    if (iw && ih) out.set(w.getAttribute('data-id')!, { size: { imgWidth: iw, imgHeight: ih } })
  }
  return out
}

function fill(x: unknown, want: Map<string, Want>, changed: string[]) {
  if (Array.isArray(x)) return x.forEach((v) => fill(v, want, changed))
  if (!x || typeof x !== 'object') return
  const o = x as Json
  const w = typeof o.elementId === 'string' ? want.get(o.elementId) : undefined
  if (w?.counter && o.widgetType === 'counter') {
    const c = w.counter
    if (o.prefix !== c.prefix || o.number !== c.number || o.suffix !== c.suffix) {
      changed.push(`${o.elementId} counter "${o.prefix ?? ''}${o.number ?? ''}${o.suffix ?? ''}" → "${c.prefix}${c.number}${c.suffix}"`)
      Object.assign(o, c)
    }
  }
  if (w?.size && o.widgetType === 'image') {
    const mk = (o.markup && typeof o.markup === 'object' ? o.markup : {}) as Json
    if (mk.imgWidth !== w.size.imgWidth || mk.imgHeight !== w.size.imgHeight) {
      changed.push(`${o.elementId} image ${w.size.imgWidth}×${w.size.imgHeight}`)
      o.markup = { ...mk, ...w.size }
    }
  }
  for (const v of Object.values(o)) fill(v, want, changed)
}

let saved = 0
for (const p of paths) {
  const want = await fromProd(p)
  if (!want.size) continue
  const page = (await payload.find({ collection: 'pages', where: { path: { equals: p } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Json | undefined
  if (!page) continue
  const changed: string[] = []
  fill(page.content, want, changed)
  if (!changed.length) continue
  const v = await payload.findVersions({ collection: 'pages', where: { parent: { equals: page.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
  if ((v.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') {
    console.log(`${p}: skipped (unpublished draft changes)`)
    continue
  }
  console.log(`${p}: ${changed.join('; ')}`)
  if (WRITE) {
    await payload.update({ collection: 'pages', id: page.id as number, data: { content: page.content } as never, overrideAccess: true, context: { skipNotify: true } })
    saved++
  }
}
console.log(WRITE ? `\nSaved ${saved}.` : '\nDry run: nothing written. Run with --write to save.')
process.exit(0)
