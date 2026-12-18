/**
 * Page speed for Elementor pages: phones get smaller image files, the hero image loads first, and
 * videos further down the page wait until they come near the screen.
 *
 * - <img src="/api/media/file/x.webp">: a srcset of the copies Media already keeps (300, 768 and
 *   1536 px wide, src/collections/Media.ts imageSizes) next to the original, and sizes that say how
 *   wide the image is drawn, so a phone downloads the 768 px copy, not the 2,560 px original.
 * - CSS background images (Elementor sections): on phones (max 767 px) the 1536 px copy replaces an
 *   original that is wider still. The rule goes right after the original one, so the page's own
 *   phone and tablet rules, which Elementor prints later, still win.
 * - The first section's background image: returned, so the page can ask the browser for it first.
 * - <video autoplay>: every one after the first plays only once it comes near the screen
 *   (data-kc-autoplay, ElementorInteractions deferredVideos), and loads nothing before.
 */

/** What the page needs to know about one file in Media. */
export type ResponsiveFile = {
  width: number
  /** The file and its smaller copies, narrowest first. */
  candidates: { url: string; width: number }[]
}
export type ResponsiveLookup = Map<string, ResponsiveFile>

const FILE_PREFIX = '/api/media/file/'
const MOBILE = '(max-width: 767px)'
const decode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** Media file names used by <img src> in the HTML and url() in the CSS. */
export function mediaFileNames(html: string, css: string): string[] {
  const names = new Set<string>()
  for (const m of html.matchAll(/<img\b[^>]*?\ssrc="\/api\/media\/file\/([^"?#]+)"/g)) names.add(decode(m[1]))
  for (const m of css.matchAll(/url\(\s*["']?\/api\/media\/file\/([^"')?#\s]+)/g)) names.add(decode(m[1]))
  return [...names].filter((n) => !/\.(svg|gif)$/i.test(n))
}

type SizeRow = { url?: string | null; width?: number | null; filename?: string | null } | null | undefined
/** One Media document → its candidates (only copies narrower than the original). */
export function toResponsiveFile(doc: { filename?: string | null; width?: number | null; sizes?: Record<string, SizeRow> | null }): ResponsiveFile | null {
  const width = Number(doc.width) || 0
  if (!doc.filename || !width) return null
  const seen = new Set<number>([width])
  const candidates = [{ url: `${FILE_PREFIX}${encodeURIComponent(doc.filename)}`, width }]
  for (const s of Object.values(doc.sizes ?? {})) {
    const w = Number(s?.width) || 0
    if (!s?.filename || !w || w >= width || seen.has(w)) continue
    seen.add(w)
    candidates.push({ url: `${FILE_PREFIX}${encodeURIComponent(s.filename)}`, width: w })
  }
  if (candidates.length < 2) return null
  return { width, candidates: candidates.sort((a, b) => a.width - b.width) }
}

const srcsetOf = (f: ResponsiveFile) => f.candidates.map((c) => `${c.url} ${c.width}w`).join(', ')

/** srcset + sizes on every Media <img> that has smaller copies and no srcset of its own. */
export function responsiveImages(html: string, files: ResponsiveLookup): string {
  if (!files.size) return html
  return html.replace(/<img\b[^>]*>/g, (tag) => {
    if (/\ssrcset=/.test(tag)) return tag
    const src = tag.match(/\ssrc="\/api\/media\/file\/([^"?#]+)"/)?.[1]
    const file = src ? files.get(decode(src)) : undefined
    if (!file) return tag
    // Drawn at most at its width attribute (Elementor prints the size it shows) and never wider than the
    // screen: a phone takes the smallest copy that is sharp at that width.
    const w = Number(tag.match(/\swidth="(\d+)"/)?.[1]) || 0
    const sizes = w ? `min(${w}px, 100vw)` : '100vw'
    return tag.replace(/<img\b/, `<img srcset="${srcsetOf(file)}" sizes="${sizes}"`)
  })
}

/** Top-level rules of a stylesheet (not inside @media / @supports): their start, end and text. */
function topLevelRules(css: string): { start: number; end: number; selector: string; body: string }[] {
  const out: { start: number; end: number; selector: string; body: string }[] = []
  let depth = 0
  let ruleStart = 0
  let bodyStart = -1
  let inAt = false
  let quote: string | null = null
  for (let i = 0; i < css.length; i++) {
    const ch = css[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      i = end < 0 ? css.length : end + 1
      if (depth === 0) ruleStart = i + 1
    } else if (ch === '{') {
      if (depth === 0) {
        inAt = css.slice(ruleStart, i).trim().startsWith('@')
        bodyStart = i + 1
      }
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0) {
        if (!inAt && bodyStart > 0) out.push({ start: ruleStart, end: i + 1, selector: css.slice(ruleStart, bodyStart - 1).trim(), body: css.slice(bodyStart, i) })
        ruleStart = i + 1
        bodyStart = -1
      }
      if (depth < 0) depth = 0
    } else if (ch === ';' && depth === 0) ruleStart = i + 1
  }
  return out
}

const BG_URL = /background-image\s*:\s*url\(\s*["']?\/api\/media\/file\/([^"')?#\s]+)["']?\s*\)/i
const largeOf = (f: ResponsiveFile) => f.candidates.filter((c) => c.width < f.width).pop() ?? null

/**
 * Phones get the largest smaller copy (1536 px) of section background images wider than that.
 * Returns the new CSS.
 */
export function mobileBackgrounds(css: string, files: ResponsiveLookup): string {
  if (!files.size || !css.includes(FILE_PREFIX)) return css
  let out = ''
  let last = 0
  for (const r of topLevelRules(css)) {
    const name = r.body.match(BG_URL)?.[1]
    const file = name ? files.get(decode(name)) : undefined
    const copy = file ? largeOf(file) : null
    // Only big originals: a phone needs at most ~1,200 px (390 px at 3x).
    if (!file || !copy || copy.width < 1024) continue
    out += css.slice(last, r.end) + `@media ${MOBILE}{${r.selector}{background-image:url("${copy.url}")}}`
    last = r.end
  }
  return out + css.slice(last)
}

/**
 * The background image of the page's first section (its first few Elementor elements), for desktop
 * and for phones (the page's own phone rule, or the copy mobileBackgrounds gives phones).
 */
export function heroBackground(html: string, css: string, files: ResponsiveLookup): { desktop?: string; mobile?: string } | null {
  const ids = [...html.slice(0, 6000).matchAll(/data-id="([0-9a-f]{6,8})"/g)].slice(0, 4).map((m) => m[1])
  if (!ids.length) return null
  for (const id of ids) {
    const hook = `.elementor-element-${id}`
    let desktop: string | undefined
    for (const r of topLevelRules(css)) {
      if (!r.selector.includes(hook) || /:hover|::?before|::?after/.test(r.selector)) continue
      const name = r.body.match(BG_URL)?.[1]
      if (name) desktop = decode(name)
    }
    if (!desktop) continue
    // A phone rule of the page's own: inside @media (max-width: 767px).
    let mobile: string | undefined
    const mobileBlock = new RegExp(`@media\\s*\\(max-width:\\s*767px\\)\\s*\\{[^@]*?${hook.replace(/[.]/g, '\\.')}[^{]*\\{[^}]*?background-image\\s*:\\s*url\\(\\s*["']?/api/media/file/([^"')?#\\s]+)`, 'i')
    const own = css.match(mobileBlock)?.[1]
    const file = files.get(desktop)
    const copy = file ? largeOf(file) : null
    if (own) mobile = `${FILE_PREFIX}${encodeURIComponent(decode(own))}`
    else if (file && copy && copy.width >= 1024) mobile = copy.url
    const d = `${FILE_PREFIX}${encodeURIComponent(desktop)}`
    return { desktop: d, mobile: mobile ?? d }
  }
  return null
}

/** Every <video autoplay> after the first waits for the screen. `first` says whether one autoplay video was already seen. */
export function deferVideos(html: string, state: { seenFirst: boolean }): string {
  if (!html.includes('<video')) return html
  return html.replace(/<video\b[^>]*>/g, (tag) => {
    if (!/\sautoplay(?:=""|="autoplay")?(?=[\s>])/i.test(tag)) return tag
    if (!state.seenFirst) {
      state.seenFirst = true
      return tag
    }
    return tag
      .replace(/\sautoplay(?:=""|="autoplay")?(?=[\s>])/i, ' data-kc-autoplay')
      .replace(/\spreload="[^"]*"/i, '')
      .replace(/<video\b/, '<video preload="none"')
  })
}
