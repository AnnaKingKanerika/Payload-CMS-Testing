import type { Payload } from 'payload'
import React from 'react'

import { APPEARANCE_SLUG } from '@/globals/Appearance'
import { appearanceCss } from '@/lib/appearance/css'
import type { AppearanceData } from '@/lib/appearance/defaults'
import { schibsted, spaceGrotesk } from '@/lib/site/fonts'

/**
 * In the admin header: the website's fonts and Appearance → Styles, so the Buttons block and the
 * style previews look as they do on the website.
 */
export async function AppearanceStyles({ payload }: { payload: Payload }) {
  const doc = (await payload.findGlobal({ slug: APPEARANCE_SLUG, depth: 1, overrideAccess: true }).catch(() => null)) as AppearanceData | null
  const fonts = `:root{--font-space:${spaceGrotesk.style.fontFamily};--font-sans:${schibsted.style.fontFamily}}`
  const { site, fontsUrl } = appearanceCss(doc)
  const css = `${fonts}\n${site}`.replace(/<\/style/gi, '<\\/style')
  return (
    <>
      {fontsUrl ? <link href={fontsUrl} precedence="default" rel="stylesheet" /> : null}
      <style data-kc-appearance-admin dangerouslySetInnerHTML={{ __html: css }} />
    </>
  )
}
