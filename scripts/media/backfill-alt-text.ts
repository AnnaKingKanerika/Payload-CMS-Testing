/**
 * Alt text and titles for Media items that have none worth the name (dashboard → Site Health →
 * "Image alt text"). Imported files got their file name as alt text when WordPress gave none.
 *
 * Alt text, in this order:
 *   1. what WordPress has for the same file: its Media alt text, or the alt="" the file carries
 *      in WordPress pages, posts and Elementor layouts (wp-exports/cache, read offline);
 *   2. otherwise readable words from the file name (sizes, versions and dates removed).
 * Titles: empty ones, and ones that are the raw file name ("photo-1.webp"), become WordPress's title
 * for the file, or the file name's words.
 *
 * Only weak values are replaced (isWeakAlt; a title that is empty or the file name): text an editor
 * typed is never touched, and a row changed since it was read is skipped.
 *
 *   npx tsx --env-file=.env scripts/media/backfill-alt-text.ts          (dry run: counts + samples)
 *   npx tsx --env-file=.env scripts/media/backfill-alt-text.ts --write
 */
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

import { altFromFilename, isWeakAlt, titleFromFilename } from '../../src/lib/admin/mediaText'

const WRITE = process.argv.includes('--write')
const CACHE = 'wp-exports/cache'

/** "photo-300x200.jpg", "photo-scaled.jpg" and "photo.jpg" are one WordPress file. */
const key = (file: string) => {
  let f = file.split('?')[0].split('/').pop() ?? ''
  try {
    f = decodeURIComponent(f)
  } catch {}
  return f.replace(/-\d{2,5}x\d{2,5}(?=\.\w+$)/, '').replace(/-scaled(?=\.\w+$)/, '').toLowerCase()
}
const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&#8217;|&rsquo;/g, "'")
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** WordPress alt texts by file: each use counts as a vote, its Media alt text counts five. */
function wordpressAlts() {
  const votes = new Map<string, Map<string, number>>()
  const add = (file: string, raw: string, weight = 1) => {
    const alt = decode(raw)
    if (!alt || isWeakAlt(alt, file)) return
    const k = key(file)
    const m = votes.get(k) ?? new Map<string, number>()
    m.set(alt, (m.get(alt) ?? 0) + weight)
    votes.set(k, m)
  }
  const scan = (s: string) => {
    for (const m of s.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0].split('\\"').join('"')
      const src = /\bsrc="([^"]+)"/.exec(tag)?.[1]
      const alt = /\balt="([^"]*)"/.exec(tag)?.[1]
      if (src && alt) add(src, alt)
    }
    // Elementor JSON image settings: {"url":"…/file.jpg","id":123,"alt":"…"}
    for (const m of s.matchAll(/"url":"([^"]+?\.(?:png|jpe?g|gif|webp|svg|avif))"[^{}]{0,200}?"alt":"([^"]*)"/gi)) {
      add(m[1].split('\\/').join('/'), m[2])
    }
  }
  const files = (dir: string) =>
    fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => path.join(dir, f)).filter((p) => fs.statSync(p).isFile() && /\.(json|html)$/.test(p)) : []
  for (const p of [...files(CACHE), ...files(path.join(CACHE, 'live'))]) scan(fs.readFileSync(p, 'utf8'))

  const titles = new Map<string, string>()
  const library = JSON.parse(fs.readFileSync(path.join(CACHE, 'media-used.json'), 'utf8')) as {
    alt_text?: string
    title?: { raw?: string }
    source_url?: string
    media_details?: { file?: string }
  }[]
  for (const m of library) {
    const file = m.media_details?.file ?? m.source_url
    if (!file) continue
    if (m.alt_text) add(file, m.alt_text, 5)
    const t = decode(m.title?.raw ?? '')
    if (t && !/\.\w{3,4}$/.test(t)) titles.set(key(file), t)
  }
  const best = new Map<string, string>()
  for (const [k, m] of votes) best.set(k, [...m.entries()].sort((a, b) => b[1] - a[1])[0][0])
  return { alts: best, titles }
}

/** A title that says nothing: empty, or the file name with its extension. */
const weakTitle = (title: string | null, filename: string | null) => {
  const t = (title ?? '').trim()
  if (!t) return true
  return Boolean(filename) && (t.toLowerCase() === filename!.toLowerCase() || /\.(jpe?g|png|webp|gif|svg|avif|pdf|mp4|json)$/i.test(t))
}

async function main() {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL })
  await db.connect()
  const { alts, titles } = wordpressAlts()
  const { rows } = await db.query<{ id: number; filename: string | null; alt: string | null; title: string | null; mime_type: string | null }>(
    'select id, filename, alt, title, mime_type from media order by id',
  )

  type Change = { id: number; alt?: [string | null, string]; title?: [string | null, string]; source?: string }
  const changes: Change[] = []
  let fromWordPress = 0
  let fromFileName = 0
  let stillWeak = 0
  for (const r of rows) {
    const c: Change = { id: r.id }
    const filename = r.filename ?? ''
    if ((r.mime_type ?? '').startsWith('image/') && isWeakAlt(r.alt, filename)) {
      const wp = alts.get(key(filename))
      const alt = wp ?? altFromFilename(filename)
      // From the file name, only when it reads better than what is there (not just other capitals).
      if (alt && alt.toLowerCase() !== (r.alt ?? '').trim().toLowerCase()) {
        c.alt = [r.alt, alt]
        c.source = wp ? 'wordpress' : 'file name'
        if (wp) fromWordPress++
        else {
          fromFileName++
          if (isWeakAlt(alt, filename)) stillWeak++
        }
      }
    }
    if (weakTitle(r.title, filename) && filename) {
      const title = titles.get(key(filename)) ?? titleFromFilename(filename)
      if (title && title !== r.title) c.title = [r.title, title]
    }
    if (c.alt || c.title) changes.push(c)
  }

  console.log(`Media items: ${rows.length}`)
  console.log(`Alt text to set: ${fromWordPress + fromFileName} (${fromWordPress} from WordPress, ${fromFileName} from the file name, of which ${stillWeak} the dashboard will still list)`)
  console.log(`Titles to set: ${changes.filter((c) => c.title).length}`)
  for (const c of changes.slice(0, 8)) console.log(`  #${c.id}${c.alt ? ` alt (${c.source}): "${c.alt[0]}" -> "${c.alt[1]}"` : ''}${c.title ? ` title: "${c.title[0]}" -> "${c.title[1]}"` : ''}`)

  if (!WRITE) {
    console.log('\nDry run: nothing written. Add --write to save.')
    await db.end()
    return
  }

  const log = path.join('wp-exports/import-log', `alt-text-backfill-${new Date().toISOString().slice(0, 10)}.json`)
  fs.writeFileSync(log, JSON.stringify(changes, null, 1))
  let written = 0
  let skipped = 0
  for (const c of changes) {
    // Only if the row still holds what was read (an editor may have changed it meanwhile).
    const res = await db.query(
      `update media set
         alt = case when $2::boolean then $3 else alt end,
         title = case when $4::boolean then $5 else title end,
         updated_at = now()
       where id = $1
         and ($2::boolean = false or alt is not distinct from $6)
         and ($4::boolean = false or title is not distinct from $7)`,
      [c.id, Boolean(c.alt), c.alt?.[1] ?? null, Boolean(c.title), c.title?.[1] ?? null, c.alt?.[0] ?? null, c.title?.[0] ?? null],
    )
    if (res.rowCount) written++
    else skipped++
    if ((written + skipped) % 500 === 0) console.log(`  ${written + skipped}/${changes.length}`)
  }
  console.log(`\nSaved ${written} items, skipped ${skipped} (changed meanwhile). Old values: ${log}`)
  await db.end()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
