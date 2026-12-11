/**
 * Puts the form title back on the service-page form. The Reusable Template "Service Page Form
 * Website" (Elementor #91958, used by ~120 service pages) was imported without its heading
 * ("Get Started with <page> Solutions", widget 98c0960, above the form). The two other service form
 * templates (Elementor #184658, #193917) have it: their heading is copied in, just before the form.
 * Each page shows its own topic in the title (src/elementor/render.ts, withPageTitle).
 * Nothing else in the template changes. Does nothing when the heading is already there.
 *
 *   npx tsx scripts/pages/fix-service-form-title.ts [--dry]
 */
import 'dotenv/config'

import crypto from 'node:crypto'

import config from '@payload-config'
import { getPayload } from 'payload'

const DRY = process.argv.includes('--dry')
const TARGET_WP = 91958
const SOURCE_WP = 193917
const HEADING_ID = '98c0960'
const FORM_ID = 'b683c95'
const TITLE = 'Get Started with AI Consulting Solutions'

type Node = { type?: string; fields?: Record<string, unknown>; children?: Node[]; [k: string]: unknown }

/** Every Lexical children array in the content (nested containers, tabs…), with a callback per array. */
function eachChildren(n: unknown, f: (arr: Node[]) => boolean | void): boolean {
  if (!n || typeof n !== 'object') return false
  const node = n as Node
  if (Array.isArray(node.children) && f(node.children)) return true
  for (const v of Object.values(node)) if (v && typeof v === 'object' && eachChildren(v, f)) return true
  return false
}
const isWidget = (n: Node, id: string) => n?.type === 'block' && n.fields?.elementId === id

const payload = await getPayload({ config })
const find = async (wpId: number) =>
  (await payload.find({ collection: 'reuse-templates', where: { 'block.elementor.wpId': { equals: wpId } }, depth: 0, limit: 1, draft: true })).docs[0] as
    | { id: number; title: string; block?: { content?: unknown } }
    | undefined

const target = await find(TARGET_WP)
const source = await find(SOURCE_WP)
if (!target || !source) throw new Error('service form templates not found')

let heading: Node | null = null
eachChildren(source.block?.content, (arr) => {
  const h = arr.find((n) => isWidget(n, HEADING_ID))
  if (h) heading = h
  return Boolean(h)
})
if (!heading) throw new Error(`no heading in "${source.title}"`)

const content = structuredClone(target.block?.content)
let already = false
let added = false
eachChildren(content, (arr) => {
  if (arr.some((n) => isWidget(n, HEADING_ID))) return (already = true)
  const i = arr.findIndex((n) => isWidget(n, FORM_ID))
  if (i < 0) return false
  const h = structuredClone(heading!) as Node
  h.fields = { ...h.fields, id: crypto.randomBytes(12).toString('hex'), title: TITLE }
  arr.splice(i, 0, h)
  return (added = true)
})

if (already) console.log(`#${target.id} "${target.title}": the form title is already there, nothing to do`)
else if (!added) throw new Error(`no form (${FORM_ID}) in "${target.title}"`)
else if (DRY) console.log(`#${target.id} "${target.title}": would add the heading "${TITLE}" above the form (copied from #${source.id} "${source.title}")`)
else {
  await payload.update({ collection: 'reuse-templates', id: target.id, data: { block: { ...(target.block as object), content } } as never, overrideAccess: true })
  console.log(`#${target.id} "${target.title}": added the heading "${TITLE}" above the form`)
}
process.exit(0)
