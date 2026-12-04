/**
 * Saves the WordPress reusable blocks ("wp_block") that posts use to wp-exports/cache/wp-blocks.json.
 * Read-only: one GET per block, 3 s apart.   npx tsx scripts/wp-import/fetch-wp-blocks.ts 58618,58679
 */
import fs from 'node:fs'
import path from 'node:path'

import { wpGet } from './wp'

const ids = (process.argv[2] ?? '').split(',').map(Number).filter(Boolean)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  const out: unknown[] = []
  for (const [i, id] of ids.entries()) {
    if (i) await sleep(3000)
    const { body } = await wpGet(`/wp-json/wp/v2/blocks/${id}?context=edit&_fields=id,slug,status,title,content`)
    out.push(body)
    console.log(id, (body as { title?: { raw?: string } }).title?.raw)
  }
  fs.writeFileSync(path.resolve('wp-exports/cache/wp-blocks.json'), JSON.stringify(out, null, 1))
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
