/**
 * Carries WordPress's SEO link attributes (rel="nofollow" / "sponsored" / "ugc") onto the
 * converted Lexical link nodes as fields.rel, matching links by address.
 * Payload's HTML -> Lexical converter keeps only the address and "new tab".
 */
const SEO = ['nofollow', 'sponsored', 'ugc'] as const

/** Comparable form of an address: same-site links without domain, no trailing slash, &amp; decoded. */
export const normHref = (h: string) =>
  h
    .trim()
    .replace(/&amp;/g, '&')
    .replace(/^https?:\/\/(www\.)?kanerika\.com/i, '')
    .replace(/\/(?=$|[?#])/, '')
    .toLowerCase()

/** address -> SEO rel values, for every <a> in the HTML that has any. */
export function seoRelByHref(html: string): Map<string, string[]> {
  const out = new Map<string, string[]>()
  for (const [tag] of html.matchAll(/<a\b[^>]*>/gi)) {
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1]
    const rel = (tag.match(/\brel\s*=\s*["']([^"']*)["']/i)?.[1] ?? '').toLowerCase().split(/\s+/)
    const seo = SEO.filter((v) => rel.includes(v))
    if (href && seo.length) out.set(normHref(href), seo)
  }
  return out
}

type Node = { type?: string; fields?: Record<string, unknown>; children?: Node[] }

/**
 * Sets fields.rel on link/autolink nodes whose address has SEO rel values in the map.
 * Returns the number of links changed (already-equal links are not counted).
 */
export function applyLinkRel(nodes: Node[] | undefined, rels: Map<string, string[]>): number {
  if (!nodes || !rels.size) return 0
  let n = 0
  for (const node of nodes) {
    if ((node.type === 'link' || node.type === 'autolink') && typeof node.fields?.url === 'string') {
      const want = rels.get(normHref(node.fields.url))
      const have = Array.isArray(node.fields.rel) ? (node.fields.rel as string[]) : []
      if (want && want.join() !== have.join()) {
        node.fields.rel = [...want]
        n++
      }
    }
    n += applyLinkRel(node.children, rels)
  }
  return n
}
