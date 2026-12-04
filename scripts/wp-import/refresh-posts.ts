/**
 * Refreshes the Posts snapshot (wp-exports/cache/content-posts.json) and adds the media details of
 * any featured image the old snapshot did not have (media-used.json). Read-only on WordPress:
 * GET requests one at a time, 3 s apart. The previous snapshot is kept as content-posts-<date>.json.
 *
 *   npx tsx scripts/wp-import/refresh-posts.ts
 */
import fs from 'node:fs'
import path from 'node:path'

import { STATUSES } from './map'
import { wpGet } from './wp'

const CACHE = path.resolve('wp-exports/cache')
const PAUSE_MS = 3000
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const read = <T>(name: string): T => JSON.parse(fs.readFileSync(path.join(CACHE, `${name}.json`), 'utf8'))

type Item = { id: number; featured_media?: number; modified_gmt: string }
type Media = { id: number }

async function main() {
  const fields = [
    'id', 'date', 'date_gmt', 'modified_gmt', 'slug', 'status', 'type', 'link', 'title', 'content', 'excerpt',
    'author', 'featured_media', 'parent', 'menu_order', 'template', 'acf', 'meta', 'yoast_head_json',
    'categories', 'tags', 'domains_tag', 'industries_tag', 'services_tag',
  ].join(',')
  const qs = (page: number) =>
    new URLSearchParams({ per_page: '100', page: String(page), orderby: 'id', order: 'asc', context: 'edit', status: STATUSES.join(','), _fields: fields })
  const posts: Item[] = []
  let pages = 1
  let total = 0
  for (let page = 1; page <= pages; page++) {
    if (page > 1) await sleep(PAUSE_MS)
    const r = await wpGet<Item[]>(`/wp-json/wp/v2/posts?${qs(page)}`)
    pages = r.totalPages
    total = r.total
    posts.push(...r.body)
    console.log(`posts page ${page}/${pages} (${posts.length}/${total})`)
  }
  const unique = [...new Map(posts.map((p) => [p.id, p])).values()]
  if (unique.length < total) throw new Error(`WordPress reports ${total} posts but ${unique.length} were read; nothing saved.`)

  const old = read<Item[]>('content-posts')
  const stamp = new Date().toISOString().slice(0, 10)
  fs.copyFileSync(path.join(CACHE, 'content-posts.json'), path.join(CACHE, `content-posts-before-${stamp}.json`))
  fs.writeFileSync(path.join(CACHE, 'content-posts.json'), JSON.stringify(unique))
  const oldById = new Map(old.map((p) => [p.id, p]))
  const added = unique.filter((p) => !oldById.has(p.id)).length
  const changed = unique.filter((p) => oldById.has(p.id) && oldById.get(p.id)!.modified_gmt !== p.modified_gmt).length
  const gone = old.filter((p) => !unique.some((u) => u.id === p.id)).length
  console.log(`saved ${unique.length} posts: ${added} new, ${changed} changed, ${gone} no longer on WordPress`)

  // Featured images not in media-used.json yet.
  const media = read<Media[]>('media-used')
  const known = new Set(media.map((m) => m.id))
  const ids = [...new Set(unique.map((p) => p.featured_media).filter((id): id is number => Boolean(id) && !known.has(id!)))]
  for (let i = 0; i < ids.length; i += 100) {
    await sleep(PAUSE_MS)
    const { body } = await wpGet<Media[]>(
      `/wp-json/wp/v2/media?per_page=100&context=edit&include=${ids.slice(i, i + 100).join(',')}&_fields=id,source_url,mime_type,alt_text,title,caption,media_details`,
    )
    media.push(...body)
  }
  fs.writeFileSync(path.join(CACHE, 'media-used.json'), JSON.stringify(media))
  console.log(`media details: ${ids.length} featured images added`)
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    process.exit(1)
  },
)
