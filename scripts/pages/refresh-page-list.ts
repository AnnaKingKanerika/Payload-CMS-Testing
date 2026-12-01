/**
 * Re-reads WordPress's page list (wp-exports/cache/content-pages.json) so pages trashed, restored,
 * renamed or created since the last read are known to the importer — a restored page is not
 * "edited", so --since does not find it. GET only, 3 s apart. Prints what changed.
 *   npx tsx scripts/pages/refresh-page-list.ts
 */
import 'dotenv/config'

import fs from 'node:fs'

import { wpGet } from '../wp-import/wp'

type WPPage = { id: number; slug: string; status: string; link: string; modified_gmt: string }
const FILE = 'wp-exports/cache/content-pages.json'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const before = new Map((JSON.parse(fs.readFileSync(FILE, 'utf8')) as WPPage[]).map((p) => [p.id, p]))
  const all: WPPage[] = []
  for (let n = 1; ; n++) {
    const r = await wpGet<WPPage[]>(`/wp-json/wp/v2/pages?per_page=100&page=${n}&status=publish,draft,private,pending,future,trash&context=edit&orderby=id&order=asc`)
    all.push(...r.body)
    if (n >= r.totalPages) break
    await sleep(3000)
  }
  for (const p of all) {
    const old = before.get(p.id)
    if (!old) console.log(`new      #${p.id} ${p.status} ${p.link}`)
    else if (old.status !== p.status || old.link !== p.link) console.log(`changed  #${p.id} ${old.status} → ${p.status}  ${old.link} → ${p.link}`)
  }
  const now = new Set(all.map((p) => p.id))
  for (const [id, p] of before) if (!now.has(id)) console.log(`deleted  #${id} ${p.link}`)
  fs.writeFileSync(FILE, JSON.stringify(all))
  console.log(`${all.length} pages listed`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
