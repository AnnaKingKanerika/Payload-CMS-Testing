/**
 * Text colours from Elementor settings that fail WCAG AA contrast, darkened (same hue) when the
 * page's own CSS is printed. The saved page CSS is left as it is.
 *
 * - #C15864, the product template's card and capability titles: 4.33:1 on white. #B14A56 is 5.27:1.
 *   Every use in the page CSS is a heading's text colour, so all of them change, large ones too,
 *   to keep the titles of one template the same colour.
 * - #F2603F / #FF5F3D as the colour of small text (the testimonial eyebrow, 13px): 3.03:1 on the
 *   #F5F8FF card. #C8401F is 4.69:1. Only rules that also set a font size under 18.66px (smaller
 *   than "large text") change: the 84px quote mark, icons and the "orange_text" heading words
 *   keep the original orange.
 *
 * The brand orange #FF4F00 is not touched.
 */
const TITLE = /(^|[{;\s])color:\s*#c15864\b/gi
const SMALL_ORANGE = /(^|[{;\s])color:\s*#(?:f2603f|ff5f3d)\b/gi

export function fixLowContrastColours(css: string): string {
  if (!css) return css
  let out = css
  if (/#c15864/i.test(out)) out = out.replace(TITLE, '$1color:#B14A56')
  if (/#(?:f2603f|ff5f3d)/i.test(out)) {
    out = out.replace(/\{[^{}]*\}/g, (body) => {
      if (!/#(?:f2603f|ff5f3d)/i.test(body)) return body
      const size = body.match(/(?:^|[{;\s])font-size:\s*([\d.]+)px/i)
      if (!size || Number(size[1]) >= 18.66) return body
      return body.replace(SMALL_ORANGE, '$1color:#C8401F')
    })
  }
  return out
}
