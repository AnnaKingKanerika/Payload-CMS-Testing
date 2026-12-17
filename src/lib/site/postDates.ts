import type { Post } from '@/payload-types'

import type { Linker } from './routes'

/**
 * Blog "Last Updated" date (WordPress: ACF substantive_update_date, functions.php 2026-12-01).
 *
 * The date counts only when it is a later calendar day than the publish date and not in the
 * future. When it counts it is the visible "Last Updated" line, the schema's dateModified and the
 * article:modified_time tag; when it does not, the line is hidden and both use the publish date.
 * Days are compared in UTC: the Last Updated date is a day-only value (stored at noon UTC, shown in UTC).
 */
const day = (value?: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : null)

type Dated = Pick<Post, 'publishedAt' | 'createdAt'> & { substantive_update_date?: string | null }

/** The Last Updated date when it counts, else null. */
export function lastUpdated(post: Dated, now = new Date()): string | null {
  const update = day(post.substantive_update_date)
  const published = day(post.publishedAt || post.createdAt)
  if (!update || !published || update <= published || update > now.toISOString().slice(0, 10)) return null
  return post.substantive_update_date ?? null
}

/** The post's "modified" date for search engines: a counting Last Updated date, else the publish date. */
export const blogModified = (post: Dated): string => lastUpdated(post) ?? post.publishedAt ?? post.createdAt

/** The rule covers posts in the Blogs category (WordPress: has_category('blogs')). */
export function inBlogs(post: { categories?: unknown[] | null }, linker: Linker): boolean {
  return (post.categories ?? []).some((c) => {
    const id = typeof c === 'number' ? c : c && typeof c === 'object' ? (c as { id?: number }).id : undefined
    return id !== undefined && linker.categories.get(id)?.slug === 'blogs'
  })
}

/** The modified date search engines get: Blogs follow the Last Updated rule, other posts their last save. */
export const modifiedDate = (post: Dated & Pick<Post, 'updatedAt' | 'categories'>, linker: Linker): string =>
  inBlogs(post, linker) ? blogModified(post) : post.updatedAt
