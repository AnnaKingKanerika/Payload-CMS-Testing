/**
 * Reads Elementor Pro form submissions from the last N months (read-only GET, 3 s apart) and saves
 * them to wp-exports/cache/form-submissions-<date>.json (git-ignored: it holds personal data).
 * IP address and browser are dropped here, so they never reach the disk.
 * With an existing file as 2nd argument, submissions already downloaded (with their fields) are kept.
 *   npx tsx scripts/wp-import/fetch-form-submissions.ts [months=6] [existing.json]
 */
import fs from 'fs'
import path from 'path'

import { wpGet } from './wp'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
type Sub = Record<string, unknown> & { id: number; created_at_gmt: string }

async function main() {
  const months = Number(process.argv[2] ?? 6)
  const cutoff = new Date(); cutoff.setUTCMonth(cutoff.getUTCMonth() - months)
  const keep: unknown[] = []
  const prev = process.argv[3] ? (JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) as { submissions: Sub[] }).submissions : []
  const known = new Map(prev.map((s) => [s.id, s]))
  let older = false
  for (let page = 1; !older; page++) {
    if (page > 1) await sleep(3000)
    const { body } = await wpGet<{ data: Sub[]; meta: { pagination: { last_page: number } } }>(
      `/wp-json/elementor/v1/form-submissions?per_page=100&page=${page}&order_by=created_at&order=desc`,
    )
    for (const s of body.data) {
      if (new Date(`${s.created_at_gmt.replace(' ', 'T')}Z`) < cutoff) { older = true; continue }
      const { user_ip: _ip, user_agent: _ua, ...rest } = s
      keep.push(known.get(s.id) ?? rest)
    }
    const last = body.data.at(-1)?.created_at_gmt
    console.log(`page ${page}/${body.meta.pagination.last_page}: ${body.data.length} read, oldest ${last}, kept so far ${keep.length}`)
    if (!body.data.length || page >= body.meta.pagination.last_page) break
  }
  const out = path.resolve('wp-exports/cache', `form-submissions-${months}m-${new Date().toISOString().slice(0, 10)}.json`)
  fs.writeFileSync(out, JSON.stringify({ since: cutoff.toISOString(), submissions: keep }, null, 1))
  console.log(`saved ${keep.length} submissions since ${cutoff.toISOString().slice(0, 10)} to ${path.relative(process.cwd(), out)}`)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
