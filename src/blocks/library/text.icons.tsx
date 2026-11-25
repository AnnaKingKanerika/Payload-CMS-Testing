import React from 'react'

/** Icons (24×24, stroke) of the text blocks, by the `icon` name used in library/text.ts. */
export const TEXT_ICONS: Record<string, React.ReactNode> = {
  heading: <path d="M6 4v16M18 4v16M6 12h12" />,
  list: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" fill="currentColor" r="1" />
      <circle cx="4.5" cy="12" fill="currentColor" r="1" />
      <circle cx="4.5" cy="18" fill="currentColor" r="1" />
    </>
  ),
  numberedList: (
    <>
      <path d="M10 6h10M10 12h10M10 18h10" />
      <path d="M4 4.5 5 4v4M3.6 14.2a1.2 1.2 0 1 1 2.2.7L3.6 18h2.6" />
    </>
  ),
  checklist: (
    <>
      <path d="m3.5 6 1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17" />
      <path d="M11 6h9M11 12h9M11 18h9" />
    </>
  ),
  quote: <path d="M5 17c0-4 1-7 5-9M14 17c0-4 1-7 5-9M5 17h4v-4H5M14 17h4v-4h-4" />,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
  details: (
    <>
      <path d="m4 7 3 3 3-3" />
      <path d="M13 8.5h7M4 14h16M4 18h12" />
    </>
  ),
  math: <path d="M3 13h2.5l2.5 6 4-15h9M14 9l6 6M20 9l-6 6" />,
  preformatted: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="4" />
      <path d="M7 9h4M7 13h7M7 17h3" />
    </>
  ),
  pullquote: (
    <>
      <path d="M3 5h18M3 19h18" />
      <path d="M8 15c0-3 .7-4.8 3-6M13 15c0-3 .7-4.8 3-6" />
    </>
  ),
  table: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="4" />
      <path d="M3 10h18M3 15h18M9 4v16M15 4v16" />
    </>
  ),
  poetry: <path d="M20 4c-6 0-11 4-12 11l-3 5M8 15c4 0 7-1 9-4M11 10c2.5 0 4.5-.6 6.5-2" />,
  separator: (
    <>
      <path d="M3 12h18" />
      <path d="M8 7h8M8 17h8" strokeOpacity="0.45" />
    </>
  ),
}
