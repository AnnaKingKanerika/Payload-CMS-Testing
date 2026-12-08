import React from 'react'

import { jsonLd } from '@/blocks/faq/schema'
import { getSeoSettings } from '@/lib/site/data'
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
