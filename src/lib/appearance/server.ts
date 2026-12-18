import { cache } from 'react'

import { APPEARANCE_SLUG } from '@/globals/Appearance'
import { getPayloadClient } from '@/lib/site/data'

import { appearanceCss } from './css'
import type { AppearanceData } from './defaults'

/**
 * Appearance as CSS, read once per request (the layout and every Elementor part use it). Depth 1:
 * the uploaded font files (Fonts tab) with their addresses.
 */
export const getAppearanceCss = cache(async () => {
  const payload = await getPayloadClient()
  const doc = (await payload.findGlobal({ slug: APPEARANCE_SLUG, depth: 1, overrideAccess: true }).catch(() => null)) as AppearanceData | null
  return appearanceCss(doc)
})

/** A "</style" inside a value must not end the element early. */
export const styleText = (css: string) => css.replace(/<\/style/gi, '<\\/style')
