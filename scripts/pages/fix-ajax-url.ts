/**
 * Page scripts migrated from WordPress post forms to "https://kanerika.com/wp-admin/admin-ajax.php".
 * Before launch that address is WordPress, which refuses posts from the CMS's address; after it,
 * the same address is the CMS. A site-relative address ("/wp-admin/admin-ajax.php") reaches the
 * CMS's own handler (src/app/(frontend)/wp-admin/admin-ajax.php/route.ts) in both cases.
 *
 *   npx tsx scripts/pages/fix-ajax-url.ts --path=/ai-maturity-assessment/ [--write]
 *
 * Changes only the page's layout text; a page with unpublished draft changes is left alone.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string?][])
const PATH = opt.path
const WRITE = 'write' in opt
if (!PATH) throw new Error('usage: --path=/page/ [--write]')

type Json = Record<string, unknown>
const ABSOLUTE = /https?:\/\/(?:www\.)?kanerika\.com\/wp-admin\/admin-ajax\.php/g

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)
const page = (await payload.find({ collection: 'pages', where: { path: { equals: PATH } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Json | undefined
if (!page) throw new Error(`no page ${PATH}`)
const latest = await payload.findVersions({ collection: 'pages', where: { parent: { equals: page.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
if ((latest.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') throw new Error(`${PATH} has unpublished draft changes: not changed`)

let changed = 0
const walk = (x: unknown): unknown => {
  if (typeof x === 'string') {
    const n = (x.match(ABSOLUTE) ?? []).length
    if (!n) return x
    changed += n
    return x.replace(ABSOLUTE, '/wp-admin/admin-ajax.php')
  }
  if (Array.isArray(x)) return x.map(walk)
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)]))
  return x
}
const content = walk(page.content)
console.log(`${PATH}: ${changed} address(es) made site-relative.`)

if (WRITE && changed) {
  await payload.update({ collection: 'pages', id: page.id as number, data: { content } as never, overrideAccess: true, context: { skipNotify: true } })
  console.log('Saved.')
} else console.log(WRITE ? 'Nothing to save.' : 'Dry run: nothing written. Run with --write to save.')
process.exit(0)
