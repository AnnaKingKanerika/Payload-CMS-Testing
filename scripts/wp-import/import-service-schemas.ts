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
 * Only empty Schema code boxes are filled. A published page with newer unpublished edits is skipped.
 *   npx tsx scripts/wp-import/import-service-schemas.ts            dry run
 *   npx tsx scripts/wp-import/import-service-schemas.ts --write    write
 * Report: wp-exports/import-log/service-schemas-<dry|write>.json
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

const WRITE = process.argv.includes('--write')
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

const payload = await getPayload({ config })
console.log(`Database: ${(process.env.DATABASE_URL || process.env.DATABASE_URI || '').replace(/^.*@/, '').replace(/[/:].*/, '')}`)
console.log(WRITE ? 'WRITE: saving' : 'DRY RUN: nothing is saved (add --write to save)')

const docs = (
  await payload.find({ collection: 'pages', where: { path: { like: '/services/' } }, pagination: false, depth: 0, draft: true, overrideAccess: true })
).docs as unknown as Doc[]
const report = { mode: WRITE ? 'write' : 'dry', filled: [] as string[], hasOwn: [] as string[], none: [] as string[], skipped: [] as string[], errors: [] as string[] }

for (const doc of docs.filter((d) => d.path?.startsWith('/services/')).sort((a, b) => String(a.path).localeCompare(String(b.path)))) {
  const p = doc.path as string
  if (String(doc.meta?.customSchema ?? '').trim()) {
    report.hasOwn.push(p)
    continue
  }
  const blocks = await wpSchemas(p)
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
  const code = blocks.map((b) => `<script type="application/ld+json">\n${JSON.stringify(b, null, 2)}\n</script>`).join('\n')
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
fs.writeFileSync(path.join(dir, `service-schemas-${report.mode}.json`), JSON.stringify(report, null, 2))
console.log(`\nService pages: ${report.filled.length} ${WRITE ? 'filled' : 'to fill'}, ${report.hasOwn.length} already have their own schema code, ${report.none.length} with nothing to copy, ${report.skipped.length} skipped, ${report.errors.length} errors.`)
for (const s of [...report.skipped, ...report.errors]) console.log('  ', s)
if (report.none.length) console.log('  nothing to copy:', report.none.join(' '))
process.exit(0)
