import React from 'react'

import { CUSTOM_CODE_SLUG } from '@/collections/CustomCode'
import { getPayloadClient } from '@/lib/site/data'

import { CustomCodeRunner, type SiteSnippet } from './CustomCodeRunner'

/**
 * Tools → Custom Codes: the switched-on snippets, handed to the browser, which adds each one to the
 * pages it is set to show on (src/components/site/customCode/CustomCodeRunner.tsx).
 */
export async function CustomCodeHost() {
  const payload = await getPayloadClient()
  const found = await payload
    .find({
      collection: CUSTOM_CODE_SLUG as never,
      where: { active: { equals: true } },
      sort: 'priority',
      limit: 200,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  const snippets: SiteSnippet[] = ((found?.docs ?? []) as Record<string, unknown>[])
    .filter((d) => typeof d.code === 'string' && d.code.trim())
    .map((d) => ({
      id: String(d.id),
      code: d.code as string,
      location: (d.location as SiteSnippet['location']) || 'body_end',
      showOn: (d.showOn as SiteSnippet['showOn']) || 'all',
      paths: String(d.paths ?? '')
        .split(/\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    }))
  return snippets.length ? <CustomCodeRunner snippets={snippets} /> : null
}
