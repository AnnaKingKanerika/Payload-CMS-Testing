/**
 * An icon-list item whose text already holds its own link (<a> in the label, e.g. an internal-link
 * plugin's link on kanerika.com) must not also get an item link: the renderer wraps the item in
 * <a href>, a link inside a link is not valid HTML, and the browser closes the outer one early,
 * leaving an empty text span and the inner link loose in the <li>. In /fabcon-2025/'s scrolling
 * "Our Expertise" strip that loose link made every item 86px tall instead of 29px (long dividers,
 * taller strip). Elementor showed the label's own link only, so the item link is dropped.
 *
 *   npx tsx scripts/pages/fix-iconlist-nested-links.ts --path=/fabcon-2025/ [--write]
 *
 * A page with unpublished draft changes is left alone.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string?][])
const PATH = opt.path
const WRITE = 'write' in opt
if (!PATH) throw new Error('usage: --path=/page/ [--write]')

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)
const page = (await payload.find({ collection: 'pages', where: { path: { equals: PATH } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Record<string, unknown> | undefined
if (!page) throw new Error(`no page ${PATH}`)
const latest = await payload.findVersions({ collection: 'pages', where: { parent: { equals: page.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
if ((latest.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') throw new Error(`${PATH} has unpublished draft changes: not changed`)

let n = 0
const walk = (x: unknown): unknown => {
  if (Array.isArray(x)) return x.map(walk)
  if (!x || typeof x !== 'object') return x
  const o = Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])) as Record<string, unknown>
  if (o.blockType === 'elWidget' && o.widgetType === 'icon-list' && Array.isArray(o.items)) {
    o.items = (o.items as Record<string, unknown>[]).map((it) => {
      if (!it.url || typeof it.label !== 'string' || !/<a[\s>]/i.test(it.label)) return it
      n++
      console.log(`  ${o.elementId}: "${it.label.replace(/<[^>]+>/g, '')}" drops its item link ${it.url}`)
      const { url: _url, ...rest } = it
      return rest
    })
  }
  return o
}
const content = walk(page.content)
console.log(`${PATH}: ${n} item(s)`)
if (WRITE && n) {
  await payload.update({ collection: 'pages', id: page.id as number, data: { content } as never, overrideAccess: true, context: { skipNotify: true } })
  console.log('Saved.')
} else console.log(WRITE ? 'Nothing to save.' : 'Dry run: nothing written. Run with --write to save.')
process.exit(0)
