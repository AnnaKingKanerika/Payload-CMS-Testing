import React from 'react'

/** Colour presets of the CTA cards (as on kanerika.com's blog posts). */
export const CTA_COLORS = [
  { label: 'Purple (Service)', value: 'purple' },
  { label: 'Brown (Checklist)', value: 'brown' },
  { label: 'Slate (Datasheet)', value: 'slate' },
  { label: 'Blue (Case study)', value: 'blue' },
  { label: 'Navy (Demo / Contact)', value: 'navy' },
  { label: 'Orange', value: 'orange' },
] as const

export const CTA_ICONS = [
  { label: 'Gear (service)', value: 'gear' },
  { label: 'Check (checklist)', value: 'check' },
  { label: 'Document (datasheet)', value: 'document' },
  { label: 'Chart (case study)', value: 'chart' },
  { label: 'Calendar (demo)', value: 'calendar' },
  { label: 'Play (video)', value: 'play' },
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
}

export type CTACardProps = {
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
export function CTACard({ color, icon, eyebrow, title, description, buttonLabel, buttonUrl, newTab }: CTACardProps) {
  const glyph = icon && icon !== 'none' ? ICONS[icon] : null
  return (
    <aside className={`kb-cta kb-cta--${color || 'purple'}`}>
      {glyph ? (
        <span aria-hidden="true" className="kb-cta__icon">
          <svg fill="none" height="28" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="28">
            {glyph}
          </svg>
        </span>
      ) : null}
      {eyebrow ? <p className="kb-cta__eyebrow">{eyebrow}</p> : null}
      {title ? <p className="kb-cta__title">{title}</p> : <p className="kb-cta__title kb-cta__title--empty">Add a title with “Edit”.</p>}
      {description ? <p className="kb-cta__text">{description}</p> : null}
      {buttonLabel && buttonUrl ? (
        <a className="kb-cta__button" href={buttonUrl} {...(newTab !== false ? { rel: 'noopener', target: '_blank' } : {})}>
          {buttonLabel} <span aria-hidden="true">→</span>
        </a>
      ) : null}
    </aside>
  )
}
