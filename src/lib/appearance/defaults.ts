/**
 * Appearance (src/globals/Appearance.ts): the starting fonts, body text, layout, button styles,
 * heading styles and brand colours. They are what the website already uses: the Elementor style kit of kanerika.com
 * (.elementor-kit-6 in public/elementor/base-pre.css: global colours, global fonts, h1–h6, the
 * default button) and the CTA styles of the UI style guide (View more, Let's Talk, Schedule a call,
 * By Services, + / × circles, 1 of 3 arrows). With these values nothing on the website changes until
 * a style is edited. Used when the Appearance settings have never been saved, and as the "Reset"
 * values of the admin screen. No admin or React imports: the config and the website both use it.
 */

/** A font's key (SiteFont.slug): 'space' and 'sans' are the website's own, others come from the Fonts tab. */
export type FontKey = string

/** An uploaded font file (Media) for one weight / style. */
export type FontFile = {
  file?: number | { url?: string | null } | null
  weight?: string | null
  style?: string | null
}

/**
 * A font of the Fonts tab. 'site': loaded by the website itself (next/font, src/lib/site/fonts.ts);
 * 'google': loaded from Google Fonts; 'file': uploaded font files (like Elementor Custom Fonts).
 */
export type SiteFont = {
  name: string
  slug: string
  source?: 'site' | 'google' | 'file' | null
  /** Google Fonts: the weights to load, e.g. "400, 600, 700". */
  weights?: string | null
  fallback?: string | null
  files?: FontFile[] | null
}

/** Elementor Site Settings → Typography: body text and links of the Elementor pages. */
export type BodyStyle = {
  font?: FontKey | null
  weight?: string | null
  size?: string | null
  lineHeight?: string | null
  color?: string | null
  linkFont?: FontKey | null
  linkColor?: string | null
  linkHoverColor?: string | null
}

/** Elementor Site Settings → Layout: content width per screen and the space between widgets. */
export type LayoutSettings = {
  contentWidth?: number | null
  contentWidthTablet?: number | null
  contentWidthMobile?: number | null
  widgetSpace?: number | null
}

export type ButtonState = {
  /** 'solid' (one colour), 'gradient' (two colours), 'none' (transparent), '' (keep the normal state's). */
  background?: string | null
  color?: string | null
  gradientFrom?: string | null
  gradientTo?: string | null
  textColor?: string | null
  borderColor?: string | null
}

export type ButtonStyle = ButtonState & {
  name: string
  slug: string
  /** The site's default: Elementor's buttons and form buttons that have no style of their own. */
  siteDefault?: boolean | null
  gradientAngle?: number | null
  borderWidth?: number | null
  radius?: number | null
  paddingY?: number | null
  paddingX?: number | null
  /** Fixed height and smallest width (round icon buttons). */
  height?: number | null
  minWidth?: number | null
  font?: FontKey | null
  weight?: string | null
  fontSize?: number | null
  letterSpacing?: number | null
  transform?: string | null
  mobileFullWidth?: boolean | null
  hover?: ButtonState | null
  active?: ButtonState | null
}

export type HeadingStyle = {
  name: string
  slug: string
  /** 'tag:h1'…'tag:h6' (the kit's h1–h6) or 'preset:<id>' (an Elementor global font); '' = none. */
  kit?: string | null
  font?: FontKey | null
  weight?: string | null
  transform?: string | null
  letterSpacing?: string | null
  color?: string | null
  size?: string | null
  lineHeight?: string | null
  sizeTablet?: string | null
  lineHeightTablet?: string | null
  sizeMobile?: string | null
  lineHeightMobile?: string | null
}

export type BrandColor = {
  name: string
  slug: string
  /** The Elementor global colour it sets (--e-global-color-<kit>); empty for a new colour. */
  kit?: string | null
  value: string
}

export type AppearanceData = {
  fonts?: SiteFont[] | null
  body?: BodyStyle | null
  layout?: LayoutSettings | null
  colors?: BrandColor[] | null
  buttons?: ButtonStyle[] | null
  headings?: HeadingStyle[] | null
}

/** kanerika.com's two fonts, loaded by the website (src/lib/site/fonts.ts) with the weights it uses. */
export const DEFAULT_FONTS: SiteFont[] = [
  { name: 'Space Grotesk', slug: 'space', source: 'site', weights: '400, 500, 600, 700', fallback: 'sans-serif' },
  { name: 'Schibsted Grotesk', slug: 'sans', source: 'site', weights: '400, 600, 800', fallback: 'sans-serif' },
]
/** The CSS variable next/font sets for each of the website's own fonts. */
export const SITE_FONT_VARS: Record<string, string> = { space: 'var(--font-space)', sans: 'var(--font-sans)' }
export const FONT_FALLBACKS = ['sans-serif', 'serif', 'monospace']

/** A font's family name, safe inside a CSS string. */
export const fontName = (f: SiteFont | null | undefined) => (f?.name ?? '').replace(/["'\\;{}<>]/g, '').trim()

/** A font key as a CSS font-family value ('' for none or an unknown key). */
export function fontStack(key: FontKey | null | undefined, fonts: SiteFont[] = DEFAULT_FONTS): string {
  if (!key) return ''
  const f = fonts.find((x) => x.slug === key)
  const fallback = f?.fallback && FONT_FALLBACKS.includes(f.fallback) ? f.fallback : 'sans-serif'
  if (SITE_FONT_VARS[key] && (!f || !f.source || f.source === 'site')) return `${SITE_FONT_VARS[key]}, ${fallback}`
  const name = fontName(f)
  return name ? `"${name}", ${fallback}` : ''
}

/** The kit's body typography (.elementor-kit-6 and .elementor-kit-6 a on kanerika.com). */
export const DEFAULT_BODY = { font: 'sans', weight: '400', size: '1rem', color: '#04264D', linkFont: 'space' } satisfies BodyStyle

/** The kit's layout: content width 1240px, 900px on tablets (≤1024px), 767px on phones (≤767px); 16px between widgets. */
export const DEFAULT_LAYOUT: LayoutSettings = { contentWidth: 1240, contentWidthTablet: 900, contentWidthMobile: 767, widgetSpace: 16 }

/** The Elementor global colours of kanerika.com (Site Settings → Global Colors), named after the style guide. */
export const DEFAULT_COLORS: BrandColor[] = [
  { name: 'Primary Blue', slug: 'primary', kit: 'primary', value: '#004F98' },
  { name: 'Secondary Blue', slug: 'secondary', kit: 'secondary', value: '#04264D' },
  { name: 'Text', slug: 'text', kit: 'text', value: '#04264D' },
  { name: 'Accent', slug: 'accent', kit: 'accent', value: '#04264D' },
  { name: 'Secondary Orange', slug: 'orange', kit: '2326081', value: '#FF4F00' },
  { name: 'Tertiary Light Blue', slug: 'light-blue', kit: 'c21d99e', value: '#EFF7FF' },
  { name: 'Tertiary Yellow', slug: 'yellow', kit: 'e681b20', value: '#FFF9EC' },
  { name: 'Tertiary Grey', slug: 'grey', kit: '92b9c16', value: '#F6F6F6' },
  { name: 'White', slug: 'white', kit: 'd4c6faa', value: '#FFFFFF' },
  { name: 'Button Blue', slug: 'button-blue', kit: 'f50ce14', value: '#004F98' },
  { name: 'Mid Blue', slug: 'mid-blue', kit: '7d724ad', value: '#0056AA' },
  { name: 'Dark Blue', slug: 'dark-blue', kit: 'de6706c', value: '#073D73' },
  { name: 'Ice Blue', slug: 'ice-blue', kit: 'e55bf21', value: '#F8FBFF' },
  { name: 'Gradient Light Blue', slug: 'gradient-light-blue', kit: '960c5d9', value: '#DEEEFF' },
  { name: 'Hover Blue', slug: 'hover-blue', kit: '1f3791d', value: '#2DA5FF' },
  { name: 'Active Blue', slug: 'active-blue', kit: 'a6e2abd', value: '#59C4FF' },
  { name: 'Pale Blue', slug: 'pale-blue', kit: 'c533f8f', value: '#B6DDFF' },
  { name: 'Gradient Purple', slug: 'purple', kit: '491931e', value: '#8C48FF' },
  { name: 'Link Blue', slug: 'link-blue', kit: '3418c8e', value: '#1664DF' },
  { name: 'Deep Purple', slug: 'deep-purple', kit: '23403a1', value: '#330B6A' },
  { name: 'Lavender', slug: 'lavender', kit: '589bba9', value: '#AC85FF' },
  { name: 'Navy', slug: 'navy', kit: '0a98da6', value: '#152C56' },
  { name: 'Gradient Lilac', slug: 'lilac', kit: '8059acc', value: '#F6F2FF' },
  { name: 'CTA Blue', slug: 'cta-blue', kit: 'bef4719', value: '#1664DF' },
  { name: 'Sky', slug: 'sky', kit: 'c6938b8', value: '#DAEFFF' },
  { name: 'Facebook Blue', slug: 'facebook-blue', kit: '5d47ab0', value: '#1877F2' },
  { name: 'Royal Blue', slug: 'royal-blue', kit: '953f52f', value: '#1850B5' },
  { name: 'Royal Blue 2', slug: 'royal-blue-2', kit: 'ef2c9a4', value: '#1951B4' },
]

/**
 * Button styles. "default" is the kit's button (every Elementor button and form button without a
 * style of its own); the others are the UI style guide's CTAs and the Buttons block's styles
 * (gradient, blue, orange, outline: their names are kept, pages store them).
 */
export const DEFAULT_BUTTONS: ButtonStyle[] = [
  {
    name: 'Site default',
    slug: 'default',
    siteDefault: true,
    background: 'solid',
    color: 'var(--e-global-color-f50ce14)',
    font: 'space',
    weight: '700',
    fontSize: 16,
    radius: 8,
    paddingY: 16,
    paddingX: 24,
    hover: { background: 'solid', color: '#073D73' },
  },
  {
    name: "Gradient (Let's Talk)",
    slug: 'gradient',
    background: 'gradient',
    gradientFrom: '#8C48FF',
    gradientTo: '#FF5F3D',
    gradientAngle: 80,
    textColor: '#FFFFFF',
    font: 'space',
    weight: '700',
    fontSize: 16,
    radius: 8,
    paddingY: 16,
    paddingX: 32,
    mobileFullWidth: true,
    hover: { background: 'gradient', gradientFrom: '#8A30EE', gradientTo: '#F8301B' },
    active: { background: 'gradient', gradientFrom: '#8A30EE', gradientTo: '#F8301B' },
  },
  {
    name: 'Blue (Schedule a call)',
    slug: 'blue',
    background: 'solid',
    color: '#1664DF',
    textColor: '#FFFFFF',
    font: 'space',
    weight: '700',
    fontSize: 16,
    radius: 8,
    paddingY: 16,
    paddingX: 24,
    hover: { background: 'solid', color: '#1A468E' },
    active: { background: 'solid', color: '#1A468E' },
  },
  {
    name: 'Text link (View more)',
    slug: 'link',
    background: 'none',
    textColor: '#1664DF',
    font: 'sans',
    weight: '600',
    fontSize: 16,
    radius: 0,
    paddingY: 10,
    paddingX: 16,
    hover: { textColor: '#2DA5FF' },
    active: { textColor: '#59C4FF' },
  },
  {
    name: 'Outline navy (By Services)',
    slug: 'outline-navy',
    background: 'none',
    textColor: '#152C56',
    borderColor: '#152C56',
    borderWidth: 1,
    font: 'space',
    weight: '500',
    fontSize: 16,
    radius: 8,
    paddingY: 16,
    paddingX: 24,
    hover: { background: 'solid', color: '#006BD1', textColor: '#FFFFFF', borderColor: '#006BD1' },
    active: { background: 'solid', color: '#59C4FF', textColor: '#FFFFFF', borderColor: '#59C4FF' },
  },
  {
    name: 'Outline blue',
    slug: 'outline',
    background: 'none',
    textColor: '#1664DF',
    borderColor: '#1664DF',
    borderWidth: 1,
    font: 'space',
    weight: '700',
    fontSize: 16,
    radius: 8,
    paddingY: 14,
    paddingX: 24,
    hover: { background: 'solid', color: '#EDF5FF' },
  },
  {
    name: 'Orange',
    slug: 'orange',
    background: 'solid',
    color: '#E45C1F',
    textColor: '#FFFFFF',
    borderColor: '#FF4F00',
    borderWidth: 1,
    font: 'space',
    weight: '700',
    fontSize: 16,
    radius: 8,
    paddingY: 14,
    paddingX: 24,
    hover: { background: 'solid', color: '#FF4F00' },
  },
  {
    name: 'Mid blue',
    slug: 'mid-blue',
    background: 'solid',
    color: 'var(--e-global-color-7d724ad)',
    textColor: '#FFFFFF',
    font: 'space',
    weight: '700',
    fontSize: 16,
    radius: 8,
    paddingY: 16,
    paddingX: 24,
    hover: { background: 'solid', color: '#073D73' },
  },
  {
    name: 'White',
    slug: 'white',
    background: 'solid',
    color: 'var(--e-global-color-d4c6faa)',
    textColor: '#1664DF',
    font: 'space',
    weight: '700',
    fontSize: 16,
    radius: 8,
    paddingY: 16,
    paddingX: 24,
    hover: { background: 'solid', color: '#EFF7FF' },
  },
  {
    name: 'Circle plus (+)',
    slug: 'circle-plus',
    background: 'solid',
    color: '#E6EAEE',
    textColor: '#152C56',
    radius: 999,
    paddingY: 0,
    paddingX: 0,
    height: 48,
    minWidth: 48,
    hover: { background: 'solid', color: '#2DA5FF', textColor: '#FFFFFF' },
    active: { background: 'solid', color: '#152C56', textColor: '#FFFFFF' },
  },
  {
    name: 'Circle close (×)',
    slug: 'circle-close',
    background: 'solid',
    color: '#152C56',
    textColor: '#FFFFFF',
    radius: 999,
    paddingY: 0,
    paddingX: 0,
    height: 48,
    minWidth: 48,
    hover: { background: 'solid', color: '#004F98' },
  },
  {
    name: 'Slider arrow (1 of 3)',
    slug: 'slider-arrow',
    background: 'solid',
    color: '#1664DF',
    textColor: '#FFFFFF',
    radius: 6,
    paddingY: 0,
    paddingX: 0,
    height: 32,
    minWidth: 38,
    hover: { background: 'solid', color: '#1A468E' },
  },
]

/** Elementor global fonts in use on the site, with the kit's own desktop / tablet / mobile values. */
export const DEFAULT_HEADINGS: HeadingStyle[] = [
  // The kit's h1–h6: any heading on an Elementor page that has no font of its own.
  { name: 'Heading 1', slug: 'h1', kit: 'tag:h1', font: 'space', weight: '700', size: '2.8125rem', lineHeight: '115%', sizeTablet: '2rem', sizeMobile: '2rem' },
  { name: 'Heading 2', slug: 'h2', kit: 'tag:h2', font: 'space', weight: '700', size: '2rem', lineHeight: '130%', sizeMobile: '1.5rem' },
  { name: 'Heading 3', slug: 'h3', kit: 'tag:h3', font: 'sans', weight: '700', size: '1.3rem', lineHeight: '126%', sizeMobile: '1.25rem', lineHeightMobile: '126%' },
  { name: 'Heading 4', slug: 'h4', kit: 'tag:h4', font: 'space', weight: '700', size: '1.2rem', color: 'var(--e-global-color-accent)', sizeTablet: '20px', lineHeightTablet: '120%', sizeMobile: '18px', lineHeightMobile: '130%' },
  { name: 'Heading 5', slug: 'h5', kit: 'tag:h5', font: 'sans', size: '1.1rem' },
  { name: 'Heading 6', slug: 'h6', kit: 'tag:h6', font: 'sans', weight: '500', transform: 'uppercase', size: '1rem', lineHeight: '150%', sizeMobile: '0.8rem', lineHeightMobile: '1.26rem' },
  // Global fonts (Site Settings → Global Fonts), named after the style guide's text styles.
  { name: 'Hero Title (56px)', slug: 'hero-title', kit: 'preset:9e55dcf', font: 'space', weight: '700', size: '3.5rem', lineHeight: '1.1em', sizeTablet: '2.8rem', sizeMobile: '2rem' },
  { name: 'Display (60px)', slug: 'display', kit: 'preset:785d0d9', font: 'space', weight: '700', size: '60px', lineHeight: '130%', sizeTablet: '32px', sizeMobile: '25px' },
  { name: 'Page Heading (45px)', slug: 'page-heading', kit: 'preset:24e4453', weight: '600', size: '45px', lineHeight: '130%', sizeTablet: '32px', sizeMobile: '25px' },
  { name: 'Section Heading (32px)', slug: 'section-heading', kit: 'preset:5fcdf08', font: 'space', weight: '700', size: '32px', lineHeight: '130%', lineHeightMobile: '130%' },
  { name: 'Sub-heading (24px)', slug: 'sub-heading', kit: 'preset:3395753', font: 'space', weight: '700', size: '24px', lineHeight: '130%' },
  { name: 'Card Header (20px)', slug: 'card-header', kit: 'preset:e47f4e7', font: 'space', weight: '700', size: '1.25rem', lineHeight: '130%' },
  { name: 'Card Title (20px)', slug: 'card-title', kit: 'preset:a83993b', font: 'space', weight: '700', size: '1.25rem', lineHeight: '1.6rem' },
  { name: 'Statistics (60px)', slug: 'statistics', kit: 'preset:3c31b70', font: 'space', weight: '400', size: '3.75rem', lineHeight: '100%', sizeMobile: '2.5rem', lineHeightMobile: '1.26rem' },
  { name: 'Sectional Pre-Header', slug: 'pre-header', kit: 'preset:037c947', font: 'sans', weight: '500', transform: 'uppercase', size: '1rem', lineHeight: '150%', sizeMobile: '1rem', lineHeightMobile: '1.26rem' },
  { name: 'Label Caps', slug: 'label-caps', kit: 'preset:59c646e', font: 'space', weight: '600', transform: 'uppercase', size: '1rem' },
  { name: 'Body Large (24px)', slug: 'body-large', kit: 'preset:ceea36a', font: 'sans', weight: '400', size: '1.5rem' },
  { name: 'Body Text', slug: 'body', kit: 'preset:text', font: 'sans', weight: '400', size: '1rem' },
  { name: 'Body Text (alt)', slug: 'body-alt', kit: 'preset:e16a853', font: 'sans', weight: '400', size: '1rem' },
  { name: 'Body Bold', slug: 'body-bold', kit: 'preset:4391fed', font: 'sans', weight: '700', size: '1rem' },
  { name: 'Bold', slug: 'bold', kit: 'preset:9cb1ba3', font: 'sans', weight: '700' },
  { name: 'Space Body', slug: 'space-body', kit: 'preset:8ab1264', font: 'space', weight: '400', size: '1rem' },
  { name: 'Space Body (alt)', slug: 'space-body-alt', kit: 'preset:c8809c9', font: 'space', weight: '400', size: '1rem' },
  { name: 'Small', slug: 'small', kit: 'preset:2eed91a', font: 'sans', size: '0.8rem' },
  { name: 'Small Bold', slug: 'small-bold', kit: 'preset:181da3b', font: 'sans', weight: '600', size: '0.8rem', lineHeight: '1.2' },
]

/** "Link to" choices of a heading style: the kit's h1–h6 and every Elementor global font above. */
export const HEADING_KIT_OPTIONS = [
  { label: 'Not linked (only where this style is chosen)', value: '' },
  ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((t) => ({ label: `Every ${t.toUpperCase()} without its own font`, value: `tag:${t}` })),
  ...DEFAULT_HEADINGS.filter((h) => h.kit?.startsWith('preset:')).map((h) => ({
    label: `Elementor global font "${h.name}" (${h.kit!.slice(7)})`,
    value: h.kit!,
  })),
]

export const DEFAULT_APPEARANCE: Required<AppearanceData> = {
  fonts: DEFAULT_FONTS,
  body: DEFAULT_BODY,
  layout: DEFAULT_LAYOUT,
  colors: DEFAULT_COLORS,
  buttons: DEFAULT_BUTTONS,
  headings: DEFAULT_HEADINGS,
}
