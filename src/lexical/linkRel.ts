/**
 * SEO link relationship of a rich-text link (WordPress's "nofollow" / "sponsored" / "ugc" checkboxes).
 * Stored on the link node as fields.rel (array); none set = an ordinary followed link.
 */
export const LINK_REL_OPTIONS = [
  { label: 'nofollow (do not pass ranking)', value: 'nofollow' },
  { label: 'sponsored (paid / affiliate link)', value: 'sponsored' },
  { label: 'ugc (user-generated content)', value: 'ugc' },
] as const

const ALLOWED = new Set<string>(LINK_REL_OPTIONS.map((o) => o.value))

/** The rel="" value for a link node's fields: noopener noreferrer for a new tab, plus the SEO values. */
export function linkRel(fields: { newTab?: boolean | null; rel?: unknown } | undefined): string | undefined {
  const seo = Array.isArray(fields?.rel) ? fields.rel.filter((v): v is string => typeof v === 'string' && ALLOWED.has(v)) : []
  const parts = [...(fields?.newTab ? ['noopener', 'noreferrer'] : []), ...seo]
  return parts.length ? parts.join(' ') : undefined
}
