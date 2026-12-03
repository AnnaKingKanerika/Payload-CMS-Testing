import React from 'react'

import { jsonLd } from '@/blocks/faq/schema'
import type { Media, Post, User } from '@/payload-types'
import { isSchemaType } from '@/lib/site/schemaTypes'
import { absoluteUrl } from '@/lib/site/siteUrl'

/**
 * Article structured data (JSON-LD) of a post: the type chosen in its SEO box ("Schema Article
 * Type", default BlogPosting; "WebPage" = none), headline, description, image, published and
 * modified dates, author and publisher, and the page's own URL.
 */
export function ArticleSchema({ post, path, siteName, modified }: { post: Post; path: string; siteName: string; modified: string }) {
  const meta = (post.meta ?? {}) as { title?: string | null; description?: string | null; image?: number | Media | null; schemaType?: string | null }
  const type = isSchemaType(meta.schemaType) ? meta.schemaType : 'BlogPosting'
  if (type === 'WebPage') return null

  const url = absoluteUrl(path)
  const imageOf = (m: unknown) => (m && typeof m === 'object' ? ((m as Media).sizes?.large?.url ?? (m as Media).url ?? null) : null)
  const image = imageOf(meta.image) ?? imageOf(post.featuredImage)
  const author = post.author && typeof post.author === 'object' ? (post.author as User) : null
  const data = {
    '@context': 'https://schema.org',
    '@type': type,
    headline: (post.title || meta.title || '').slice(0, 110),
    description: meta.description || (typeof post.excerpt === 'string' ? post.excerpt : undefined) || undefined,
    image: image ? [absoluteUrl(image)] : undefined,
    datePublished: post.publishedAt || post.createdAt,
    // Blogs: the Last Updated rule (src/lib/site/postDates.ts); other posts: their last save.
    dateModified: modified,
    author: author?.name ? { '@type': 'Person', name: author.name } : { '@type': 'Organization', name: siteName },
    publisher: { '@type': 'Organization', name: siteName, logo: { '@type': 'ImageObject', url: absoluteUrl('/brand/kanerika-logo.svg') } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
  }
  return <script dangerouslySetInnerHTML={{ __html: jsonLd(data) }} type="application/ld+json" />
}
