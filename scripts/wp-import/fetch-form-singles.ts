/**
 * Fills the field values of downloaded submissions, one GET per submission (read-only, 3 s apart):
 * those still missing them, or with --keep every submission marked "keep" (the export leaves out
 * fields without a label). Values are stored by label, or by field key when there is no label;
 * the export's page and tracking columns are kept. Saves progress every 25. Rewrites the cache file.
 *   npx tsx scripts/wp-import/fetch-form-singles.ts wp-exports/cache/form-submissions-2026-11-26.json [--keep | --all]
 */
import fs from 'fs'

import { wpGet } from './wp'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
type Value = { key: string; value: string; label?: string }

async function main() {
  const file = process.argv[2]
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { submissions: { id: number; verdict?: string; full?: boolean; fields?: Record<string, string> }[] }
  const all = process.argv.includes('--keep')
  const every = process.argv.includes('--all')
  const missing = data.submissions.filter((s) => (every ? !s.full : all ? s.verdict === 'keep' && !s.full : !s.fields))
  for (const [i, s] of missing.entries()) {
    if (i) await sleep(3000)
    const { body } = await wpGet<{ data: { values: Value[]; form?: { fields?: { id: string; label: string }[] } } }>(`/wp-json/elementor/v1/form-submissions/${s.id}`)
    const labels = new Map((body.data.form?.fields ?? []).map((f) => [f.id, f.label]))
    const values = Object.fromEntries(body.data.values.filter((v) => v.value !== '').map((v) => [labels.get(v.key) || v.label || v.key, v.value]))
    s.fields = { ...(s.fields ?? {}), ...values }
    s.full = true
    if ((i + 1) % 25 === 0 || i + 1 === missing.length) {
      fs.writeFileSync(file, JSON.stringify(data, null, 1))
      console.log(`${i + 1}/${missing.length} done`)
    }
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 1))
  console.log('finished')
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
