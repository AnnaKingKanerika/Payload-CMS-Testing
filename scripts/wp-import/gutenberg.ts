/**
 * WordPress block-editor (Gutenberg) content -> the Posts editor's Lexical content.
 *
 * Text blocks (paragraphs, headings, lists, tables, images, quotes…) go through Payload's HTML
 * converter, as before. Blocks the editor has its own block for become that block, so the post
 * keeps its look and stays editable:
 *   embed (YouTube / X / others)       -> YouTube Embed / X Embed / Embed
 *   html "cta-block cta-tldr"          -> Callout (TL;DR)
 *   html "cta-block cta-service" etc.  -> CTA Card (colour presets made from these boxes)
 *   other html                         -> Custom HTML, exactly as written
 *   cover                              -> Cover
 *   block (WordPress reusable block)   -> Reusable block (Reuse Templates, one copy for every post)
 *   spacer / code                      -> Spacer / Code
 *   shortcode [blog_faq]               -> dropped (the FAQ comes from the post's FAQ Data)
 * Classic-editor content (no block markup) is turned into paragraphs as WordPress's wpautop does.
 */
import crypto from 'node:crypto'

export type WPBlock = { name: string; attrs: Record<string, unknown>; html: string; inner: WPBlock[] }
export type LNode = { type?: string; children?: LNode[]; [k: string]: unknown }

const TOKEN = /<!--\s+(\/)?wp:([a-z][a-z0-9_-]*\/)?([a-z][a-z0-9_-]*)\s+(\{[\s\S]*?\}\s+)?(\/)?-->/g

/** The block tree of a post's raw content. Text outside any block becomes a "freeform" block. */
export function parseBlocks(src: string): WPBlock[] {
  const root: WPBlock = { name: 'root', attrs: {}, html: src, inner: [] }
  const stack: { block: WPBlock; start: number }[] = [{ block: root, start: 0 }]
  let last = 0
  const free = (text: string) => {
    if (text.trim()) stack[stack.length - 1].block.inner.push({ name: 'freeform', attrs: {}, html: text, inner: [] })
  }
  for (const m of src.matchAll(TOKEN)) {
    const [all, closing, ns, nm, json, selfClose] = m
    const name = (ns ?? '') + nm
    if (stack.length === 1) free(src.slice(last, m.index))
    last = m.index! + all.length
    if (closing) {
      const at = stack.map((s) => s.block.name).lastIndexOf(name)
      if (at < 1) continue
      while (stack.length > at + 1) stack.pop()
      const top = stack.pop()!
      top.block.html = src.slice(top.start, m.index)
      continue
    }
    let attrs: Record<string, unknown> = {}
    try {
      attrs = json ? JSON.parse(json) : {}
    } catch {
      attrs = {}
    }
    const block: WPBlock = { name, attrs, html: '', inner: [] }
    stack[stack.length - 1].block.inner.push(block)
    if (!selfClose) stack.push({ block, start: last })
  }
  if (stack.length === 1) free(src.slice(last))
  return root.inner
}

const BLOCK = 'h[1-6]|p|ul|ol|li|table|thead|tbody|tr|td|th|blockquote|figure|figcaption|div|pre|hr|iframe|section|dl|dd|dt|address|form'
/** WordPress's wpautop for classic-editor text: blank-line separated text becomes paragraphs. */
export function autop(html: string): string {
  if (!html.trim()) return html
  const spaced = html
    .replace(/\r\n?/g, '\n')
    .replace(new RegExp(`(<(?:${BLOCK})[\\s/>])`, 'gi'), '\n\n$1')
    .replace(new RegExp(`(</(?:${BLOCK})>)`, 'gi'), '$1\n\n')
  return spaced
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => (new RegExp(`^</?(?:${BLOCK})[\\s/>]`, 'i').test(c) ? c : `<p>${c.replace(/\n/g, '<br />')}</p>`))
    .join('\n')
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#039': "'" }
export const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+|#039);/gi, (all, n) => ENTITIES[n.toLowerCase()] ?? all)
const text = (html: string) => decode(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()

const objectId = () => crypto.randomBytes(12).toString('hex')
export const blockNode = (blockType: string, fields: Record<string, unknown>): LNode => ({
  type: 'block',
  version: 2,
  format: '',
  fields: { id: objectId(), blockName: '', blockType, ...fields },
})
export const rootOf = (children: LNode[]) => ({ root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children } })

export type Converter = {
  /** HTML (text blocks) -> Lexical nodes, images linked to Media. */
  lexical: (html: string) => LNode[]
  /** kanerika.com links -> the site's; upload addresses -> the Media copy's address. */
  swap: (html: string) => string
  /** Media id of a WordPress upload address (cover backgrounds). */
  mediaId: (url: string) => number | undefined
  /** Reuse Template id of a WordPress reusable block. */
  reusable: (ref: number) => number | undefined
  /** Counts what was converted to what (dry-run report). */
  note: (what: string) => void
}

const PLAIN = new Set([
  'paragraph', 'heading', 'list', 'list-item', 'table', 'image', 'quote', 'separator', 'preformatted', 'pullquote',
  'verse', 'media-text', 'details', 'buttons', 'button', 'gallery', 'freeform',
])
const FLATTEN = new Set(['group', 'columns', 'column', 'row', 'stack'])
const CTA_PRESETS: Record<string, [color: string, icon: string]> = {
  'cta-service': ['purple', 'gear'],
  'cta-checklist': ['brown', 'check'],
  'cta-datasheet': ['slate', 'document'],
  'cta-casestudy': ['blue', 'chart'],
  'cta-demo': ['navy', 'calendar'],
}

/** A WordPress "cta-block" box written as custom HTML -> Callout / CTA Card, or null (stays HTML). */
function ctaBox(html: string, cv: Converter): LNode | null {
  const paras = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => m[1]).filter((p) => text(p))
  // TL;DR boxes come under several names (cta-tldr, kanerika-tldr, tldr-block, unnamed): the first line says "TL;DR".
  const tldr = /^\s*<(figure|div|aside)\b/i.test(html) && paras.length > 1 && /^tl;?dr:?$/i.test(text(paras[0]))
  const kind = tldr ? 'cta-tldr' : html.match(/^\s*<figure class="cta-block (cta-[a-z-]+)/)?.[1]
  if (!kind) return null
  if (kind === 'cta-tldr') {
    if (!paras.length) return null
    const body = paras
      .slice(1)
      .map((p) => `<p>${p}</p>`)
      .join('')
    return blockNode('callout', { label: text(paras[0]), color: 'amber', content: rootOf(cv.lexical(cv.swap(body))) })
  }
  const preset = CTA_PRESETS[kind]
  if (!preset) return null
  return ctaCardFields(html, paras, cv, preset, kind.slice(4))
}

/**
 * The CTA card of a WordPress box. The button is the box's own link (the last one outside its
 * paragraphs); links inside the text stay in the text as <a href> (the card renders them).
 * A paragraph that holds nothing but a link is that button, not text.
 */
export function ctaCardFields(html: string, paras: string[], cv: Pick<Converter, 'swap'>, preset: [string, string], style?: string): LNode | null {
  const outside = [...html.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, '').matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
  const onlyLink = (p: string) => /^\s*<a\b[^>]*>[\s\S]*?<\/a>\s*$/i.test(p)
  const link = outside.at(-1) ?? [...paras.filter(onlyLink).join('').matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].at(-1)
  const body = paras.filter((p) => !onlyLink(p))
  if (body.length < 2 || !link) return null
  const linkText = (p: string) =>
    text(p.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (_m, attrs: string, inner: string) => `\u0001${attrs}\u0002${inner}\u0003`))
      .replace(/\u0001([^\u0002]*)\u0002([^\u0003]*)\u0003/g, (_m, attrs: string, inner: string) => {
        const href = attrs.match(/href="([^"]+)"/i)?.[1]
        if (!href) return inner
        const target = /target="_blank"/i.test(attrs) ? ' target="_blank"' : ''
        const seo = (attrs.match(/rel="([^"]*)"/i)?.[1] ?? '').split(/\s+/).filter((r) => ['nofollow', 'sponsored', 'ugc'].includes(r))
        return `<a href="${cv.swap(decode(href))}"${target}${seo.length ? ` rel="${seo.join(' ')}"` : ''}>${inner}</a>`
      })
  return blockNode('cta', {
    // The card's style (casestudy, checklist, …): without it the field's default "service" would show every box as a service box.
    ...(style ? { style } : {}),
    color: preset[0],
    icon: preset[1],
    eyebrow: text(body[0]),
    title: text(body[1]),
    description: body.slice(2).map(linkText).join(' ') || undefined,
    buttonLabel: text(link[2]).replace(/\s*(→|&#x2192;)\s*$/, ''),
    buttonUrl: cv.swap(decode(link[1])),
    newTab: /target="_blank"/i.test(link[0]),
  })
}

const POSITION: Record<string, string> = { left: 'left', right: 'right', center: 'center' }

function cover(b: WPBlock, cv: Converter): LNode {
  const a = b.attrs as { url?: string; dimRatio?: number; customOverlayColor?: string; minHeight?: number; contentPosition?: string }
  const [vertical, horizontal] = (a.contentPosition ?? 'center center').split(' ')
  const image = a.url ? cv.mediaId(a.url) : undefined
  const textColor = b.html.match(/style="[^"]*?(?:^|;|")\s*color:\s*(#[0-9a-f]{3,8})/i)?.[1]
  return blockNode('cover', {
    image,
    backgroundColor: image ? undefined : a.customOverlayColor,
    overlayColor: image ? a.customOverlayColor : undefined,
    overlayOpacity: image ? (a.dimRatio ?? 50) : 100,
    minHeight: a.minHeight ? Math.max(120, Math.min(1200, Math.round(a.minHeight))) : 400,
    contentPosition: POSITION[horizontal ?? 'center'] ?? 'center',
    verticalAlign: vertical === 'top' ? 'top' : vertical === 'bottom' ? 'bottom' : 'center',
    textColor,
    content: rootOf(convertBlocks(b.inner, cv)),
  })
}

/** Converts a list of blocks; consecutive text blocks are converted together. */
export function convertBlocks(blocks: WPBlock[], cv: Converter): LNode[] {
  const out: LNode[] = []
  let buffer = ''
  const flush = () => {
    if (buffer.trim()) out.push(...cv.lexical(cv.swap(buffer)))
    buffer = ''
  }
  const emit = (node: LNode | null) => {
    if (!node) return
    flush()
    out.push(node)
  }
  for (const b of blocks) {
    if (b.name === 'freeform') {
      // Classic-editor text can hold the same styled boxes as html blocks (TL;DR, CTA cards…):
      // each <figure> with a class or inline style is handled as an html block, the rest as text.
      const parts = b.html.split(/(<figure\b[^>]*(?:class|style)="[^"]*"[^>]*>[\s\S]*?<\/figure>)/i)
      for (const [i, part] of parts.entries()) {
        // Figures holding only an image (and a caption) stay ordinary images (Media, editable).
        const imageOnly = /<img\b/i.test(part) && !/<(p|svg|table|iframe|div|blockquote|ul|ol|h[1-6])\b/i.test(part)
        if (i % 2 === 1 && !imageOnly && !/^<figure\b[^>]*class="[^"]*\bwp-block-(image|table|embed)\b/i.test(part)) {
          flush()
          out.push(...convertBlocks([{ name: 'html', attrs: {}, html: part, inner: [] }], cv))
        } else if (part.trim()) {
          cv.note('text (classic)')
          buffer += autop(part)
        }
      }
      continue
    }
    if (PLAIN.has(b.name)) {
      cv.note('text')
      buffer += b.html
      continue
    }
    if (FLATTEN.has(b.name)) {
      cv.note(`${b.name} (unwrapped)`)
      flush()
      out.push(...convertBlocks(b.inner, cv))
      continue
    }
    switch (b.name) {
      case 'embed': {
        const url = String(b.attrs.url ?? b.html.match(/https?:\/\/[^\s<"]+/)?.[0] ?? '')
        const caption = text(b.html.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '') || undefined
        const provider = String(b.attrs.providerNameSlug ?? '')
        if (!url) {
          cv.note('embed without address (dropped)')
          break
        }
        cv.note(`embed ${provider || 'other'}`)
        emit(
          provider === 'youtube' || /youtu\.?be/.test(url)
            ? blockNode('youtubeEmbed', { url, caption })
            : provider === 'twitter' || /(twitter|x)\.com\//.test(url)
              ? blockNode('xEmbed', { url, caption })
              : blockNode('embed', { url: cv.swap(url), aspect: 'auto', caption }),
        )
        break
      }
      case 'html': {
        const html = b.html.trim()
        const box = ctaBox(html, cv)
        const kind = html.match(/^<figure class="cta-block (cta-[a-z-]+)/)?.[1]
        const made = (box?.fields as { blockType?: string } | undefined)?.blockType
        cv.note(box ? `html ${kind ?? 'tl;dr box'} -> ${made}` : `html ${kind ?? 'other'} -> customHtml`)
        if (/<script\b/i.test(html)) cv.note('html with <script> (scripts stay off)')
        emit(box ?? blockNode('customHtml', { html: cv.swap(html), allowScripts: false }))
        break
      }
      case 'cover':
        cv.note('cover')
        emit(cover(b, cv))
        break
      case 'block': {
        const ref = Number(b.attrs.ref)
        const id = cv.reusable(ref)
        cv.note(id ? `reusable block ${ref}` : `reusable block ${ref} (no Reuse Template yet)`)
        if (id) emit(blockNode('reusable', { template: id }))
        break
      }
      case 'spacer': {
        cv.note('spacer')
        const h = parseInt(String(b.attrs.height ?? '100'), 10)
        emit(blockNode('spacer', { height: Number.isFinite(h) ? Math.min(400, h) : 100 }))
        break
      }
      case 'code': {
        cv.note('code')
        const code = decode((b.html.match(/<code[^>]*>([\s\S]*?)<\/code>/i)?.[1] ?? text(b.html)).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
        emit(blockNode('code', { language: 'text', code }))
        break
      }
      case 'shortcode': {
        const sc = text(b.html)
        if (!sc || /^\[blog_faq\b[^\]]*\]$/i.test(sc)) cv.note('shortcode [blog_faq] (FAQ Data shows it)')
        else {
          cv.note(`shortcode ${sc.slice(0, 30)} (kept as text)`)
          buffer += `<p>${b.html}</p>`
        }
        break
      }
      case 'video':
        cv.note('video -> customHtml')
        emit(blockNode('customHtml', { html: cv.swap(b.html.trim()), allowScripts: false }))
        break
      default:
        cv.note(`other: ${b.name} (as text)`)
        buffer += b.html
    }
  }
  flush()
  return out
}
