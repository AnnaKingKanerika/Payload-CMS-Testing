import React from 'react'

import { getAppearanceCss, styleText } from '@/lib/appearance/server'

/**
 * Appearance: the added fonts (Google Fonts stylesheet, uploaded fonts' @font-face), brand colours
 * and the button / heading style classes, on every page.
 */
export async function AppearanceCss() {
  const { site, fontsUrl } = await getAppearanceCss()
  return (
    <>
      {fontsUrl ? (
        <>
          <link crossOrigin="" href="https://fonts.gstatic.com" rel="preconnect" />
          <link href={fontsUrl} precedence="default" rel="stylesheet" />
        </>
      ) : null}
      {site ? <style id="kc-appearance" dangerouslySetInnerHTML={{ __html: styleText(site) }} /> : null}
    </>
  )
}

/**
 * The edited Elementor kit styles (global colours and fonts, h1–h6, default button): right after
 * base-pre.css, where the kit is, so they replace the kit's values as Elementor's own would.
 */
export async function AppearanceKitCss() {
  const { kit } = await getAppearanceCss()
  return kit ? <style data-kc-appearance-kit dangerouslySetInnerHTML={{ __html: styleText(kit) }} /> : null
}
