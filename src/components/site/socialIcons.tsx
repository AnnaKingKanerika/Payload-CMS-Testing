import React from 'react'

/** Brand marks for social links (inline SVG paths; no icon font needed). */
export const SOCIAL_ICONS: Record<string, React.ReactNode> = {
  linkedin: <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5c0-1.2-.02-2.73-1.66-2.73-1.67 0-1.92 1.3-1.92 2.64V21h-4z" />,
  x: <path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.38 5.79zm-1.08 16.2h1.7L7.4 4.73H5.58z" />,
  youtube: <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.75 15.02V8.98L15.5 12z" />,
  instagram: <path d="M12 2.2c3.2 0 3.6 0 4.8.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.8.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.2 12 2.2zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zm5.2-9.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z" />,
  facebook: <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14A28 28 0 0 0 14.64 2C12.07 2 10.25 3.66 10.25 6.7v2.8H7.5v4h2.75V22H14z" />,
}

export const SOCIAL_NAMES: Record<string, string> = {
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  youtube: 'YouTube',
  instagram: 'Instagram',
  facebook: 'Facebook',
}

export type SocialLink = { platform: string; url: string }

/** Social icons in the Elementor footer/mobile-menu order. */
export function SocialIcons({ links, className }: { links: SocialLink[]; className?: string }) {
  if (!links.length) return null
  return (
    <ul className={className}>
      {links.map((s) =>
        SOCIAL_ICONS[s.platform] ? (
          <li key={s.platform + s.url}>
            <a aria-label={SOCIAL_NAMES[s.platform]} href={s.url} rel="noopener noreferrer" target="_blank">
              <svg aria-hidden="true" fill="currentColor" height="22" viewBox="0 0 24 24" width="22">
                {SOCIAL_ICONS[s.platform]}
              </svg>
            </a>
          </li>
        ) : null,
      )}
    </ul>
  )
}
