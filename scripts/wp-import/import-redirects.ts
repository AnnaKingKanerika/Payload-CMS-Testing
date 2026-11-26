/**
 * Adds the validated WordPress redirects (wp-exports/cache/redirects-clean.json, made by
 * analyze-redirects.ts) to the CMS (Plugins → Redirects). Safe to run again: a rule with the same
 * "From" is updated, not added twice. Reads nothing from WordPress.
 *   npx tsx scripts/wp-import/import-redirects.ts          (add --dry to only count)
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import { getPayload } from 'payload'

import type { CleanRedirect } from './analyze-redirects'

async function main() {
  const dry = process.argv.includes('--dry')
  const rules = JSON.parse(fs.readFileSync('wp-exports/cache/redirects-clean.json', 'utf8')) as CleanRedirect[]
  const payload = await getPayload({ config })

  const existing = new Map<string, number>()
  const { docs } = await payload.find({ collection: 'redirects', depth: 0, limit: 0, pagination: false, overrideAccess: true })
  for (const d of docs) existing.set(d.from, d.id as number)

  let created = 0
  let updated = 0
  const failed: string[] = []
  // In order: pattern rules are checked by the site in the order they were added (WordPress order).
  for (const r of rules) {
    const data = {
      from: r.from,
      to: { type: 'custom' as const, url: r.to },
      type: r.type,
      isPattern: Boolean(r.isPattern),
      // The WordPress rule's title only (its WordPress ID stays in redirects-clean.json).
      note: r.title || null,
      // WordPress's Pos, and its hit history (so Hits / Last Access start from there).
      position: r.position ?? 0,
      hits: r.hits ?? 0,
      lastAccess: r.lastAccess ?? null,
    }
    if (dry) {
      existing.has(r.from) ? updated++ : created++
      continue
    }
    try {
      const id = existing.get(r.from)
      if (id) {
        await payload.update({ collection: 'redirects', id, data, overrideAccess: true })
        updated++
      } else {
        await payload.create({ collection: 'redirects', data, overrideAccess: true })
        created++
      }
    } catch (e) {
      failed.push(`${r.from}: ${e instanceof Error ? e.message : String(e)}`)
    }
    if ((created + updated) % 200 === 0) console.log(`  ${created + updated} / ${rules.length}`)
  }
  console.log(`${dry ? '[dry run] would create' : 'created'} ${created}, ${dry ? 'would update' : 'updated'} ${updated}, failed ${failed.length}`)
  failed.slice(0, 20).forEach((f) => console.log('  FAILED', f))
  process.exit(failed.length ? 1 : 0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
