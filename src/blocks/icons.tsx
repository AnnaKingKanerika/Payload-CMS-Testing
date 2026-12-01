import React from 'react'

import { DESIGN_ICONS } from './library/design.icons'
import { EMBEDS_ICONS } from './library/embeds.icons'
import { MEDIA_ICONS } from './library/media.icons'
import { TEXT_ICONS } from './library/text.icons'
import { WIDGETS_ICONS } from './library/widgets.icons'

/** Icons of the block library (24×24, stroke), by the `icon` name used in the registry. */
const PATHS: Record<string, React.ReactNode> = {
  paragraph: <path d="M13 4v16M17 4v16M19 4H9.5a4.5 4.5 0 0 0 0 9H13" />,
  image: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="4" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  faq: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" />
    </>
  ),
  callout: (
    <>
      <path d="M5 4v16" strokeWidth="3" />
      <path d="M9 7h10M9 11h10M9 15h6" />
    </>
  ),
  cta: (
    <>
      <rect height="14" rx="2" width="18" x="3" y="5" />
      <path d="M7 15h6M15 9l2 2-2 2" />
    </>
  ),
  // Form Builder "Form" block: a form with two fields and a button.
  form: (
    <>
      <rect height="4" rx="1" width="16" x="4" y="4" />
      <rect height="4" rx="1" width="16" x="4" y="10" />
      <path d="M4 18h7" />
    </>
  ),
  calendar: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="5" />
      <path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" />
    </>
  ),
  reusable: (
    <>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </>
  ),
  block: (
    <>
      <rect height="16" rx="2" width="16" x="4" y="4" />
      <path d="M4 10h16" />
    </>
  ),
}

/** Icons of the WordPress core blocks (src/blocks/library). */
const LIBRARY_ICONS: Record<string, React.ReactNode> = { ...TEXT_ICONS, ...MEDIA_ICONS, ...DESIGN_ICONS, ...WIDGETS_ICONS, ...EMBEDS_ICONS }

export function BlockIcon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      width={size}
    >
      {PATHS[name] ?? LIBRARY_ICONS[name] ?? PATHS.block}
    </svg>
  )
}
