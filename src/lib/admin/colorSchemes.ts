/**
 * WordPress "Administration Color Scheme" equivalents. A scheme colours the admin bar and the
 * sidebar and colours primary buttons. The content area is always WordPress's light grey page with
 * white boxes, whatever the scheme (see AdminBar/index.scss). Saved per user as a preference.
 * No Payload imports: used by the server (first paint) and the account menu (live switch).
 */

export const COLOR_SCHEME_PREF_KEY = 'kc-color-scheme'
export const COLOR_SCHEME_STYLE_ID = 'kc-color-scheme'

export type ColorScheme = {
  id: string
  label: string
  /** The colour strip shown next to the name, as in WordPress. */
  swatches: string[]
  /** Admin bar and sidebar background. */
  base: string
  /** Hover and open-submenu background. */
  submenu: string
  /** Current item background, active marks. */
  highlight: string
  /** Hover text and small accents. */
  accent: string
  /** Main text on the base colour. */
  text: string
  /** Secondary text (submenu links, icons). */
  muted: string
  /** Text on the highlight colour. */
  onHighlight: string
  /** Primary buttons (Save, Publish, Create New). */
  button: string
}

const dark = { text: '#f0f0f1', muted: '#c3c4c7', onHighlight: '#ffffff' }

export const COLOR_SCHEMES: ColorScheme[] = [
  { id: 'default', label: 'Default', swatches: ['#1e1e1e', '#3858e9', '#7b90ff'], base: '#1e1e1e', submenu: '#2f2f2f', highlight: '#3858e9', accent: '#7b90ff', ...dark, button: '#3858e9' },
  { id: 'fresh', label: 'Fresh', swatches: ['#1d2327', '#2c3338', '#2271b1', '#72aee6'], base: '#1d2327', submenu: '#2c3338', highlight: '#2271b1', accent: '#72aee6', ...dark, button: '#2271b1' },
  { id: 'light', label: 'Light', swatches: ['#e5e5e5', '#999999', '#d64e07', '#0085ba'], base: '#e5e5e5', submenu: '#f5f5f5', highlight: '#888888', accent: '#d64e07', text: '#1d2327', muted: '#50575e', onHighlight: '#ffffff', button: '#d64e07' },
  { id: 'blue', label: 'Blue', swatches: ['#1d3a52', '#2b5577', '#4a7fad', '#e3a945'], base: '#1d3a52', submenu: '#2b5577', highlight: '#4a7fad', accent: '#e3a945', ...dark, button: '#4a7fad' },
  { id: 'coffee', label: 'Coffee', swatches: ['#3b2c25', '#5c4a3e', '#8f6745', '#9ea476'], base: '#3b2c25', submenu: '#5c4a3e', highlight: '#8f6745', accent: '#c7a589', ...dark, button: '#8f6745' },
  { id: 'ectoplasm', label: 'Ectoplasm', swatches: ['#3a2550', '#4a3069', '#5f6a37', '#d46f15'], base: '#3a2550', submenu: '#4a3069', highlight: '#5f6a37', accent: '#d46f15', ...dark, button: '#5f6a37' },
  { id: 'midnight', label: 'Midnight', swatches: ['#25282b', '#363b3f', '#69a8bb', '#e14d43'], base: '#25282b', submenu: '#363b3f', highlight: '#e14d43', accent: '#69a8bb', ...dark, button: '#e14d43' },
  { id: 'ocean', label: 'Ocean', swatches: ['#2c4148', '#3b5960', '#567c5d', '#aa9d88'], base: '#2c4148', submenu: '#3b5960', highlight: '#567c5d', accent: '#aa9d88', ...dark, button: '#567c5d' },
  { id: 'sunrise', label: 'Sunrise', swatches: ['#74221f', '#8c2e2b', '#b0611e', '#ccaf0b'], base: '#74221f', submenu: '#8c2e2b', highlight: '#b0611e', accent: '#ccaf0b', ...dark, button: '#b0611e' },
]

export const DEFAULT_COLOR_SCHEME = 'default'

export const getColorScheme = (id: unknown): ColorScheme =>
  COLOR_SCHEMES.find((s) => s.id === id) ?? COLOR_SCHEMES[0]

/** CSS custom properties read by the admin bar, sidebar and button styles. */
export const colorSchemeCSS = (id: unknown): string => {
  const s = getColorScheme(id)
  return `:root{--kc-scheme-base:${s.base};--kc-scheme-submenu:${s.submenu};--kc-scheme-highlight:${s.highlight};--kc-scheme-accent:${s.accent};--kc-scheme-text:${s.text};--kc-scheme-muted:${s.muted};--kc-scheme-on-highlight:${s.onHighlight};--kc-scheme-button:${s.button};}`
}

/** Switches the scheme in the open page without a reload. */
export const applyColorScheme = (id: string) => {
  if (typeof document === 'undefined') return
  let style = document.getElementById(COLOR_SCHEME_STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = COLOR_SCHEME_STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = colorSchemeCSS(id)
  document.documentElement.dataset.kcScheme = getColorScheme(id).id
}
