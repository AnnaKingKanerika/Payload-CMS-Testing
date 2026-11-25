import React from 'react'

/** Icons (24×24, stroke) of the widgets blocks, by the `icon` name used in library/widgets.ts. */
export const WIDGETS_ICONS: Record<string, React.ReactNode> = {
  archives: (
    <>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M8 13h8" />
    </>
  ),
  calendar: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="5" />
      <path d="M3 10h18M8 3v4M16 3v4M7.5 14h1M11.5 14h1M15.5 14h1M7.5 17.5h1M11.5 17.5h1" />
    </>
  ),
  termsList: (
    <>
      <rect height="6" rx="1" width="6" x="4" y="4" />
      <rect height="6" rx="1" width="6" x="14" y="4" />
      <rect height="6" rx="1" width="6" x="4" y="14" />
      <rect height="6" rx="1" width="6" x="14" y="14" />
    </>
  ),
  categoriesList: (
    <>
      <rect height="6" rx="1" width="6" x="4" y="4" />
      <rect height="6" rx="1" width="6" x="14" y="4" />
      <rect height="6" rx="1" width="6" x="4" y="14" />
      <path d="M14 17h6M17 14v6" />
    </>
  ),
  customHtml: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />,
  latestPosts: (
    <>
      <rect height="16" rx="2" width="16" x="4" y="4" />
      <path d="M8 9h1M11 9h5M8 12h1M11 12h5M8 15h1M11 15h5" />
    </>
  ),
  pageList: (
    <>
      <path d="M6 3h9l3 3v15H6z" />
      <path d="M9 9h6M9 12h6M9 15h6M9 18h3" />
    </>
  ),
  rss: (
    <>
      <path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14" />
      <circle cx="6" cy="18" r="1.2" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  shortcode: <path d="M9 4H6v16h3M15 4h3v16h-3M13.5 8l-3 8" />,
  socialIcons: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" />
    </>
  ),
  tagCloud: (
    <>
      <path d="M3 12V4h8l9 9-8 8z" />
      <circle cx="7.5" cy="8.5" r="1.3" />
    </>
  ),
}
