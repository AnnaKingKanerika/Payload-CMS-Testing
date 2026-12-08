/**
 * Schema code typed in the CMS (Tools → Payload SEO → Schema, and each page's SEO box): JSON-LD
 * pasted as it comes from a schema generator. Accepted forms:
 *   - one or more <script type="application/ld+json">…</script> blocks
 *   - plain JSON: one object, an array, or several objects one after another
 * Each block is checked as JSON when saved, and written out on the page as its own JSON-LD script.
 */

/** The JSON texts inside the code: the script blocks' contents, or the whole code. */
const sources = (code: string): string[] => {
  const scripts = [...code.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim())
  return scripts.length ? scripts : [code.replace(/<\/?script\b[^>]*>/gi, '').trim()]
}

/** Splits "{…} {…}" into the separate top-level JSON values (strings and escapes respected). */
const splitTopLevel = (text: string): string[] => {
  const out: string[] = []
  let depth = 0
  let start = -1
  let inString = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      if (c === '\\') i++
      else if (c === '"') inString = false
      continue
    }
    if (c === '"') inString = true
    else if (c === '{' || c === '[') {
      if (depth === 0) start = i
      depth++
    } else if (c === '}' || c === ']') {
      depth--
      if (depth === 0 && start >= 0) {
        out.push(text.slice(start, i + 1))
        start = -1
      }
    }
  }
  return out
}

export type SchemaCodeResult = { blocks: unknown[]; error?: string }

/** The JSON-LD blocks of the code, or the first problem found. */
export function parseSchemaCode(code: string | null | undefined): SchemaCodeResult {
  const blocks: unknown[] = []
  if (!code?.trim()) return { blocks }
  for (const [n, src] of sources(code).entries()) {
    if (!src) continue
    const parts = splitTopLevel(src)
    if (!parts.length) return { blocks, error: `Block ${n + 1} is not JSON: it should start with { or [.` }
    for (const part of parts) {
      try {
        const value = JSON.parse(part)
        if (Array.isArray(value)) blocks.push(...value)
        else blocks.push(value)
      } catch (e) {
        return { blocks, error: `Block ${n + 1} is not valid JSON: ${e instanceof Error ? e.message : String(e)}` }
      }
    }
  }
  return { blocks }
}

/**
 * Placeholders a schema can use, filled in with each page's own values, e.g.
 *   "name": "{{title}}", "url": "{{url}}"
 * Write them inside quotes; the values are made safe for JSON.
 */
export const SCHEMA_TOKENS = ['title', 'url', 'description', 'image', 'site_name', 'site_url', 'date_published', 'date_modified', 'author'] as const
export type SchemaTokens = Partial<Record<(typeof SCHEMA_TOKENS)[number], string | null | undefined>>

const TOKEN = /\{\{\s*([a-z_]+)\s*\}\}/g

/** The code with {{placeholders}} replaced (unknown or empty ones become ""). */
export const fillSchemaTokens = (code: string, values: SchemaTokens): string =>
  code.replace(TOKEN, (_, name: string) => JSON.stringify(String((values as Record<string, unknown>)[name] ?? '')).slice(1, -1))

/** Payload validate function for a schema code field. */
export const validateSchemaCode = (value: unknown): string | true => {
  if (typeof value !== 'string' || !value.trim()) return true
  const unknown = [...value.matchAll(TOKEN)].map((m) => m[1]).find((n) => !(SCHEMA_TOKENS as readonly string[]).includes(n))
  if (unknown) return `Unknown placeholder {{${unknown}}}. Use: ${SCHEMA_TOKENS.map((t) => `{{${t}}}`).join(', ')}.`
  const { error } = parseSchemaCode(fillSchemaTokens(value, {}))
  return error ?? true
}

/** True when any block (or graph item) has the given @type, e.g. "Organization". */
export const hasSchemaType = (blocks: unknown[], type: string): boolean => {
  const walk = (v: unknown): boolean => {
    if (Array.isArray(v)) return v.some(walk)
    if (!v || typeof v !== 'object') return false
    const o = v as Record<string, unknown>
    const t = o['@type']
    if (t === type || (Array.isArray(t) && t.includes(type))) return true
    return Array.isArray(o['@graph']) ? walk(o['@graph']) : false
  }
  return walk(blocks)
}

/** Keys whose values are addresses in schema.org markup. */
const URL_KEYS = new Set(['@id', 'url', 'item', 'logo', 'image', 'contentUrl', 'thumbnailUrl', 'embedUrl', 'sameAs', 'hasMap', 'mainEntityOfPage', 'urlTemplate', 'target', 'downloadUrl', 'installUrl', 'screenshot'])

/**
 * Site addresses written as "/path" (page content has its links made relative so it works on any
 * domain: scripts/golive/relative-links.ts) become full URLs on the site's own domain, as search
 * engines expect in structured data. Other values are left as they are.
 */
export function absoluteSchemaUrls<T>(value: T, toAbsolute: (path: string) => string, key = ''): T {
  if (typeof value === 'string') return (URL_KEYS.has(key) && value.startsWith('/') && !value.startsWith('//') ? toAbsolute(value) : value) as T
  if (Array.isArray(value)) return value.map((v) => absoluteSchemaUrls(v, toAbsolute, key)) as T
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, absoluteSchemaUrls(v, toAbsolute, k)])) as T
  return value
}

/** The same for JSON-LD script tags inside HTML (Elementor HTML blocks). Unreadable JSON is left as it is. */
export const absoluteSchemaUrlsInHtml = (html: string, toAbsolute: (path: string) => string): string =>
  html.includes('application/ld+json')
    ? html.replace(/(<script\b[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)/gi, (whole, open: string, body: string, close: string) => {
        try {
          return `${open}${JSON.stringify(absoluteSchemaUrls(JSON.parse(body), toAbsolute)).replace(/</g, '\u003c')}${close}`
        } catch {
          return whole
        }
      })
    : html
