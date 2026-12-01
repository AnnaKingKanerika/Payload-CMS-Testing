import React from 'react'

import { getPayloadClient } from '@/lib/site/data'
import { ADDITIONAL_CSS_SLUG } from '@/globals/AdditionalCss'

/** Appearance > Additional CSS, printed after every other style on the page (so it can override them). */
export async function AdditionalCss() {
  const payload = await getPayloadClient()
  const doc = (await payload.findGlobal({ slug: ADDITIONAL_CSS_SLUG, depth: 0, overrideAccess: true }).catch(() => null)) as { css?: string | null } | null
  const css = doc?.css?.trim()
  if (!css) return null
  // A "</style" inside the CSS must not end the element early.
  return <style id="kc-additional-css" dangerouslySetInnerHTML={{ __html: css.replace(/<\/style/gi, '<\\/style') }} />
}
