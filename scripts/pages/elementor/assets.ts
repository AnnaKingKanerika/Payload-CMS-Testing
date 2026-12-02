/**
 * Shared by the Elementor importers (pages, popups): media reused by file name or downloaded once,
 * font files saved under public/elementor/fonts, and the class names a CSS text uses.
 * kanerika.com is only read (GET, 3 s apart).
 */
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import type { Payload } from 'payload'

const FONT_DIR = path.resolve('public/elementor/fonts')
const PAUSE_MS = 3000
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let lastGet = 0
async function politeFetch(url: string) {
  const wait = lastGet + PAUSE_MS - Date.now()
  if (wait > 0) await sleep(wait)
  lastGet = Date.now()
  return fetch(url, { headers: UA })
}

/** Media by file URL: reused by file name, otherwise downloaded once (GET, 3 s apart). */
export function mediaResolver(payload: Payload, DRY = false) {
  const cache = new Map<string, { id: number; url: string } | null>()
  return async (rawUrl: string, alt = '') => {
    const url = rawUrl.replace(/^\/\//, 'https://').replace(/^\//, 'https://kanerika.com/').split('#')[0]
    if (cache.has(url)) return cache.get(url)!
    const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
    const found = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
    let doc = found.docs[0] as { id: number; url?: string } | undefined
    if (!doc && !DRY) {
      const res = await politeFetch(url)
      if (res.ok) {
        const data = Buffer.from(await res.arrayBuffer())
        const mimetype = res.headers.get('content-type')?.split(';')[0] || 'application/octet-stream'
        const label = alt || filename.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')
        doc = (await payload.create({ collection: 'media', data: { alt: label, title: label } as never, file: { data, mimetype, name: filename, size: data.length }, overrideAccess: true })) as never
        console.log(`    + media ${filename} (${Math.round(data.length / 1024)} KB)`)
      } else console.log(`    ! media ${res.status}: ${url}`)
    }
    const out = doc?.url ? { id: doc.id, url: doc.url } : null
    cache.set(url, out)
    return out
  }
}

/** Font files the CSS needs (Font Awesome…): saved once under public/elementor/fonts. */
const fontJobs = new Map<string, Promise<string | null>>()
export const saveFont = (url: string) => {
  if (!fontJobs.has(url)) fontJobs.set(url, saveFontOnce(url))
  return fontJobs.get(url)!
}
async function saveFontOnce(url: string): Promise<string | null> {
  fs.mkdirSync(FONT_DIR, { recursive: true })
  const name = url.split('/').pop()!.split('?')[0]
  const file = path.join(FONT_DIR, name)
  if (!fs.existsSync(file)) {
    const res = await politeFetch(url)
    if (!res.ok) return null
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    console.log(`    + font ${name}`)
  }
  return `/elementor/fonts/${name}`
}

/** Class names used by any selector of a CSS text. */
export function cssClassSet(css: string): Set<string> {
  const out = new Set<string>()
  try {
    postcss.parse(css).walkRules((r) => {
      for (const m of r.selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) out.add(m[1])
    })
  } catch {
    /* none */
  }
  return out
}
