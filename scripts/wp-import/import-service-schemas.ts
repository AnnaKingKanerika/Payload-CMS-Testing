/**
 * Service pages' own schemas from kanerika.com into each page's SEO box → Schema code.
 *
 * kanerika.com prints a hand-written Service schema on its service pages (and a ProfessionalService
 * on the Austin location page) from the theme's functions.php: each page's name, description,
 * service type and audience differ, so each page gets its own copy, as WordPress has it.
 * Read from the public pages (read-only). Not copied, because the new site already makes them:
 * Yoast's graph (WebPage, BreadcrumbList, WebSite), Organization (SEO Settings → Schema),
 * FAQPage (from the page's FAQ section) and ItemList (in the page content).
 *
 * Schemas already written inside the page content (Elementor HTML blocks, e.g. the location pages)
 * are not copied: the page shows those itself.
 *
 * Only empty Schema code boxes are filled. A published page with newer unpublished edits is skipped.
 *   npx tsx scripts/wp-import/import-service-schemas.ts            dry run
 *   npx tsx scripts/wp-import/import-service-schemas.ts --write    write
 *   --dedupe   instead: remove from the Schema code boxes the types the page content already has
 *              (clean-up of the first run, 9 Dec 2026, which copied them on 61 location pages)
 * Report: wp-exports/import-log/service-schemas-<dry|write>.json
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

const WRITE = process.argv.includes('--write')
const DEDUPE = process.argv.includes('--dedupe')
const WP = 'https://kanerika.com'
const COPY = new Set(['Service', 'ProfessionalService'])

type Doc = { id: number; title: string; path?: string | null; slug?: string | null; _status?: string; updatedAt: string; meta?: Record<string, unknown> | null }

const typesOf = (j: unknown): string[] => {
  if (!j || typeof j !== 'object') return []
  const o = j as Record<string, unknown>
  const t = o['@type']
  return [...(typeof t === 'string' ? [t] : Array.isArray(t) ? (t as string[]) : []), ...(Array.isArray(o['@graph']) ? (o['@graph'] as unknown[]).flatMap(typesOf) : [])]
}

/** The page's schema blocks on kanerika.com that the new site does not make itself. */
async function wpSchemas(p: string): Promise<unknown[] | null> {
  const r = await fetch(`${WP}${p}`, { headers: { 'User-Agent': 'Mozilla/5.0 (kanerika-cms schema import)' } }).catch(() => null)
  if (!r?.ok) return null
  const html = await r.text()
  const out: unknown[] = []
  for (const m of html.matchAll(/<script([^>]*type="application\/ld\+json"[^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/yoast-schema-graph/.test(m[1])) continue
    try {
      const j = JSON.parse(m[2])
      if (typesOf(j).some((t) => COPY.has(t))) out.push(j)
    } catch {
      // not JSON: skipped
    }
  }
  return out
}

/** Every string inside a document (block fields, rich text…). */
function* strings(v: unknown): Generator<string> {
  if (typeof v === 'string') yield v
  else if (Array.isArray(v)) for (const x of v) yield* strings(x)
  else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* strings(x)
}

/** Schema types written inside the page content (not its Schema code box). */
const contentTypes = (doc: Doc): Set<string> => {
  const box = doc.meta?.customSchema
  const out = new Set<string>()
  for (const s of strings({ ...doc, meta: undefined })) {
    if (s === box || !s.includes('application/ld+json')) continue
    for (const m of s.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        typesOf(JSON.parse(m[1])).forEach((t) => out.add(t))
      } catch {
        // not JSON
      }
    }
  }
  return out
}

const toCode = (blocks: unknown[]) => blocks.map((b) => `<script type="application/ld+json">\n${JSON.stringify(b, null, 2)}\n</script>`).join('\n')

const payload = await getPayload({ config })
console.log(`Database: ${(process.env.DATABASE_URL || process.env.DATABASE_URI || '').replace(/^.*@/, '').replace(/[/:].*/, '')}`)
console.log(WRITE ? 'WRITE: saving' : 'DRY RUN: nothing is saved (add --write to save)')

const docs = (
  await payload.find({ collection: 'pages', where: { path: { like: '/services/' } }, pagination: false, depth: 0, draft: true, overrideAccess: true })
).docs as unknown as Doc[]
const report = { mode: WRITE ? 'write' : 'dry', filled: [] as string[], hasOwn: [] as string[], none: [] as string[], skipped: [] as string[], errors: [] as string[] }

for (const doc of docs.filter((d) => d.path?.startsWith('/services/')).sort((a, b) => String(a.path).localeCompare(String(b.path)))) {
  const p = doc.path as string
  if (DEDUPE) {
    const box = String(doc.meta?.customSchema ?? '')
    if (!box.trim()) continue
    const inContent = contentTypes(doc)
    const blocks = [...box.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => JSON.parse(m[1]) as unknown)
    const keep = blocks.filter((b) => !typesOf(b).some((t) => inContent.has(t)))
    if (keep.length === blocks.length) continue
    const published = doc._status === 'published'
    report.filled.push(`${p}: removed ${blocks.length - keep.length} (in the content), kept ${keep.length}`)
    if (WRITE)
      await payload
        .update({ collection: 'pages', id: doc.id, data: { meta: { ...(doc.meta ?? {}), customSchema: keep.length ? toCode(keep) : null } } as never, draft: !published, overrideAccess: true, context: { skipNotify: true } })
        .catch((e) => report.errors.push(`${p}: ${e instanceof Error ? e.message : String(e)}`))
    continue
  }
  if (String(doc.meta?.customSchema ?? '').trim()) {
    report.hasOwn.push(p)
    continue
  }
  const inContent = contentTypes(doc)
  const blocks = (await wpSchemas(p))?.filter((b) => !typesOf(b).some((t) => inContent.has(t)))
  if (!blocks?.length) {
    report.none.push(p)
    continue
  }
  const published = doc._status === 'published'
  if (published) {
    const pub = (await payload.findByID({ collection: 'pages', id: doc.id, depth: 0, draft: false, overrideAccess: true, select: { updatedAt: true } as never })) as unknown as { updatedAt: string }
    if (pub.updatedAt !== doc.updatedAt) {
      report.skipped.push(`${p}: has unpublished draft edits`)
      continue
    }
  }
  const code = toCode(blocks)
  report.filled.push(`${p} (${blocks.flatMap(typesOf).filter((t) => COPY.has(t)).join(', ')})`)
  if (!WRITE) continue
  try {
    await payload.update({ collection: 'pages', id: doc.id, data: { meta: { ...(doc.meta ?? {}), customSchema: code } } as never, draft: !published, overrideAccess: true, context: { skipNotify: true } })
  } catch (e) {
    report.errors.push(`${p}: ${e instanceof Error ? e.message : String(e)}`)
  }
}

const dir = path.resolve('wp-exports/import-log')
fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(path.join(dir, `service-schemas-${DEDUPE ? 'dedupe-' : ''}${report.mode}.json`), JSON.stringify(report, null, 2))
if (DEDUPE) console.log(`\nClean-up: ${report.filled.length} pages ${WRITE ? 'cleaned' : 'to clean'}, ${report.errors.length} errors.`)
else console.log(`\nService pages: ${report.filled.length} ${WRITE ? 'filled' : 'to fill'}, ${report.hasOwn.length} already have their own schema code, ${report.none.length} with nothing to copy, ${report.skipped.length} skipped, ${report.errors.length} errors.`)
for (const s of [...report.skipped, ...report.errors]) console.log('  ', s)
if (report.none.length) console.log('  nothing to copy:', report.none.join(' '))
process.exit(0)
