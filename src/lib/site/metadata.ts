import type { Metadata } from 'next'

import type { Media } from '@/payload-types'

import type { Archive, AuthorArchive } from './data'
import { docPath, type Linker } from './routes'
import { modifiedDate } from './postDates'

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

/** Site-wide SEO defaults (Tools → Payload SEO), loaded by getSeoSettings. */
export type SiteSeo = {
  siteName: string
  separator: string
  /** Settings → General: tagline, site language (e.g. "en-US") and Site Icon address. */
  tagline: string | null
  language: string
  siteIcon: string | null
  twitterHandle: string
  defaultDescription: string | null
  defaultImage: string | null
  noindexSite: boolean
  /** Company profile addresses (Social Profiles tab). */
  profiles: string[]
  /** Organization + WebSite JSON-LD on every page (Schema tab). */
  autoSchema: boolean
  /** Site-wide schema code (Schema tab), as typed. */
  siteSchema: string | null
  /** More schemas (Schema tab): switched on, with their conditions. */
  schemaRules: { name: string; code: string; contentTypes: string[]; includePaths: string | null; excludePaths: string | null }[]
  /** robots.txt rules (Robots.txt tab); empty: the default rules. */
  robotsTxt: string | null
  /** llms.txt text (llms.txt tab); empty: the default text. */
  llmsTxt: string | null
  /** Webmaster Tools verification codes. */
  verification: Record<'google' | 'bing' | 'pinterest' | 'yandex' | 'baidu' | 'facebook', string | null>
}

/** "Title | Kanerika", with the site name and separator from the SEO Settings. */
export const withSiteName = (title: string | null | undefined, seo: SiteSeo) =>
  title ? `${title} ${seo.separator} ${seo.siteName}` : seo.siteName

const imageURL = (m: number | Media | null | undefined) =>
  m && typeof m === 'object' ? (m.sizes?.large?.url ?? m.url ?? undefined) : undefined

/** Next.js metadata from the SEO tab (Yoast fields), with sensible fallbacks. */
export function seoMetadata(
  linker: Linker,
  collection: string,
  doc: SEODoc & Record<string, unknown>,
  preview: boolean,
  seo: SiteSeo,
): Metadata {
  const meta = doc.meta ?? {}
  const title = meta.title || withSiteName(doc.title, seo)
  const description = meta.description || doc.excerpt || seo.defaultDescription || undefined
  const image = imageURL(meta.image) ?? imageURL(doc.featuredImage) ?? seo.defaultImage ?? undefined
  const hidden = preview || seo.noindexSite
  const path = docPath(linker, collection, doc as Parameters<typeof docPath>[2])
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: meta.canonical || path },
    robots: hidden
      ? { index: false, follow: false }
      : { index: !meta.robots?.noindex, follow: !meta.robots?.nofollow },
    openGraph: {
      title: meta.og?.title || title,
      description: meta.og?.description || description,
      url: path,
      siteName: seo.siteName,
      // og:locale from Settings → General "Site Language" (en-US → en_US, as Yoast).
      locale: seo.language.replace('-', '_'),
      type: collection === 'posts' ? 'article' : 'website',
      // article:published_time / article:modified_time (as Yoast); modified: src/lib/site/postDates.ts.
      ...(collection === 'posts'
        ? {
            publishedTime: (doc.publishedAt as string | undefined) || (doc.createdAt as string | undefined),
            modifiedTime: modifiedDate(doc as unknown as Parameters<typeof modifiedDate>[0], linker),
          }
        : {}),
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: 'summary_large_image', site: seo.twitterHandle || undefined },
  }
}

/** Category and tag archives: title and description from the term. */
/** An author page: "<Name>" (page N), their bio as the description. */
export function authorMetadata(author: AuthorArchive, seo: SiteSeo): Metadata {
  const name = author.user.name || 'Author'
  const suffix = author.page > 1 ? ` - Page ${author.page}` : ''
  const path = author.page > 1 ? `${author.basePath}page/${author.page}/` : author.basePath
  return {
    title: { absolute: withSiteName(`${name}${suffix}`, seo) },
    description: author.user.bio || seo.defaultDescription || undefined,
    alternates: { canonical: path },
    robots: seo.noindexSite ? { index: false, follow: false } : undefined,
    openGraph: { title: name, url: path, siteName: seo.siteName, type: 'profile' },
  }
}

export function archiveMetadata(archive: Archive, seo: SiteSeo): Metadata {
  const suffix = archive.page > 1 ? ` - Page ${archive.page}` : ''
  const path = archive.page > 1 ? `${archive.basePath}page/${archive.page}/` : archive.basePath
  return {
    title: { absolute: withSiteName(`${archive.term.name}${suffix}`, seo) },
    description: archive.term.description || seo.defaultDescription || undefined,
    alternates: { canonical: path },
    robots: seo.noindexSite ? { index: false, follow: false } : undefined,
    openGraph: { title: archive.term.name, url: path, siteName: seo.siteName, type: 'website' },
  }
}
