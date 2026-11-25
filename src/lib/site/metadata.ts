import type { Metadata } from 'next'

import type { Media } from '@/payload-types'

import type { Archive } from './data'
import { docPath, type Linker } from './routes'

type SEODoc = {
  title?: string | null
  excerpt?: string | null
  featuredImage?: number | Media | null
  meta?: {
    title?: string | null
    description?: string | null
    image?: number | Media | null
    canonical?: string | null
    robots?: { noindex?: boolean | null; nofollow?: boolean | null }
    og?: { title?: string | null; description?: string | null }
  } | null
}

const imageURL = (m: number | Media | null | undefined) =>
  m && typeof m === 'object' ? (m.sizes?.large?.url ?? m.url ?? undefined) : undefined

/** Next.js metadata from the SEO tab (Yoast fields), with sensible fallbacks. */
export function seoMetadata(
  linker: Linker,
  collection: string,
  doc: SEODoc & Record<string, unknown>,
  preview: boolean,
): Metadata {
  const meta = doc.meta ?? {}
  const title = meta.title || (doc.title ? `${doc.title} | Kanerika` : 'Kanerika')
  const description = meta.description || doc.excerpt || undefined
  const image = imageURL(meta.image) ?? imageURL(doc.featuredImage)
  const path = docPath(linker, collection, doc as Parameters<typeof docPath>[2])
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: meta.canonical || path },
    robots: preview
      ? { index: false, follow: false }
      : { index: !meta.robots?.noindex, follow: !meta.robots?.nofollow },
    openGraph: {
      title: meta.og?.title || title,
      description: meta.og?.description || description,
      url: path,
      siteName: 'Kanerika',
      type: collection === 'posts' ? 'article' : 'website',
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: 'summary_large_image', site: '@kanerikaSoft' },
  }
}

/** Category and tag archives: title and description from the term. */
export function archiveMetadata(archive: Archive): Metadata {
  const suffix = archive.page > 1 ? ` - Page ${archive.page}` : ''
  const path = archive.page > 1 ? `${archive.basePath}page/${archive.page}/` : archive.basePath
  return {
    title: { absolute: `${archive.term.name}${suffix} | Kanerika` },
    description: archive.term.description || undefined,
    alternates: { canonical: path },
    openGraph: { title: archive.term.name, url: path, siteName: 'Kanerika', type: 'website' },
  }
}
