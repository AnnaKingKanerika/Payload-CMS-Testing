/**
 * Reads every redirect of the WordPress Redirection plugin (read-only GET, 3 s apart) and saves them
 * to wp-exports/cache/redirects-<date>.json. Nothing is written to WordPress or the CMS.
 *   npx tsx scripts/wp-import/fetch-redirects.ts
 */
import fs from 'fs'
import path from 'path'

import { wpGet } from './wp'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const all: unknown[] = []
  for (let page = 0; ; page++) {
    if (page > 0) await sleep(3000)
    const { body } = await wpGet<{ items: unknown[]; total: number }>(`/wp-json/redirection/v1/redirect?page=${page}&per_page=200`)
    all.push(...body.items)
    console.log(`page ${page + 1}: ${body.items.length} (total ${body.total})`)
    if (!body.items.length || all.length >= body.total) break
  }
  const out = path.resolve('wp-exports/cache', `redirects-${new Date().toISOString().slice(0, 10)}.json`)
  fs.writeFileSync(out, JSON.stringify(all, null, 1))
  console.log(`saved ${all.length} redirects to ${path.relative(process.cwd(), out)}`)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
