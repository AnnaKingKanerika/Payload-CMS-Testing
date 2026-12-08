/**
 * Shared by the WordPress content importers (import-blog-posts.ts, import-content-types.ts):
 * files into Media (GET, 3 s apart, by file name: never twice) and the Gutenberg converter with
 * kanerika.com uploads swapped for their Media copies and site links made relative.
 */
import { convertHTMLToLexical } from '@payloadcms/richtext-lexical'
import { applyLinkRel, seoRelByHref } from './link-rel'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import type { Payload } from 'payload'

import type { Converter, LNode } from './gutenberg'

const PAUSE_MS = 3000
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS import)' }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const fileName = (url: string) => decodeURIComponent(url.split('?')[0].split('/').pop() ?? '')
export const UPLOAD = /https?:\/\/(?:www\.)?kanerika\.com\/wp-content\/uploads\/[^"'\s)<>]+?\.(?:png|jpe?g|gif|webp|svg|avif)/gi

/** Links to kanerika.com pages become relative (/blogs/…/): right on the test site and after go-live. */
export const relativeLinks = (s: string) =>
  s
    .replace(/\b(href|src)=(["'])https?:\/\/(?:www\.)?kanerika\.com(?!\/wp-content)\/?/gi, '$1=$2/')
    .replace(/^https?:\/\/(?:www\.)?kanerika\.com(?!\/wp-content)\/?/i, '/')

type Created = { media: number[] }
type Opts = {
  write: boolean
  /** Log of what this import created (media IDs are appended and saved after each file). */
  created: Created
  createdFile: string
  editorConfig: Parameters<typeof convertHTMLToLexical>[0]['editorConfig']
  reusable?: (ref: number) => number | undefined
  note?: (kind: string) => void
}

export async function importKit(payload: Payload, opts: Opts) {
  const docs = (await payload.find({ collection: 'media', pagination: false, depth: 0, overrideAccess: true, select: { filename: true, url: true } })).docs as unknown as {
    id: number
    filename: string
    url: string
  }[]
  const media = new Map(docs.map((m) => [m.filename, { id: m.id, url: m.url }]))
  const toDownload = new Set<string>()
  const rejected: string[] = []
  let downloads = 0

  /** The Media copy of a kanerika.com file, downloaded once (dry run: only counted). */
  async function ensureMedia(url: string, alt: string): Promise<{ id: number; url: string } | undefined> {
    const name = fileName(url)
    const have = media.get(name)
    if (have) return have
    if (!opts.write) {
      toDownload.add(url)
      return undefined
    }
    if (downloads++) await sleep(PAUSE_MS)
    const res = await fetch(url, { method: 'GET', headers: UA }).catch(() => null)
    if (!res?.ok) {
      console.log(`    could not download ${url} (${res?.status ?? 'network'})`)
      rejected.push(`${url}: download ${res?.status ?? 'network'}`)
      return undefined
    }
    let data = Buffer.from(await res.arrayBuffer())
    const mimetype = res.headers.get('content-type')?.split(';')[0] || 'application/octet-stream'
    // Diagram SVGs (Napkin "visual-selection") @import a Google font. Browsers never load it for an
    // SVG shown as an image, and Payload refuses SVGs with @import: the line is removed.
    if (/\.svg$/i.test(name)) data = Buffer.from(data.toString('utf8').replace(/@import\s+url\([^)]*\)\s*;?/gi, ''))
    const doc = (await payload
      .create({
        collection: 'media',
        data: { alt: alt || name, title: alt || name } as never,
        file: { data, mimetype, name, size: data.length },
        overrideAccess: true,
      })
      .catch((e: Error) => {
        console.log(`    could not save ${name}: ${e.message} (the file is left out)`)
        rejected.push(`${url}: ${e.message}`)
        return null
      })) as unknown as { id: number; url: string; filename: string } | null
    if (!doc) return undefined
    opts.created.media.push(doc.id)
    fs.writeFileSync(opts.createdFile, JSON.stringify(opts.created, null, 1))
    media.set(doc.filename, { id: doc.id, url: doc.url })
    if (doc.filename !== name) media.set(name, { id: doc.id, url: doc.url })
    return { id: doc.id, url: doc.url }
  }

  /**
   * A converter for one piece of WordPress content: copies its uploads into Media first. editorConfig:
   * the target field's editor (default: the one given to importKit).
   */
  async function converterFor(raw: string, editorConfig = opts.editorConfig): Promise<Converter> {
    const urlMap = new Map<string, { id: number; url: string }>()
    for (const u of new Set(raw.match(UPLOAD) ?? [])) {
      const m = await ensureMedia(u, '')
      if (m) urlMap.set(u, m)
    }
    const byCmsUrl = new Map([...urlMap.values()].map((m) => [m.url, m.id]))
    const swap = (html: string) => {
      let s = html
      for (const [u, m] of urlMap) s = s.split(u).join(m.url)
      return relativeLinks(s)
    }
    const linkUploads = (nodes: LNode[]): LNode[] =>
      nodes.flatMap((node) => {
        if (node.type === 'upload' && node.pending) {
          const src = (node.pending as { src?: string }).src ?? ''
          const id = byCmsUrl.get(src) ?? byCmsUrl.get(decodeURI(src))
          if (!id) return []
          const { pending: _p, ...rest } = node
          return [{ ...rest, fields: {}, relationTo: 'media', value: id }]
        }
        const children = node.children ? linkUploads(node.children) : undefined
        if (node.type === 'paragraph' && children?.length === 1 && children[0].type === 'upload') return children
        return [children ? { ...node, children } : node]
      })
    return {
      // A link without an address (e.g. WordPress's <a role="button"> of a button left unlinked) is
      // kept as its text: the editor refuses links with an empty URL.
      lexical: (html) => {
        const nodes = linkUploads(
          (convertHTMLToLexical({ editorConfig, html: html.replace(/<a\b(?![^>]*\bhref="[^"\s]+")[^>]*>([\s\S]*?)<\/a>/gi, '$1'), JSDOM }).root
            .children ?? []) as unknown as LNode[],
        )
        // Keep WordPress's nofollow / sponsored / ugc (the converter drops rel="").
        applyLinkRel(nodes as never, seoRelByHref(html))
        return nodes
      },
      swap,
      mediaId: (u) => urlMap.get(u)?.id,
      reusable: (ref) => opts.reusable?.(ref),
      note: (k) => opts.note?.(k),
    }
  }

  return { ensureMedia, converterFor, toDownload, rejected }
}
