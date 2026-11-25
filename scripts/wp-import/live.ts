/**
 * Shared helpers for copying content from the live kanerika.com pages (read-only, GET only).
 * Used where the WordPress snapshot does not carry what a layout shows (Elementor templates,
 * ACF fields the REST API does not expose): the page HTML is read and the files it uses are
 * downloaded into Media once, 3 s apart.
 *
 *   const live = await fetchLive('https://kanerika.com/case-studies/some-slug/')
 *   const media = mediaImporter(payload, 'wp-exports/import-log/sample-case-study.json')
 *   const id = await media.toMedia({ __media: url, alt })   // Media ID (null on --dry)
 *   const data = await media.resolve(extracted)             // every MediaRef -> Media ID
 */
import fs from 'node:fs'
import path from 'node:path'
import { JSDOM, VirtualConsole } from 'jsdom'
import type { Payload } from 'payload'

import { isMediaRef, SITE, type MediaRef } from '../pages/lib'

export const PAUSE_MS = 3000
// Accept image/webp: LiteSpeed then links the smaller .webp copies, as browsers get.
export const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS import)', Accept: 'text/html,application/xhtml+xml,image/webp,*/*;q=0.8' }
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

let lastRequest = 0
/** GET with the 3 s pause between requests to kanerika.com. */
export async function politeGet(url: string): Promise<Response> {
  const wait = lastRequest + PAUSE_MS - Date.now()
  if (lastRequest && wait > 0) await sleep(wait)
  lastRequest = Date.now()
  return fetch(url, { method: 'GET', headers: UA })
}

export type LivePage = {
  url: string
  /** Page HTML only. */
  page: string
  /** Page HTML + LiteSpeed's combined CSS (Elementor per-element styles), for value lookups. */
  html: string
  css: string
  doc: Document
}

/** Reads a live page and its LiteSpeed stylesheet (2 GETs). */
export async function fetchLive(url: string): Promise<LivePage> {
  const res = await politeGet(url)
  if (!res.ok) throw new Error(`Could not read ${url} (${res.status})`)
  const page = await res.text()
  const cssHref = page.match(/<link[^>]+href=["']([^"']+\/litespeed\/css\/[^"']+\.css[^"']*)["']/)?.[1]
  const css = cssHref ? await politeGet(cssHref).then((r) => r.text()).catch(() => '') : ''
  // A silent console: jsdom cannot parse some of WordPress's CSS, which is not needed here.
  const doc = new JSDOM(page, { virtualConsole: new VirtualConsole() }).window.document
  return { url, page, html: `${page}\n${css}`, css, doc }
}

type Log = { media: number[]; docs?: { collection: string; id: number; wpId?: number }[] }

/** Downloads files into Media once (by file name; other imports reuse them) and logs what it created. */
export function mediaImporter(payload: Payload, logFile: string, opts: { dry?: boolean } = {}) {
  const file = path.resolve(logFile)
  const read = (): Log => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { media: [], docs: [] })
  const write = (log: Log) => {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, JSON.stringify(log, null, 2))
  }
  const log = read()

  async function toMedia(ref: MediaRef): Promise<number | null> {
    const url = ref.__media.startsWith('/') ? `${SITE}${ref.__media}` : ref.__media
    const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
    const existing = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
    if (existing.docs[0]) return existing.docs[0].id as number
    if (opts.dry) {
      console.log(`    would download ${url}`)
      return null
    }
    const res = await politeGet(url)
    if (!res.ok) {
      console.log(`    ! download failed (${res.status}): ${url}`)
      return null
    }
    const data = Buffer.from(await res.arrayBuffer())
    const mimetype = res.headers.get('content-type')?.split(';')[0] || 'application/octet-stream'
    const alt = ref.alt || filename.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')
    const doc = await payload.create({
      collection: 'media',
      data: { alt, title: alt } as never,
      file: { data, mimetype, name: filename, size: data.length },
      overrideAccess: true,
    })
    log.media.push(doc.id as number)
    write(log)
    console.log(`    downloaded ${filename} (${Math.round(data.length / 1024)} KB)`)
    return doc.id as number
  }

  /** Replaces every MediaRef in the value with a Media ID (null if not available). */
  async function resolve<T>(value: T): Promise<T> {
    if (isMediaRef(value)) return (await toMedia(value)) as T
    if (Array.isArray(value)) {
      const out = []
      for (const v of value) out.push(await resolve(v))
      return out as T
    }
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {}
      for (const [k, v] of Object.entries(value)) out[k] = await resolve(v)
      return out as T
    }
    return value
  }

  /** Records a document this import created, for clean(). */
  function created(collection: string, id: number, wpId?: number) {
    log.docs = log.docs ?? []
    if (!log.docs.some((d) => d.collection === collection && d.id === id)) log.docs.push({ collection, id, wpId })
    write(log)
  }

  /** Deletes the documents and files this import created. */
  async function clean() {
    for (const d of log.docs ?? []) await payload.delete({ collection: d.collection as never, id: d.id, overrideAccess: true }).catch(() => undefined)
    for (const id of log.media) await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
    console.log(`Removed ${(log.docs ?? []).length} documents and ${log.media.length} media files.`)
    write({ media: [], docs: [] })
  }

  return { toMedia, resolve, created, clean }
}

/**
 * Creates or updates a document by its WordPress ID (re-runs update instead of duplicating).
 * With slug, a document with that WordPress ID and slug is preferred, so an editor's copy of the
 * page (same WordPress ID, other slug) is left alone.
 */
export async function upsertByWpId(
  payload: Payload,
  collection: string,
  wpId: number,
  data: Record<string, unknown>,
  slug?: string,
): Promise<{ id: number; created: boolean; doc: Record<string, unknown> }> {
  const find = (where: Record<string, unknown>) =>
    payload.find({ collection: collection as never, where: where as never, limit: 1, depth: 0, draft: true }).then((r) => r.docs)
  let docs = slug ? await find({ and: [{ wpId: { equals: wpId } }, { slug: { equals: slug } }] }) : []
  if (!docs.length) docs = await find({ wpId: { equals: wpId } })
  if (docs[0]) {
    const doc = await payload.update({ collection: collection as never, id: (docs[0] as { id: number }).id, data: data as never, overrideAccess: true })
    return { id: (doc as { id: number }).id, created: false, doc: doc as never }
  }
  const doc = await payload.create({ collection: collection as never, data: { ...data, wpId } as never, overrideAccess: true })
  return { id: (doc as { id: number }).id, created: true, doc: doc as never }
}
