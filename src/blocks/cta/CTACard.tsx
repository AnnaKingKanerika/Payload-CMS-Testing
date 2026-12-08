import React from 'react'

/**
 * Styles of the CTA card: one per kind of box on kanerika.com's blog posts. A style sets the colour,
 * the icon and the small label (when the label is left empty). "Custom" lets the editor pick both.
 */
export const CTA_STYLES = [
  { value: 'service', label: 'Service', color: 'purple', icon: 'gear', eyebrow: 'Kanerika Service' },
  { value: 'casestudy', label: 'Case Study', color: 'blue', icon: 'chart', eyebrow: 'Case Study' },
  { value: 'checklist', label: 'Checklist', color: 'brown', icon: 'check', eyebrow: 'Checklist' },
  { value: 'demo', label: 'Demo / Talk to us', color: 'navy', icon: 'calendar', eyebrow: 'Talk to Kanerika' },
  { value: 'datasheet', label: 'Datasheet', color: 'slate', icon: 'document', eyebrow: 'Datasheet' },
  { value: 'webinar', label: 'Webinar', color: 'pink', icon: 'playCircle', eyebrow: 'On-Demand Webinar' },
  { value: 'whitepaper', label: 'Whitepaper', color: 'teal', icon: 'book', eyebrow: 'Whitepaper' },
  { value: 'assessment', label: 'AI Assessment', color: 'amber', icon: 'target', eyebrow: 'AI Assessment' },
  { value: 'roi', label: 'ROI Calculator', color: 'green', icon: 'dollar', eyebrow: 'ROI Calculator' },
  { value: 'custom', label: 'Custom (choose colour and icon)', color: '', icon: '', eyebrow: '' },
] as const

/** Colours of the CTA cards (as on kanerika.com's blog posts). */
export const CTA_COLORS = [
  { label: 'Purple (Service)', value: 'purple' },
  { label: 'Brown (Checklist)', value: 'brown' },
  { label: 'Slate (Datasheet)', value: 'slate' },
  { label: 'Blue (Case study)', value: 'blue' },
  { label: 'Navy (Demo / Contact)', value: 'navy' },
  { label: 'Pink (Webinar)', value: 'pink' },
  { label: 'Teal (Whitepaper)', value: 'teal' },
  { label: 'Amber (AI Assessment)', value: 'amber' },
  { label: 'Green (ROI Calculator)', value: 'green' },
  { label: 'Red', value: 'red' },
  { label: 'Orange', value: 'orange' },
] as const

export const CTA_ICONS = [
  { label: 'Gear (service)', value: 'gear' },
  { label: 'Check (checklist)', value: 'check' },
  { label: 'Document (datasheet)', value: 'document' },
  { label: 'Chart (case study)', value: 'chart' },
  { label: 'Calendar (demo)', value: 'calendar' },
  { label: 'Play (video)', value: 'play' },
  { label: 'Play in a circle (webinar)', value: 'playCircle' },
  { label: 'Book (whitepaper)', value: 'book' },
  { label: 'Target (assessment)', value: 'target' },
  { label: 'Dollar (ROI)', value: 'dollar' },
  { label: 'Info', value: 'info' },
  { label: 'No icon', value: 'none' },
] as const

const ICONS: Record<string, React.ReactNode> = {
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  document: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M9 13h6M9 17h6" />
    </>
  ),
  chart: <path d="M18 20V10M12 20V4M6 20v-6" />,
  calendar: (
    <>
      <rect height="18" rx="2" width="18" x="3" y="4" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  play: <path d="M8 5v14l11-7z" />,
  playCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M10 8l6 4-6 4z" />
    </>
  ),
  book: (
    <>
      <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5z" />
      <path d="M8 7h8M8 11h8" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" fill="currentColor" r="1.2" />
    </>
  ),
  dollar: <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4M12 16h.01" />
    </>
  ),
}

const STYLE = new Map<string, (typeof CTA_STYLES)[number]>(CTA_STYLES.map((s) => [s.value, s]))

export type CTACardProps = {
  /** A style from CTA_STYLES; empty (cards saved before styles existed) or "custom": colour and icon below. */
  style?: string | null
  color?: string | null
  icon?: string | null
  eyebrow?: string | null
  title?: string | null
  description?: string | null
  buttonLabel?: string | null
  buttonUrl?: string | null
  newTab?: boolean | null
}

/**
 * CTA card: a white card with a coloured border, an icon, a small label, a title, a line of text
 * and a button (the "Kanerika Service" / "Checklist" / "Case Study" boxes of kanerika.com's posts).
 */
const SAFE_HREF = /^(https?:\/\/|\/|#|mailto:|tel:)/i
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1]
const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

/**
 * The box text with its links: plain text, plus <a href="…">text</a> (as WordPress's boxes had).
 * Only links are turned into HTML (safe addresses, rel/target kept); any other markup shows as text.
 */
function withLinks(description: string): React.ReactNode {
  if (!/<a\b/i.test(description)) return description
  const out: React.ReactNode[] = []
  let last = 0
  for (const m of description.matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a>/gi)) {
    const href = attr(m[1], 'href')
    out.push(unescape(description.slice(last, m.index)))
    const label = unescape(m[2].replace(/<[^>]+>/g, ''))
    if (href && SAFE_HREF.test(href.trim())) {
      const target = attr(m[1], 'target') === '_blank' ? '_blank' : undefined
      const rel = [target ? 'noopener' : '', ...(attr(m[1], 'rel') ?? '').split(/\s+/).filter((r) => ['nofollow', 'sponsored', 'ugc'].includes(r))].filter(Boolean).join(' ')
      out.push(
        <a href={unescape(href.trim())} key={m.index} rel={rel || undefined} target={target}>
          {label}
        </a>,
      )
    } else out.push(label)
    last = m.index + m[0].length
  }
  out.push(unescape(description.slice(last)))
  return out
}

export function CTACard({ style, color, icon, eyebrow, title, description, buttonLabel, buttonUrl, newTab }: CTACardProps) {
  const preset = style && style !== 'custom' ? STYLE.get(style) : undefined
  const tone = preset?.color || color || 'purple'
  const iconName = preset?.icon || icon
  const glyph = iconName && iconName !== 'none' ? ICONS[iconName] : null
  const label = eyebrow || preset?.eyebrow
  return (
    <aside className={`kb-cta kb-cta--${tone}`}>
      {glyph ? (
        <span aria-hidden="true" className="kb-cta__icon">
          <svg fill="none" height="28" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="28">
            {glyph}
          </svg>
        </span>
      ) : null}
      {label ? <p className="kb-cta__eyebrow">{label}</p> : null}
      {title ? <p className="kb-cta__title">{title}</p> : <p className="kb-cta__title kb-cta__title--empty">Add a title with “Edit”.</p>}
      {description ? <p className="kb-cta__text">{withLinks(description)}</p> : null}
      {buttonLabel && buttonUrl ? (
        <a className="kb-cta__button" href={buttonUrl} {...(newTab !== false ? { rel: 'noopener', target: '_blank' } : {})}>
          {buttonLabel} <span aria-hidden="true">→</span>
        </a>
      ) : null}
    </aside>
  )
}
