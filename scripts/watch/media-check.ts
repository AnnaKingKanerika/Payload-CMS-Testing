/**
 * Nightly media check: every image the CMS uses must have its files on the live site's storage
 * (Vercel Blob), the original and its 300 / 768 / 1536 px sizes.
 *
 * "Used" = a record in Media on the live site: the migration brought over only the WordPress media
 * that pages and posts use, and imports add only the media of what they import.
 *
 * No database login: the media list comes from the live site's public API, and each file is
 * checked on Blob's public CDN. Files already found are remembered, so a normal night checks only
 * new media and the ones still missing.
 *
 * A missing file is fetched from the local media folder (imports run here) or else from
 * kanerika.com (GET only), and its sizes are made from the original, into wp-exports/watch/media/.
 * Nothing is uploaded unless --upload is given (needs BLOB_READ_WRITE_TOKEN of the live store, read
 * from .env.watch.local; the nightly task runs with --upload, as the user decided on 14 Dec 2026);
 * uploads only add missing files, never replace one.
 *
 *   npx tsx scripts/watch/media-check.ts            check + fetch missing files, report
 *   npx tsx scripts/watch/media-check.ts --full     check every media file again, not only new ones
 *   npx tsx scripts/watch/media-check.ts --upload   also upload the missing files to Blob
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { config as loadEnv } from 'dotenv'

// The live Blob store's key for --upload (git-ignored; the nightly task uploads by itself).
// (dotenv 16.4 prints nothing on load, and has no "quiet" option: passing one fails the Vercel build's type check.)
loadEnv({ path: '.env.watch.local' })

const SITE = process.env.SITE_URL || 'https://kanerika-test-web.vercel.app'
const BLOB = process.env.BLOB_PUBLIC_URL || 'https://lrvjhcc511mkm0xn.public.blob.vercel-storage.com'
const WP = 'https://kanerika.com'
const OUT = path.resolve('wp-exports/watch')
const CACHE = path.join(OUT, 'media')
const STATE = path.join(OUT, 'media-ok.json')
const LOCAL = path.resolve(process.env.MEDIA_DIR || 'media')
const full = process.argv.includes('--full')
const upload = process.argv.includes('--upload')

type Size = { filename?: string | null; width?: number | null; height?: number | null }
type Doc = { id: number; filename?: string | null; prefix?: string | null; mimeType?: string | null; sizes?: Record<string, Size> }
type Missing = { id: number; file: string; original: string; width?: number; height?: number; source?: string; problem?: string }

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.avif': 'image/avif', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm',
}
const key = (d: Doc, file: string) => [d.prefix, encodeURIComponent(file)].filter(Boolean).join('/')

async function pool<T>(items: T[], n: number, f: (x: T) => Promise<void>) {
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await f(items[i++]) }))
}

async function exists(url: string) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { method: 'HEAD' })
      if (r.status === 200) return true
      if (r.status === 404) return false
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 1000 * (t + 1)))
  }
  throw new Error(`no answer for ${url}`)
}

async function mediaList(): Promise<Doc[]> {
  const docs: Doc[] = []
  const sel = ['filename', 'prefix', 'mimeType', 'sizes'].map((f) => `select[${f}]=true`).join('&')
  for (let page = 1; ; page++) {
    const r = await fetch(`${SITE}/api/media?limit=500&page=${page}&depth=0&sort=id&${sel}`)
    if (!r.ok) throw new Error(`media list page ${page}: HTTP ${r.status}`)
    const body = (await r.json()) as { docs: Doc[]; hasNextPage: boolean }
    docs.push(...body.docs)
    if (!body.hasNextPage) return docs
  }
}

/** kanerika.com address of a WordPress original, by its file name (public media API, GET only). */
async function wpSource(filename: string): Promise<string | undefined> {
  const stem = filename.replace(/\.[^.]+$/, '').replace(/-scaled$/, '')
  const r = await fetch(`${WP}/wp-json/wp/v2/media?search=${encodeURIComponent(stem)}&per_page=20&_fields=source_url`)
  if (!r.ok) return undefined
  const rows = (await r.json()) as { source_url: string }[]
  return rows.map((x) => x.source_url).find((u) => decodeURIComponent(u.split('/').pop() || '') === filename)
}

async function fetchOriginal(m: Missing): Promise<Buffer | undefined> {
  const local = path.join(LOCAL, m.original)
  if (fs.existsSync(local)) return (m.source = 'local media folder'), fs.readFileSync(local)
  const cached = path.join(CACHE, m.original)
  if (fs.existsSync(cached)) return (m.source = 'kanerika.com (cached)'), fs.readFileSync(cached)
  const url = await wpSource(m.original)
  if (!url) return undefined
  const r = await fetch(url)
  if (!r.ok) return undefined
  const buf = Buffer.from(await r.arrayBuffer())
  fs.writeFileSync(cached, buf)
  m.source = url
  return buf
}

/** The file's bytes: the original itself, or a size made from it as Payload makes them. */
async function fileBytes(m: Missing): Promise<Buffer | undefined> {
  const local = path.join(LOCAL, m.file)
  if (m.file !== m.original && fs.existsSync(local)) return (m.source = 'local media folder'), fs.readFileSync(local)
  const orig = await fetchOriginal(m)
  if (!orig || m.file === m.original) return orig
  const ext = path.extname(m.file).toLowerCase()
  const img = sharp(orig).resize({ width: m.width ?? undefined, height: m.height ?? undefined, fit: 'cover' })
  const out = ext === '.webp' ? img.webp() : ext === '.png' ? img.png() : ext === '.avif' ? img.avif() : img.jpeg({ quality: 80 })
  m.source = `made from ${m.original}`
  const buf = await out.toBuffer()
  fs.writeFileSync(path.join(CACHE, m.file), buf)
  return buf
}

async function main() {
  fs.mkdirSync(CACHE, { recursive: true })
  const ok = new Set<string>(full || !fs.existsSync(STATE) ? [] : JSON.parse(fs.readFileSync(STATE, 'utf8')))
  const docs = await mediaList()

  const toCheck: Missing[] = []
  for (const d of docs) {
    if (!d.filename) continue
    const files: Missing[] = [{ id: d.id, file: d.filename, original: d.filename }]
    for (const s of Object.values(d.sizes ?? {})) {
      if (s?.filename) files.push({ id: d.id, file: s.filename, original: d.filename, width: s.width ?? undefined, height: s.height ?? undefined })
    }
    for (const f of files) if (!ok.has(key(d, f.file))) toCheck.push(f)
  }
  const prefixOf = new Map(docs.map((d) => [d.id, d]))

  const missing: Missing[] = []
  await pool(toCheck, 16, async (f) => {
    const k = key(prefixOf.get(f.id)!, f.file)
    if (await exists(`${BLOB}/${k}`)) ok.add(k)
    else missing.push(f)
  })
  missing.sort((a, b) => a.id - b.id || a.file.localeCompare(b.file))

  let token = ''
  if (upload) {
    token = process.env.BLOB_READ_WRITE_TOKEN || ''
    if (!token) throw new Error('--upload needs BLOB_READ_WRITE_TOKEN (the live Blob store).')
  }
  const { put } = upload ? await import('@vercel/blob') : { put: null }
  let uploaded = 0
  for (const m of missing) {
    try {
      const buf = await fileBytes(m)
      if (!buf) { m.problem = 'not found on this computer or kanerika.com'; continue }
      if (put) {
        const k = key(prefixOf.get(m.id)!, m.file)
        await put(decodeURIComponent(k), buf, {
          access: 'public', addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 60 * 60 * 24 * 365,
          contentType: MIME[path.extname(m.file).toLowerCase()] ?? 'application/octet-stream', token,
        })
        ok.add(k)
        uploaded++
      }
    } catch (e) {
      m.problem = (e as Error).message
    }
  }

  fs.writeFileSync(STATE, JSON.stringify([...ok]))
  const stillMissing = missing.filter((m) => !upload || m.problem)
  const night = new Date().toISOString().slice(0, 10)
  const L = [
    `# Media check — ${night}`, '',
    `${docs.length} media in the CMS; ${toCheck.length} files checked${full ? ' (full check)' : ' (new or missing before)'}; ${missing.length} missing on the live site.`,
    upload ? `Uploaded ${uploaded}.` : missing.length ? 'Not uploaded (run with --upload).' : '', '',
    ...stillMissing.map((m) => `- #${m.id} ${m.file}${m.source ? ` — from ${m.source}` : ''}${m.problem ? ` — **${m.problem}**` : ''}`),
  ]
  fs.mkdirSync(path.join(OUT, 'reports'), { recursive: true })
  fs.writeFileSync(path.join(OUT, 'reports', `${night}-media.md`), L.join('\n'))
  console.log(L.slice(0, 40).join('\n'))
  if (stillMissing.length > 37) console.log(`… ${stillMissing.length - 37} more in reports/${night}-media.md`)
}

main().catch((e) => { console.error(e); process.exit(1) })
