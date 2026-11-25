import React from 'react'

import { safeColor } from '../../fields'

/** The built-in icon set of the Icon block (24×24, stroke), by name. */
export const ICON_SET: Record<string, { label: string; paths: React.ReactNode }> = {
  check: { label: 'Check', paths: <path d="m5 12 5 5 9-10" /> },
  'check-circle': { label: 'Check in circle', paths: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></> },
  star: { label: 'Star', paths: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" /> },
  heart: { label: 'Heart', paths: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /> },
  bolt: { label: 'Lightning', paths: <path d="M13 3 5 14h6l-1 7 8-11h-6z" /> },
  shield: { label: 'Shield', paths: <><path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" /><path d="m9 12 2 2 4-4" /></> },
  rocket: { label: 'Rocket', paths: <><path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2" /><path d="M9 15 6 12c2-5 6-8 12-9-1 6-4 10-9 12z" /><circle cx="14.5" cy="9.5" r="1.5" /></> },
  chart: { label: 'Chart', paths: <><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></> },
  growth: { label: 'Growth', paths: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></> },
  cloud: { label: 'Cloud', paths: <path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z" /> },
  database: { label: 'Database', paths: <><ellipse cx="12" cy="5.5" rx="7" ry="2.5" /><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" /></> },
  gear: { label: 'Gear', paths: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" /></> },
  ai: { label: 'AI chip', paths: <><rect height="12" rx="2" width="12" x="6" y="6" /><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4M10 10h4v4h-4z" /></> },
  globe: { label: 'Globe', paths: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /></> },
  mail: { label: 'Mail', paths: <><rect height="14" rx="2" width="18" x="3" y="5" /><path d="m3 7 9 6 9-6" /></> },
  phone: { label: 'Phone', paths: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" /> },
  user: { label: 'Person', paths: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></> },
  users: { label: 'Team', paths: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5" /></> },
  bulb: { label: 'Idea', paths: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2.2h5c.1-1 .5-1.7 1.1-2.2A6 6 0 0 0 12 3z" /></> },
  target: { label: 'Target', paths: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></> },
  trophy: { label: 'Trophy', paths: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6" /></> },
  lock: { label: 'Lock', paths: <><rect height="10" rx="2" width="14" x="5" y="11" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></> },
  clock: { label: 'Clock', paths: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  calendar: { label: 'Calendar', paths: <><rect height="16" rx="2" width="18" x="3" y="5" /><path d="M3 10h18M8 3v4M16 3v4" /></> },
  pin: { label: 'Location', paths: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></> },
  arrow: { label: 'Arrow right', paths: <path d="M4 12h16M14 6l6 6-6 6" /> },
  play: { label: 'Play', paths: <><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4z" /></> },
  document: { label: 'Document', paths: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></> },
}

export const ICON_OPTIONS = Object.entries(ICON_SET).map(([value, { label }]) => ({ label, value }))

export type IconProps = {
  icon?: string | null
  size?: number | null
  color?: string | null
  backgroundColor?: string | null
  shape?: 'none' | 'circle' | 'rounded' | null
  align?: 'left' | 'center' | 'right' | null
  label?: string | null
  url?: string | null
  newTab?: boolean | null
}

/**
 * Icon (WordPress "Icon"): one icon from the built-in set, in a size and colour, optionally on a
 * circle / rounded square and as a link. Decorative unless a label is given.
 */
export function Icon({ icon, size, color, backgroundColor, shape, align, label, url, newTab }: IconProps) {
  const def = ICON_SET[icon || 'star'] ?? ICON_SET.star
  const px = Math.min(256, Math.max(16, size || 48))
  const bg = safeColor(backgroundColor)
  const boxed = shape && shape !== 'none'
  const svg = (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label || undefined}
      fill="none"
      height={boxed ? px * 0.55 : px}
      role={label ? 'img' : undefined}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width={boxed ? px * 0.55 : px}
    >
      {def.paths}
    </svg>
  )
  const style = {
    color: safeColor(color) ?? '#1664df',
    ...(boxed ? { width: px, height: px, background: bg ?? '#edf5ff' } : {}),
  } as React.CSSProperties
  const box = (
    <span className={`kb-m-icon__box${boxed ? ` kb-m-icon__box--${shape}` : ''}`} style={style}>
      {svg}
    </span>
  )
  return (
    <div className={`kb-m-icon kb-m-icon--${align || 'left'}`}>
      {url ? (
        <a aria-label={label || def.label} className="kb-m-icon__link" href={url} {...(newTab ? { rel: 'noopener', target: '_blank' } : {})}>
          {box}
        </a>
      ) : (
        box
      )}
    </div>
  )
}
