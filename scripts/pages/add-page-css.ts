/**
 * Stores a few CSS rules in one page's own CSS (elementor.css), between named markers, so running it
 * again replaces them instead of adding them twice. For layout fixes that belong to one page only.
 *
 *   npx tsx scripts/pages/add-page-css.ts --path=/fabcon-2025/ --name=hero-768 --css="…" [--write]
 *   npx tsx scripts/pages/add-page-css.ts --path=/fabcon-2025/ --name=hero-768 --remove [--write]
 *
 * A page with unpublished draft changes is left alone.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const i = a.indexOf('=')
    return i < 0 ? [a.replace(/^--/, ''), ''] : [a.slice(2, i), a.slice(i + 1)]
  }),
)
const { path: PATH, name: NAME, css: CSS } = opt
const WRITE = 'write' in opt
const REMOVE = 'remove' in opt
if (!PATH || !NAME || (!CSS && !REMOVE)) throw new Error('usage: --path=/page/ --name=<marker> (--css="rules" | --remove) [--write]')

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)
const page = (await payload.find({ collection: 'pages', where: { path: { equals: PATH } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as
  | { id: number; elementor?: Record<string, unknown> | null }
  | undefined
if (!page) throw new Error(`no page ${PATH}`)
const latest = await payload.findVersions({ collection: 'pages', where: { parent: { equals: page.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
if ((latest.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') throw new Error(`${PATH} has unpublished draft changes: not changed`)

const start = `/* page-fix:${NAME} */`
const end = `/* /page-fix:${NAME} */`
const old = String(page.elementor?.css ?? '')
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const without = old.replace(new RegExp(`\\n?${esc(start)}[\\s\\S]*?${esc(end)}`), '')
const next = REMOVE ? without : `${without}\n${start}${CSS}${end}`
console.log(`${PATH}: css ${old.length} → ${next.length} chars${old === next ? ' (no change)' : ''}`)
if (!REMOVE) console.log(CSS)
if (WRITE && old !== next) {
  await payload.update({ collection: 'pages', id: page.id, data: { elementor: { ...(page.elementor ?? {}), css: next } } as never, overrideAccess: true, context: { skipNotify: true } })
  console.log('Saved.')
} else console.log(WRITE ? 'Nothing to save.' : 'Dry run: nothing written. Run with --write to save.')
process.exit(0)
