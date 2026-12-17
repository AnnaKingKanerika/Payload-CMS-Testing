import React from 'react'

import { jsonLd } from '@/blocks/faq/schema'
import { getSeoSettings, resolvePath } from '@/lib/site/data'
import { pathLines, pathMatches } from '@/lib/site/pathMatch'
import { absoluteSchemaUrls, fillSchemaTokens, hasSchemaType, parseSchemaCode, type SchemaTokens } from '@/lib/site/schemaCode'
import { absoluteUrl } from '@/lib/site/siteUrl'

/** One <script type="application/ld+json"> per block. */
const Scripts = ({ blocks }: { blocks: unknown[] }) => (
  <>
    {blocks.map((b, i) => (
      <script dangerouslySetInnerHTML={{ __html: jsonLd(absoluteSchemaUrls(b, absoluteUrl)) }} key={i} type="application/ld+json" />
    ))}
  </>
)

/**
 * Every page's structured data from Tools → Payload SEO → Schema: the site-wide schema code, and
 * (switch on) Yoast-style Organization + WebSite markup. The Organization is left out when the
 * site-wide code has its own, so the company is never described twice.
 */
export async function SiteSchema() {
  const seo = await getSeoSettings()
  const own = parseSchemaCode(seo.siteSchema).blocks
  const auto: unknown[] = []
  if (seo.autoSchema) {
    const home = absoluteUrl('/')
    const withOrg = !hasSchemaType(own, 'Organization')
    auto.push({
      '@context': 'https://schema.org',
      '@graph': [
        ...(withOrg
          ? [
              {
                '@type': 'Organization',
                '@id': `${home}#organization`,
                name: seo.siteName,
                url: home,
                logo: { '@type': 'ImageObject', url: absoluteUrl('/brand/kanerika-logo.svg') },
                sameAs: [...seo.profiles, ...(seo.twitterHandle ? [`https://x.com/${seo.twitterHandle.replace(/^@/, '')}`] : [])],
              },
            ]
          : []),
        {
          '@type': 'WebSite',
          '@id': `${home}#website`,
          url: home,
          name: seo.siteName,
          // Settings → General "Tagline", as Yoast's WebSite description.
          ...(seo.tagline ? { description: seo.tagline } : {}),
          ...(withOrg ? { publisher: { '@id': `${home}#organization` } } : {}),
          potentialAction: {
            '@type': 'SearchAction',
            target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/search/')}?q={search_term_string}` },
            'query-input': 'required name=search_term_string',
          },
          inLanguage: seo.language,
        },
      ],
    })
  }
  return <Scripts blocks={[...auto, ...own]} />
}

type DocLike = {
  title?: string | null
  excerpt?: unknown
  publishedAt?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  featuredImage?: unknown
  author?: unknown
  meta?: { title?: string | null; description?: string | null; image?: unknown; customSchema?: string | null } | null
}

const imageUrl = (m: unknown) => {
  if (!m || typeof m !== 'object') return null
  const o = m as { url?: string | null; sizes?: { large?: { url?: string | null } } }
  const u = o.sizes?.large?.url ?? o.url
  return u ? absoluteUrl(u) : null
}

/** A page's values for the schema placeholders ({{title}}, {{url}}…). */
export async function pageTokens(path: string, doc?: unknown, title?: string | null): Promise<SchemaTokens> {
  const d = (doc ?? {}) as DocLike
  const { siteName, defaultDescription } = await getSeoSettings()
  const author = d.author && typeof d.author === 'object' ? (d.author as { name?: string | null }).name : null
  return {
    title: d.title || title || siteName,
    url: absoluteUrl(path),
    description: d.meta?.description || (typeof d.excerpt === 'string' ? d.excerpt : null) || defaultDescription,
    image: imageUrl(d.meta?.image) ?? imageUrl(d.featuredImage),
    site_name: siteName,
    site_url: absoluteUrl('/'),
    date_published: d.publishedAt || d.createdAt,
    date_modified: d.updatedAt,
    author: author || siteName,
  }
}

/** A page's own schema code (its SEO box → Schema code), placeholders filled in. */
export async function PageSchema({ doc, path }: { doc: unknown; path?: string }) {
  const code = (doc as DocLike | null)?.meta?.customSchema
  if (!code?.trim()) return null
  const filled = path ? fillSchemaTokens(code, await pageTokens(path, doc)) : code
  const { blocks } = parseSchemaCode(filled)
  return blocks.length ? <Scripts blocks={blocks} /> : null
}

/**
 * Tools → Payload SEO → Schema → More schemas: each switched-on schema whose content types and
 * addresses match this page, with the page's values in its placeholders.
 * kind: a content type (pages, posts…), "archive", "author" or "home".
 */
async function matchingRules(kind: string, path: string) {
  const { schemaRules } = await getSeoSettings()
  return schemaRules.filter((r) => {
    if (r.contentTypes.length && !r.contentTypes.includes(kind)) return false
    const include = pathLines(r.includePaths)
    if (include.length && !include.some((p) => pathMatches(path, p))) return false
    return !pathLines(r.excludePaths).some((p) => pathMatches(path, p))
  })
}

export async function RuleSchemas({ kind, path, doc, title }: { kind: string; path: string; doc?: unknown; title?: string | null }) {
  const matching = await matchingRules(kind, path)
  if (!matching.length) return null
  const tokens = await pageTokens(path, doc, title)
  const blocks = matching.flatMap((r) => parseSchemaCode(fillSchemaTokens(r.code, tokens)).blocks)
  return blocks.length ? <Scripts blocks={blocks} /> : null
}

/** A page's name for the trail: its title (pages, posts…), a category / tag name, or an author. */
const nameOf = async (segments: string[]): Promise<string | null> => {
  const r = await resolvePath(segments).catch(() => null)
  if (!r) return null
  if (r.kind === 'doc') return (r.doc as { title?: string | null }).title?.trim() || null
  if (r.kind === 'archive') return r.term.name
  if (r.kind === 'author') return r.user.name || null
  return null
}

/**
 * A parent address in the trail: the page there, or (as Yoast does for /blogs/ → /resources/blogs/)
 * the page it redirects to on this site.
 */
const crumbOf = async (segments: string[]): Promise<{ name: string; url: string } | null> => {
  const here = `/${segments.join('/')}/`
  const name = await nameOf(segments)
  if (name) return { name, url: absoluteUrl(here) }
  const r = await resolvePath(segments).catch(() => null)
  if (r?.kind !== 'redirect' || !r.to.startsWith('/') || r.to.startsWith('//')) return null
  const target = r.to.split(/[?#]/)[0]
  const targetName = await nameOf(target.split('/').filter(Boolean))
  return targetName ? { name: targetName, url: absoluteUrl(target) } : null
}

/**
 * BreadcrumbList (as Yoast): Home › each part of the address that is a real page, category or
 * author (e.g. /services/ for /services/agentic-ai/) › this page. Parts that are not pages, or that
 * redirect elsewhere, are left out, so every link in the trail opens a page.
 */
export async function BreadcrumbSchema({ path, name, doc }: { path: string; name?: string | null; doc?: unknown }) {
  const segments = path.split('/').filter(Boolean)
  if (!segments.length) return null
  const { siteName, siteSchema } = await getSeoSettings()
  // Your own BreadcrumbList (this page's or the site-wide schema code) wins: never two trails.
  const own = (doc as { meta?: { customSchema?: string | null } | null } | null)?.meta?.customSchema
  if (hasSchemaType([...parseSchemaCode(own).blocks, ...parseSchemaCode(siteSchema).blocks], 'BreadcrumbList')) return null
  const trail: { name: string; url: string }[] = [{ name: 'Home', url: absoluteUrl('/') }]
  for (let i = 1; i < segments.length; i++) {
    const crumb = await crumbOf(segments.slice(0, i))
    if (crumb && !trail.some((t) => t.url === crumb.url)) trail.push(crumb)
  }
  trail.push({ name: name?.trim() || (await nameOf(segments)) || siteName, url: absoluteUrl(path) })
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${absoluteUrl(path)}#breadcrumb`,
    itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: t.url })),
  }
  return <Scripts blocks={[data]} />
}

/** schema.org types that describe the page itself (a second one would describe it twice). */
const PAGE_TYPES = ['WebPage', 'AboutPage', 'ContactPage', 'CollectionPage', 'ItemPage', 'ProfilePage', 'SearchResultsPage', 'CheckoutPage', 'MedicalWebPage', 'QAPage', 'RealEstateListing']

/**
 * WebPage (as Yoast on kanerika.com): the page's name, address, description, dates, main image
 * (ImageObject) and its links to the WebSite and the BreadcrumbList. Left out when the page's own
 * schema code, the site-wide code or a matching "More schemas" rule already describes the page.
 */
export async function WebPageSchema({ doc, path, kind }: { doc: unknown; path: string; kind: string }) {
  const seo = await getSeoSettings()
  if (!seo.autoSchema) return null
  const d = (doc ?? {}) as DocLike
  const rules = (await matchingRules(kind, path)).flatMap((r) => parseSchemaCode(r.code).blocks)
  const blocks = [...parseSchemaCode(d.meta?.customSchema).blocks, ...parseSchemaCode(seo.siteSchema).blocks, ...rules]
  if (PAGE_TYPES.some((t) => hasSchemaType(blocks, t))) return null
  const url = absoluteUrl(path)
  const home = absoluteUrl('/')
  const t = await pageTokens(path, doc)
  const img = (d.meta?.image && typeof d.meta.image === 'object' ? d.meta.image : d.featuredImage) as { width?: number | null; height?: number | null; alt?: string | null } | null
  const image = t.image
    ? { '@type': 'ImageObject', '@id': `${url}#primaryimage`, url: t.image, contentUrl: t.image, ...(img?.width ? { width: img.width } : {}), ...(img?.height ? { height: img.height } : {}), ...(img?.alt ? { caption: img.alt } : {}), inLanguage: seo.language }
    : null
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: d.meta?.title || t.title,
        isPartOf: { '@id': `${home}#website` },
        ...(image ? { primaryImageOfPage: { '@id': image['@id'] }, image: { '@id': image['@id'] }, thumbnailUrl: image.url } : {}),
        ...(t.date_published ? { datePublished: t.date_published } : {}),
        ...(t.date_modified ? { dateModified: t.date_modified } : {}),
        ...(t.description ? { description: t.description } : {}),
        ...(path !== '/' ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
        inLanguage: seo.language,
        potentialAction: [{ '@type': 'ReadAction', target: [url] }],
      },
      ...(image ? [image] : []),
    ],
  }
  return <Scripts blocks={[data]} />
}
