import React from 'react'

import { jsonLd } from '@/blocks/faq/schema'
import { getSeoSettings, resolvePath } from '@/lib/site/data'
import { hasSchemaType, parseSchemaCode } from '@/lib/site/schemaCode'
import { absoluteUrl } from '@/lib/site/siteUrl'

/** One <script type="application/ld+json"> per block. */
const Scripts = ({ blocks }: { blocks: unknown[] }) => (
  <>
    {blocks.map((b, i) => (
      <script dangerouslySetInnerHTML={{ __html: jsonLd(b) }} key={i} type="application/ld+json" />
    ))}
  </>
)

/**
 * Every page's structured data from Plugins → SEO Settings → Schema: the site-wide schema code, and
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
          ...(withOrg ? { publisher: { '@id': `${home}#organization` } } : {}),
          potentialAction: {
            '@type': 'SearchAction',
            target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/search/')}?q={search_term_string}` },
            'query-input': 'required name=search_term_string',
          },
          inLanguage: 'en-US',
        },
      ],
    })
  }
  return <Scripts blocks={[...auto, ...own]} />
}

/** A page's own schema code (its SEO box → Schema code). */
export function PageSchema({ doc }: { doc: unknown }) {
  const code = (doc as { meta?: { customSchema?: string | null } | null } | null)?.meta?.customSchema
  const { blocks } = parseSchemaCode(code)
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
