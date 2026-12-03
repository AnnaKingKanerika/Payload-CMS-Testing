import type { Metadata } from 'next'
import React from 'react'

import { ContentPage, contentMetadata } from '@/components/site/ContentRoute'

type Props = { params: Promise<{ segments: string[] }> }

/**
 * Website pages, cached: each page is built on its first visit and then served from Vercel's
 * network to every visitor. Publishing (or unpublishing, editing, deleting) anything in the CMS
 * clears the cache (src/lib/site/siteCache.ts), so the next visit gets the new version; pages also
 * rebuild on their own every hour. Query strings are ignored here (?utm_…, ?gclid=… from ads get
 * the cached page); the proxy sends previews and listing filters to the live route instead
 * (src/app/(frontend)/kc-live, see src/proxy.ts).
 */
export const revalidate = 3600
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return contentMetadata((await params).segments)
}

export default async function Page({ params }: Props) {
  return <ContentPage segments={(await params).segments} query={{}} />
}
