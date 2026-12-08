/**
 * Fills the posts' empty "Last Updated" (ACF substantive_update_date) and "Post Date" (ACF
 * post_date_standard) from WordPress's REST API. The team set Last Updated on about 380 blogs on
 * 6 Dec 2026, after the posts were imported.
 *
 *   npx tsx scripts/wp-import/fill-post-dates.ts            dry run
 *   npx tsx scripts/wp-import/fill-post-dates.ts --write    write
 *
 * Only empty fields are filled: a value the team entered in the CMS is never replaced. A post
 * whose latest version is an unpublished draft of a published post is skipped (reported).
 * Report: wp-exports/import-log/fill-post-dates-<dry|write>.json.
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

const WRITE = process.argv.includes('--write')
const WP = 'https://kanerika.com/wp-json/wp/v2/posts'
const LOG_DIR = path.resolve('wp-exports/import-log')

/** "Tuesday, November 17, 2026" or "October 18, 2026" -> midday UTC that day (as the importer). */
const toCms = (v: string): string | undefined => {
  const d = new Date(`${v.replace(/^[A-Za-z]+,\s*(?=[A-Za-z])/, '')} 12:00 UTC`)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

type WpPost = { id: number; slug: string; acf?: { substantive_update_date?: string; post_date_standard?: string } | [] }

async function wordpressDates() {
  const out = new Map<number, { slug: string; substantive_update_date?: string; post_date_standard?: string }>()
  for (let page = 1; ; page++) {
    const r = await fetch(`${WP}?per_page=100&page=${page}&_fields=id,slug,acf.substantive_update_date,acf.post_date_standard`)
    if (!r.ok) break
    const batch = (await r.json()) as WpPost[]
    for (const p of batch) {
      const acf = Array.isArray(p.acf) ? {} : (p.acf ?? {})
      const sud = acf.substantive_update_date ? toCms(acf.substantive_update_date) : undefined
      const pds = acf.post_date_standard ? toCms(acf.post_date_standard) : undefined
      if (sud || pds) out.set(p.id, { slug: p.slug, substantive_update_date: sud, post_date_standard: pds })
    }
    if (batch.length < 100) break
  }
  return out
}

async function main() {
  fs.mkdirSync(LOG_DIR, { recursive: true })
  const wp = await wordpressDates()
  console.log(`${wp.size} WordPress posts have a Last Updated or Post Date`)
  const payload = await getPayload({ config })
  const report = { mode: WRITE ? 'write' : 'dry', updated: [] as unknown[], skipped: [] as string[], notInCms: [] as string[], errors: [] as string[] }
  const docs = (await payload.find({ collection: 'posts', pagination: false, depth: 0, draft: true, overrideAccess: true, select: { slug: true, wpId: true, _status: true, updatedAt: true, substantive_update_date: true, post_date_standard: true } as never }))
    .docs as unknown as { id: number; wpId?: number | string | null; slug: string; _status?: string; updatedAt: string; substantive_update_date?: string | null; post_date_standard?: string | null }[]
  let failedInARow = 0
  const byWp = new Map(docs.filter((d) => d.wpId).map((d) => [Number(d.wpId), d]))

  for (const [wpId, w] of wp) {
    const doc = byWp.get(wpId)
    if (!doc) {
      report.notInCms.push(`${wpId} ${w.slug}`)
      continue
    }
    const data: Record<string, string> = {}
    if (w.substantive_update_date && !doc.substantive_update_date) data.substantive_update_date = w.substantive_update_date
    if (w.post_date_standard && !doc.post_date_standard) data.post_date_standard = w.post_date_standard
    if (!Object.keys(data).length) continue

    // A published post with newer unpublished edits: updating it would set those edits aside.
    const published = doc._status === 'published'
    if (published) {
      const pub = (await payload.findByID({ collection: 'posts', id: doc.id, depth: 0, draft: false, overrideAccess: true, select: { updatedAt: true } as never })) as unknown as { updatedAt: string }
      if (pub.updatedAt !== doc.updatedAt) {
        report.skipped.push(`#${doc.id} ${doc.slug}: has unpublished draft edits`)
        continue
      }
    }
    report.updated.push({ id: doc.id, wpId, slug: doc.slug, status: doc._status, set: data })
    if (!WRITE) continue
    try {
      await payload.update({ collection: 'posts', id: doc.id, data: data as never, draft: !published, overrideAccess: true })
      console.log(`#${doc.id} ${doc.slug}: ${Object.keys(data).join(', ')}`)
      failedInARow = 0
    } catch (e) {
      // Drizzle's "Failed query: <sql>" hides the database's own message in `cause`.
      const err = e as Error & { cause?: { message?: string; code?: string } }
      const why = err.cause?.message ? `${err.cause.message}${err.cause.code ? ` (${err.cause.code})` : ''}` : err.message.slice(0, 300)
      report.errors.push(`#${doc.id} ${doc.slug}: ${why}`)
      console.log(`  ERROR #${doc.id} ${why}`)
      if (++failedInARow >= 5) {
        console.log('  5 failures in a row: stopping (run again to continue; filled posts are skipped)')
        break
      }
    }
  }

  const out = path.join(LOG_DIR, `fill-post-dates-${WRITE ? 'write' : 'dry'}.json`)
  fs.writeFileSync(out, JSON.stringify(report, null, 1))
  const n = (k: string) => (report.updated as { set: Record<string, string> }[]).filter((u) => u.set[k]).length
  console.log(`\n${report.updated.length} posts ${WRITE ? 'updated' : 'to update'} (Last Updated ${n('substantive_update_date')}, Post Date ${n('post_date_standard')}), ${report.skipped.length} skipped, ${report.errors.length} errors, ${report.notInCms.length} not in the CMS`)
  report.skipped.forEach((s) => console.log('  skipped', s))
  report.notInCms.forEach((s) => console.log('  not in CMS', s))
  console.log(`Report: ${out}`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
