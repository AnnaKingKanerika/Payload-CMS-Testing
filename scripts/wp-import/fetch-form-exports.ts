/**
 * Adds every field value to the downloaded submissions, from Elementor's CSV export (read-only GET,
 * 3 s apart, 100 per request, newest first). User IP and User Agent columns are dropped.
 * Reads / rewrites wp-exports/cache/form-submissions-<date>.json (git-ignored).
 *   npx tsx scripts/wp-import/fetch-form-exports.ts wp-exports/cache/form-submissions-2026-11-26.json
 */
import fs from 'fs'

import { wpGet } from './wp'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const DROP = new Set(['User Agent', 'User IP', 'User ID'])

/** One CSV line → cells (quotes, doubled quotes and commas inside quotes). */
function parseLine(line: string): string[] {
  const out: string[] = []
  let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch
    } else if (ch === '"') q = true
    else if (ch === ',') { out.push(cur); cur = '' } else cur += ch
  }
  out.push(cur)
  return out
}

async function main() {
  const file = process.argv[2]
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { submissions: { id: number; fields?: Record<string, string> }[] }
  const byId = new Map(data.submissions.map((s) => [String(s.id), s]))
  const pages = Math.ceil(data.submissions.length / 100) + 1
  let filled = 0
  for (let page = 1; page <= pages; page++) {
    if (page > 1) await sleep(3000)
    const { body } = await wpGet<{ data: { content: string[]; form_label: string }[] }>(
      `/wp-json/elementor/v1/form-submissions/export?per_page=100&page=${page}&order_by=created_at&order=desc`,
    )
    for (const form of body.data) {
      // A message with line breaks spans several lines: join lines until the quotes are balanced.
      const records: string[] = []
      for (const line of form.content) {
        const prev = records.at(-1)
        if (prev !== undefined && (prev.match(/"/g)?.length ?? 0) % 2 === 1) records[records.length - 1] = `${prev}
${line}`
        else records.push(line)
      }
      const [head, ...rows] = records
      const cols = parseLine(head)
      for (const row of rows) {
        const cells = parseLine(row)
        const rec: Record<string, string> = {}
        cols.forEach((c, i) => { if (c && !DROP.has(c) && cells[i] !== undefined && cells[i] !== '') rec[c] = cells[i] })
        const sub = byId.get(rec['Submission ID'])
        if (sub && !sub.fields) { sub.fields = rec; filled++ }
      }
    }
    console.log(`page ${page}/${pages}: ${body.data.length} forms, filled ${filled}/${data.submissions.length}`)
    if (filled >= data.submissions.length) break
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 1))
  console.log(`done: ${filled} of ${data.submissions.length} have all their fields`)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
