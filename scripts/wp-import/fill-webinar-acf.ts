/**
 * Fills the webinars' empty ACF fields from a WordPress export (Tools → Export → Webinars, an XML
 * file): On Demand Webinar Video, Microsoft Webinar URL, date, start / end time, time zone,
 * countdown and the listing carousel images (copied into Media). The REST API does not return
 * these: the "Webinar Fields" group is not shown in REST, on purpose (the video is behind a form).
 *
 *   npx tsx scripts/wp-import/fill-webinar-acf.ts --xml=<export.xml>            dry run
 *   npx tsx scripts/wp-import/fill-webinar-acf.ts --xml=<export.xml> --write    write
 *
 * Only empty fields are filled: a value the team entered in the CMS is never replaced. A webinar
 * whose latest version is an unpublished draft of a published webinar is skipped (reported).
 * Report: wp-exports/import-log/fill-webinar-acf-<dry|write>.json.
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

import { importKit } from './import-kit'

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=')
const WRITE = process.argv.includes('--write')
const XML = arg('xml')
const LOG_DIR = path.resolve('wp-exports/import-log')
const CREATED_FILE = path.join(LOG_DIR, 'fill-webinar-acf-created.json')

const unCdata = (s: string) => s.replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '')
const tag = (s: string, t: string) => {
  const m = s.match(new RegExp(`<${t}>([^]*?)</${t}>`))
  return m ? unCdata(m[1]) : null
}

type Acf = Record<string, string>
const KEYS = ['webinar_video', 'microsoft_webinar_url', 'webinar_date', 'start_time', 'end_time', 'time_zone', 'countdown'] as const
const IMAGES = ['carousel_image', 'carousel_image_mobile'] as const

/** The export's webinars (WordPress id -> ACF values) and attachments (id -> file URL). */
function readExport(file: string) {
  const items = fs.readFileSync(file, 'utf8').split('<item>').slice(1).map((s) => s.split('</item>')[0])
  const files = new Map<string, string>()
  const webinars = new Map<number, { slug: string; acf: Acf }>()
  for (const it of items) {
    const type = tag(it, 'wp:post_type')
    if (type === 'attachment') files.set(tag(it, 'wp:post_id') ?? '', tag(it, 'wp:attachment_url') ?? '')
    if (type !== 'webinars') continue
    const acf: Acf = {}
    for (const m of it.split('<wp:postmeta>').slice(1)) {
      const k = tag(m, 'wp:meta_key') ?? ''
      const v = tag(m, 'wp:meta_value') ?? ''
      if (v !== '' && ([...KEYS, ...IMAGES] as readonly string[]).includes(k)) acf[k] = v
    }
    webinars.set(Number(tag(it, 'wp:post_id')), { slug: tag(it, 'wp:post_name') ?? '', acf })
  }
  return { files, webinars }
}

/** ACF formats -> the CMS's (dates at midday UTC, times on 1 Jan 1970 UTC, as the importers). */
const toCms = (k: string, v: string): string => {
  if (k === 'webinar_date') return `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}T12:00:00.000Z`
  if (k === 'start_time' || k === 'end_time') return `1970-01-01T${v.slice(0, 8).padEnd(8, ':00')}.000Z`
  if (k === 'countdown') return `${v.replace(' ', 'T')}.000Z`
  return v
}

async function main() {
  if (!XML || !fs.existsSync(XML)) throw new Error('--xml=<WordPress export of the webinars> is required')
  fs.mkdirSync(LOG_DIR, { recursive: true })
  const { files, webinars } = readExport(XML)
  const payload = await getPayload({ config })
  const created = fs.existsSync(CREATED_FILE) ? JSON.parse(fs.readFileSync(CREATED_FILE, 'utf8')) : { media: [] as number[] }
  const kit = await importKit(payload, { write: WRITE, created, createdFile: CREATED_FILE } as never)

  const report = { mode: WRITE ? 'write' : 'dry', updated: [] as unknown[], skipped: [] as string[], notInCms: [] as string[], errors: [] as string[] }
  const docs = (await payload.find({ collection: 'webinars', pagination: false, depth: 0, draft: true, overrideAccess: true })).docs as unknown as (Record<
    string,
    unknown
  > & { id: number; wpId?: number | string | null; slug: string; _status?: string })[]

  for (const [wpId, w] of webinars) {
    const doc = docs.find((d) => Number(d.wpId) === wpId)
    if (!doc) {
      report.notInCms.push(`${wpId} ${w.slug}`)
      continue
    }
    const data: Record<string, unknown> = {}
    for (const k of KEYS) if (w.acf[k] && !doc[k]) data[k] = toCms(k, w.acf[k])
    // Time zone: only with a start time (the field is shown only then).
    if (data.time_zone && !(doc.start_time || data.start_time)) delete data.time_zone
    for (const k of IMAGES) {
      const url = w.acf[k] ? files.get(w.acf[k]) : undefined
      if (!url || doc[k]) continue
      const m = await kit.ensureMedia(url, '')
      data[k] = m?.id ?? `(to upload) ${decodeURIComponent(url.split('/').pop() ?? '')}`
    }
    if (!Object.keys(data).length) continue

    // A published webinar with newer unpublished edits: updating it would set those edits aside.
    const published = doc._status === 'published'
    if (published) {
      const pub = (await payload.findByID({ collection: 'webinars', id: doc.id, depth: 0, draft: false, overrideAccess: true })) as unknown as {
        updatedAt: string
      }
      if (pub.updatedAt !== (doc as { updatedAt?: string }).updatedAt) {
        report.skipped.push(`#${doc.id} ${doc.slug}: has unpublished draft edits`)
        continue
      }
    }
    console.log(`#${doc.id}${published ? '' : ' (draft)'} ${doc.slug}: ${Object.keys(data).join(', ')}`)
    report.updated.push({ id: doc.id, wpId, slug: doc.slug, status: doc._status, set: data })
    if (!WRITE) continue
    try {
      await payload.update({ collection: 'webinars', id: doc.id, data: data as never, draft: !published, overrideAccess: true, context: { skipRevalidate: false } })
    } catch (e) {
      report.errors.push(`#${doc.id} ${doc.slug}: ${(e as Error).message}`)
      console.log(`  ERROR ${(e as Error).message}`)
    }
  }

  const out = path.join(LOG_DIR, `fill-webinar-acf-${WRITE ? 'write' : 'dry'}.json`)
  fs.writeFileSync(out, JSON.stringify({ ...report, toDownload: [...kit.toDownload], rejected: kit.rejected }, null, 1))
  console.log(`\n${report.updated.length} webinars ${WRITE ? 'updated' : 'to update'}, ${report.skipped.length} skipped, ${report.errors.length} errors, ${report.notInCms.length} not in the CMS`)
  report.skipped.forEach((s) => console.log('  skipped', s))
  report.notInCms.forEach((s) => console.log('  not in CMS', s))
  console.log(`Report: ${out}`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
