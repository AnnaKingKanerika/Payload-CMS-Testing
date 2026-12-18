import {
  type AppearanceData,
  type BodyStyle,
  type BrandColor,
  type ButtonState,
  type ButtonStyle,
  DEFAULT_BODY,
  DEFAULT_BUTTONS,
  DEFAULT_COLORS,
  DEFAULT_FONTS,
  DEFAULT_HEADINGS,
  DEFAULT_LAYOUT,
  fontName,
  fontStack,
  type HeadingStyle,
  type LayoutSettings,
  type SiteFont,
} from './defaults'

/**
 * Appearance → CSS. Two parts:
 *
 * - `site`: printed on every page (src/components/site/AppearanceCss.tsx) and in the admin, so
 *   block previews match. Brand colours as CSS variables, and one class per style:
 *     buttons:  .kc-bv-<slug> on an Elementor button widget (its "Style" field), .kb-btn--<slug> in
 *               the Buttons block, .kc-btn--<slug> anywhere (HTML widgets, Custom Codes);
 *     headings: .kc-hv-<slug> on an Elementor heading widget, .kc-heading--<slug> anywhere.
 *   Widget classes are doubled so they beat the page's own Elementor CSS for that element
 *   (".elementor-123 .elementor-element.elementor-element-abc .elementor-button": 4 classes).
 *
 * - `kit`: the Elementor style kit (.elementor-kit-6): global colours, global fonts, h1–h6, the
 *   default button, body text and links, and the layout (content width, space between widgets). Printed right after base-pre.css (src/elementor/ElementorContent.tsx), where
 *   the kit itself is, so it wins by order with the kit's own selectors, as Elementor's does. Only
 *   styles that differ from the kit are written: until a style is edited nothing changes there.
 */

const MOBILE = '@media (max-width:767px)'
const TABLET = '@media (max-width:1024px)'

/** A value typed in the admin, safe inside a declaration (no ; { } < > that could end it). */
const clean = (v: unknown): string => (v == null ? '' : String(v).replace(/[;{}<>]/g, '').trim())
const slugOf = (v: unknown) => clean(v).toLowerCase().replace(/[^a-z0-9-]/g, '')
const px = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? `${n}px` : '')
const has = (n: unknown) => typeof n === 'number' && Number.isFinite(n)

/** The Fonts tab of the sheet being written (set by appearanceCss and the previews, all synchronous). */
let FONTS: SiteFont[] = DEFAULT_FONTS
const stack = (key: string | null | undefined) => fontStack(key, FONTS)

type Decls = Array<[string, string]>
const rule = (sel: string, decls: Decls) => {
  const body = decls.filter(([, v]) => v !== '').map(([p, v]) => `${p}:${v}`).join(';')
  return body ? `${sel}{${body}}` : ''
}
const same = (a: unknown, b: unknown) => JSON.stringify(strip(a)) === JSON.stringify(strip(b))
/** Compare styles by what they draw (no ids, empty values dropped, numbers as numbers). */
function strip(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(strip)
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) {
      if (k === 'id' || k === 'name' || x == null || x === '' || x === false) continue
      const s = strip(x)
      if (s && typeof s === 'object' && !Array.isArray(s) && !Object.keys(s).length) continue
      out[k] = s
    }
    return out
  }
  return v
}

// --- Buttons -----------------------------------------------------------------------------------

function backgroundOf(s: ButtonState | null | undefined, angle: number): string {
  if (!s) return ''
  const from = clean(s.gradientFrom)
  const to = clean(s.gradientTo)
  if (s.background === 'gradient' && from && to) return `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)`
  if (s.background === 'solid' && clean(s.color)) return clean(s.color)
  if (s.background === 'none') return 'transparent'
  return ''
}

function stateDecls(s: ButtonState | null | undefined, angle: number): Decls {
  if (!s) return []
  return [
    ['background', backgroundOf(s, angle)],
    ['color', clean(s.textColor)],
    ['border-color', clean(s.borderColor)],
  ]
}

function buttonDecls(b: ButtonStyle): Decls {
  const angle = has(b.gradientAngle) ? Number(b.gradientAngle) : 90
  const font = stack(b.font)
  const border = has(b.borderWidth) ? `${b.borderWidth}px solid ${clean(b.borderColor) || 'transparent'}` : ''
  const sized = has(b.height)
  return [
    ...stateDecls(b, angle),
    ...(border ? ([['border', border]] as Decls) : []),
    ['border-radius', px(b.radius)],
    ['padding', has(b.paddingY) || has(b.paddingX) ? `${px(b.paddingY) || '0'} ${px(b.paddingX) || '0'}` : ''],
    ['height', px(b.height)],
    ['min-width', px(b.minWidth)],
    ['display', sized ? 'inline-flex' : ''],
    ['align-items', sized ? 'center' : ''],
    ['justify-content', sized ? 'center' : ''],
    ['font-family', font],
    ['font-weight', clean(b.weight)],
    ['font-size', px(b.fontSize)],
    ['letter-spacing', px(b.letterSpacing)],
    ['text-transform', clean(b.transform)],
  ]
}

/** One button style on the given selectors (each a full selector of the button element). */
function buttonRules(b: ButtonStyle, sels: string[], hoverExtra: string[] = [], own = true): string {
  const angle = has(b.gradientAngle) ? Number(b.gradientAngle) : 90
  const all = (suffix: string) => sels.map((s) => `${s}${suffix}`).join(',')
  const out = [
    // A style's own class: links lose their underline and states fade. The kit's default button keeps Elementor's.
    rule(sels.join(','), [...buttonDecls(b), ...(own ? ([['text-decoration', 'none'], ['transition', 'background .2s,color .2s,border-color .2s']] as Decls) : [])]),
    // Icons follow the text colour (Elementor colours them on their own).
    b.textColor || b.hover?.textColor || b.active?.textColor ? rule(all(' svg'), [['fill', 'currentColor']]) : '',
    rule([all(':hover'), all(':focus-visible'), ...hoverExtra].join(','), stateDecls(b.hover, angle)),
    rule([all(':active'), all('[aria-expanded="true"]'), all('.is-active')].join(','), stateDecls(b.active, angle)),
    b.mobileFullWidth ? `${MOBILE}{${rule(sels.join(','), [['display', 'flex'], ['width', '100%'], ['justify-content', 'center']])}}` : '',
  ]
  return out.filter(Boolean).join('\n')
}

const ELEMENTOR_KIT_BUTTONS = ['button', 'input[type="button"]', 'input[type="submit"]', '.elementor-button'].map((s) => `.elementor-kit-6 ${s}`)

function siteButtonCss(b: ButtonStyle): string {
  const s = slugOf(b.slug)
  if (!s) return ''
  const w = `.elementor-element.elementor-element.kc-bv-${s}.kc-bv-${s}`
  return buttonRules(b, [`${w} .elementor-button`, `.kb-buttons .kb-btn.kb-btn--${s}`, `.kc-btn--${s}`], [`${w} .elementor-button:focus`])
}

// --- Headings ----------------------------------------------------------------------------------

const TYPO_PROPS: Array<[keyof HeadingStyle, string]> = [
  ['weight', 'font-weight'],
  ['transform', 'text-transform'],
  ['letterSpacing', 'letter-spacing'],
]

function headingDecls(h: HeadingStyle, at: 'desktop' | 'tablet' | 'mobile', withColor = true): Decls {
  if (at === 'tablet') return [['font-size', clean(h.sizeTablet)], ['line-height', clean(h.lineHeightTablet)]]
  if (at === 'mobile') return [['font-size', clean(h.sizeMobile)], ['line-height', clean(h.lineHeightMobile)]]
  return [
    ['font-family', stack(h.font)],
    ['font-size', clean(h.size)],
    ...TYPO_PROPS.map(([k, p]) => [p, clean(h[k])] as [string, string]),
    ['line-height', clean(h.lineHeight)],
    ['color', withColor ? clean(h.color) : ''],
  ]
}

function responsive(sel: string, h: HeadingStyle, withColor = true): string {
  return [
    rule(sel, headingDecls(h, 'desktop', withColor)),
    wrap(TABLET, rule(sel, headingDecls(h, 'tablet'))),
    wrap(MOBILE, rule(sel, headingDecls(h, 'mobile'))),
  ]
    .filter(Boolean)
    .join('\n')
}
const wrap = (media: string, css: string) => (css ? `${media}{${css}}` : '')

/** An Elementor global font: its CSS variables, as the kit writes them (font-size, line-height…). */
function presetVars(id: string, h: HeadingStyle, at: 'desktop' | 'tablet' | 'mobile'): Decls {
  const v = (p: string) => `--e-global-typography-${id}-${p}`
  return headingDecls(h, at, false)
    .filter(([, x]) => x)
    .map(([p, x]) => [v(p), x])
}

function siteHeadingCss(h: HeadingStyle): string {
  const s = slugOf(h.slug)
  if (!s) return ''
  const w = `.elementor-element.elementor-element.kc-hv-${s}.kc-hv-${s}`
  return responsive(`${w} .elementor-heading-title,.kc-heading--${s}`, h)
}

function kitHeadingCss(h: HeadingStyle): string {
  const kit = clean(h.kit)
  if (kit.startsWith('tag:')) {
    const tag = kit.slice(4).replace(/[^h1-6]/g, '')
    return /^h[1-6]$/.test(tag) ? responsive(`.elementor-kit-6 ${tag}`, h) : ''
  }
  if (kit.startsWith('preset:')) {
    const id = kit.slice(7).replace(/[^a-z0-9]/g, '')
    if (!id) return ''
    return [
      rule('.elementor-kit-6', presetVars(id, h, 'desktop')),
      wrap(TABLET, rule('.elementor-kit-6', presetVars(id, h, 'tablet'))),
      wrap(MOBILE, rule('.elementor-kit-6', presetVars(id, h, 'mobile'))),
    ]
      .filter(Boolean)
      .join('\n')
  }
  return ''
}

// --- Fonts, body text, layout ------------------------------------------------------------------

/** Uploaded fonts (Fonts tab, "Uploaded files"): one @font-face per file. Needs the files populated (depth 1). */
function fontFaces(fonts: SiteFont[]): string[] {
  return fonts
    .filter((f) => f.source === 'file' && fontName(f))
    .flatMap((f) =>
      (f.files ?? []).map((x) => {
        const url = x.file && typeof x.file === 'object' ? clean(x.file.url).replace(/["\\\s]/g, '') : ''
        if (!url) return ''
        const weight = /^[1-9]00$/.test(clean(x.weight)) ? clean(x.weight) : '400'
        const style = x.style === 'italic' ? 'italic' : 'normal'
        return `@font-face{font-family:"${fontName(f)}";src:url("${url}");font-weight:${weight};font-style:${style};font-display:swap}`
      }),
    )
}

/** Google Fonts (Fonts tab, "Google Fonts") as one stylesheet address; '' when there are none. */
export function googleFontsUrl(fonts: SiteFont[] | null | undefined): string {
  const families = (fonts ?? [])
    .filter((f) => f.source === 'google' && fontName(f))
    .map((f) => {
      const weights = [...new Set((f.weights ?? '').split(/[\s,;]+/).filter((w) => /^[1-9]00$/.test(w)))].sort()
      const family = encodeURIComponent(fontName(f)).replace(/%20/g, '+')
      return `family=${family}${weights.length ? `:wght@${weights.join(';')}` : ''}`
    })
  return families.length ? `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap` : ''
}

/** Body text and links of the Elementor pages (the kit's .elementor-kit-6 and its links). */
function bodyCss(b: BodyStyle): string[] {
  return [
    rule('.elementor-kit-6', [
      ['color', clean(b.color)],
      ['font-family', stack(b.font)],
      ['font-size', clean(b.size)],
      ['font-weight', clean(b.weight)],
      ['line-height', clean(b.lineHeight)],
    ]),
    rule('.elementor-kit-6 a', [['font-family', stack(b.linkFont)], ['color', clean(b.linkColor)]]),
    rule('.elementor-kit-6 a:hover', [['color', clean(b.linkHoverColor)]]),
  ]
}

/**
 * Content width and the space between widgets. All three widths are written together: a desktop
 * width alone, printed after base-pre.css, would also replace the kit's tablet and phone widths.
 */
function layoutCss(l: LayoutSettings): string[] {
  const width = (n: unknown) => rule('.e-con', [['--container-max-width', px(n)]])
  const space = px(l.widgetSpace)
  return [
    width(l.contentWidth),
    wrap(TABLET, width(l.contentWidthTablet)),
    wrap(MOBILE, width(l.contentWidthMobile)),
    rule('.elementor-widget:not(:last-child)', [['--kit-widget-spacing', space]]),
    rule('.elementor-element', [
      ['--widgets-spacing', space ? `${space} ${space}` : ''],
      ['--widgets-spacing-row', space],
      ['--widgets-spacing-column', space],
    ]),
  ]
}

// --- Whole sheet -------------------------------------------------------------------------------

const colorVars = (colors: BrandColor[]): Decls =>
  colors.flatMap((c) => {
    const v = clean(c.value)
    if (!v) return []
    const out: Decls = []
    if (clean(c.kit)) out.push([`--e-global-color-${clean(c.kit).replace(/[^a-z0-9]/g, '')}`, v])
    if (slugOf(c.slug)) out.push([`--kc-color-${slugOf(c.slug)}`, v])
    return out
  })

/** The saved settings, or the starting styles for a part that was never saved / emptied. */
export function withDefaults(data: AppearanceData | null | undefined) {
  return {
    fonts: data?.fonts?.length ? data.fonts : DEFAULT_FONTS,
    body: data?.body ?? DEFAULT_BODY,
    layout: data?.layout ?? DEFAULT_LAYOUT,
    colors: data?.colors?.length ? data.colors : DEFAULT_COLORS,
    buttons: data?.buttons?.length ? data.buttons : DEFAULT_BUTTONS,
    headings: data?.headings?.length ? data.headings : DEFAULT_HEADINGS,
  }
}

export function appearanceCss(data: AppearanceData | null | undefined): { site: string; kit: string; fontsUrl: string } {
  const { fonts, body, layout, colors, buttons, headings } = withDefaults(data)
  FONTS = fonts

  const site = [
    ...fontFaces(fonts),
    // Brand colours also outside Elementor pages (posts, Buttons blocks): styles may use var(--e-global-color-…).
    rule(':root', colorVars(colors)),
    ...buttons.map(siteButtonCss),
    ...headings.map(siteHeadingCss),
  ]

  // Kit: only what differs from kanerika.com's kit.
  const kitColors = colors.filter((c) => clean(c.kit) && !same(c.value?.toUpperCase(), DEFAULT_COLORS.find((d) => d.kit === c.kit)?.value.toUpperCase()))
  const defaultButton = buttons.find((b) => b.siteDefault)
  const kitDefault = DEFAULT_BUTTONS.find((b) => b.siteDefault)
  const kit = [
    rule('.elementor-kit-6', colorVars(kitColors.map((c) => ({ ...c, slug: '' })))),
    defaultButton && !same({ ...defaultButton, slug: '' }, { ...kitDefault, slug: '' })
      ? buttonRules(defaultButton, ELEMENTOR_KIT_BUTTONS, ['.elementor-kit-6 .elementor-button:focus'], false)
      : '',
    ...headings
      .filter((h) => clean(h.kit))
      .filter((h) => {
        const d = DEFAULT_HEADINGS.find((x) => x.kit === h.kit)
        return !d || !same({ ...h, slug: '' }, { ...d, slug: '' })
      })
      .map(kitHeadingCss),
    ...(same(body, DEFAULT_BODY) ? [] : bodyCss(body)),
    ...(same(layout, DEFAULT_LAYOUT) ? [] : layoutCss(layout)),
  ]

  return { site: site.filter(Boolean).join('\n'), kit: kit.filter(Boolean).join('\n'), fontsUrl: googleFontsUrl(fonts) }
}

/** One style alone, for the admin's live preview (src/components/admin/Appearance). */
export function previewButtonCss(b: ButtonStyle, scope: string, fonts: SiteFont[] = DEFAULT_FONTS): string {
  FONTS = fonts
  return buttonRules(b, [`${scope} .kc-preview-btn`])
}
export function previewHeadingCss(h: HeadingStyle, scope: string, fonts: SiteFont[] = DEFAULT_FONTS): string {
  FONTS = fonts
  return responsive(`${scope} .kc-preview-heading`, h)
}
