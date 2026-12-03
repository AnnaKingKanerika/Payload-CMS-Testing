import type { Metadata } from 'next'
import React from 'react'

import { ContentPage, contentMetadata } from '@/components/site/ContentRoute'

type Props = {
  params: Promise<{ segments: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * The same pages, built on every request: used (through src/proxy.ts, never by its own URL) for
 * previews of drafts and for addresses whose query string changes the page (listing filters,
 * ?topic=, unknown parameters).
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return contentMetadata((await params).segments)
}

export default async function LivePage({ params, searchParams }: Props) {
  return <ContentPage segments={(await params).segments} query={await searchParams} />
}
