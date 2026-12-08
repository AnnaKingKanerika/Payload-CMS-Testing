import React from 'react'

import type { NavIconName } from './menu'

/** 16 px outline icons for the sidebar's top-level entries, drawn like the Dashboard icon. */
const paths: Record<NavIconName | 'dashboard', React.ReactNode> = {
  dashboard: (
    <>
      <rect height="6" rx="1" width="6" x="1.5" y="1.5" />
      <rect height="6" rx="1" width="6" x="8.5" y="1.5" />
      <rect height="6" rx="1" width="6" x="1.5" y="8.5" />
      <rect height="6" rx="1" width="6" x="8.5" y="8.5" />
    </>
  ),
  // Pencil.
  posts: <path d="M11 2l3 3-8.5 8.5H2.5v-3zM9.5 3.5l3 3" />,
  // Two stacked sheets.
  pages: (
    <>
      <path d="M4.5 1.5h5l3 3v8a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z" />
      <path d="M9.5 1.5v3h3M5.5 8h5M5.5 10.5h5" />
    </>
  ),
  // Briefcase.
  caseStudies: (
    <>
      <rect height="9" rx="1" width="13" x="1.5" y="4.5" />
      <path d="M5.5 4.5v-2a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M1.5 8.5h13" />
    </>
  ),
  // List with ticks.
  checklists: (
    <>
      <path d="M1.5 3.5l1.2 1.2 2-2.2M1.5 8l1.2 1.2 2-2.2M1.5 12.5l1.2 1.2 2-2.2" />
      <path d="M7 3.5h7.5M7 8h7.5M7 12.5h7.5" />
    </>
  ),
  // Table.
  dataSheets: (
    <>
      <rect height="12" rx="1" width="13" x="1.5" y="2" />
      <path d="M1.5 6h13M1.5 10h13M6 6v8" />
    </>
  ),
  // Column (a pillar).
  pillarPages: (
    <>
      <path d="M1.5 14.5h13M2.5 4.5h11L8 1.5z" />
      <path d="M4 6.5v6M8 6.5v6M12 6.5v6" />
    </>
  ),
  // Video camera.
  webinars: (
    <>
      <rect height="8" rx="1" width="9.5" x="1.5" y="4" />
      <path d="M11 7l3.5-2v6L11 9" />
    </>
  ),
  // Layout blocks.
  templates: (
    <>
      <rect height="13" rx="1" width="13" x="1.5" y="1.5" />
      <path d="M1.5 5h13M6 5v9.5" />
    </>
  ),
  // Form with fields.
  forms: (
    <>
      <rect height="13" rx="1" width="11" x="2.5" y="1.5" />
      <rect height="2" rx=".5" width="7" x="4.5" y="4" />
      <rect height="2" rx=".5" width="7" x="4.5" y="7.5" />
      <path d="M4.5 12h3.5" />
    </>
  ),
  // Picture.
  media: (
    <>
      <rect height="11" rx="1" width="13" x="1.5" y="2.5" />
      <circle cx="5.5" cy="6" r="1.2" />
      <path d="M1.5 11.5l3.5-3 3 2.5 2.5-2 4 3.5" />
    </>
  ),
  // Two people.
  users: (
    <>
      <circle cx="6" cy="5" r="2.5" />
      <path d="M1.5 14c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" />
      <path d="M10.5 2.7a2.3 2.3 0 0 1 0 4.6M12 9.8c1.5.6 2.5 2.2 2.5 4.2" />
    </>
  ),
  // Sliders.
  settings: (
    <>
      <path d="M1.5 4h7M12 4h2.5M1.5 12h2.5M7.5 12h7M1.5 8h3M8 8h6.5" />
      <circle cx="10.2" cy="4" r="1.7" />
      <circle cx="5.8" cy="12" r="1.7" />
      <circle cx="6.3" cy="8" r="1.7" />
    </>
  ),
  // Plug.
  plugins: (
    <>
      <path d="M5.5 1.5v3M10.5 1.5v3M3.5 4.5h9v3a4.5 4.5 0 0 1-9 0z" />
      <path d="M8 12v2.5" />
    </>
  ),
  // Wrench.
  tools: (
    <path d="M10 1.8a3.5 3.5 0 0 0-3.3 4.6L1.9 11.2a1.4 1.4 0 0 0 2 2l4.8-4.8A3.5 3.5 0 0 0 13.3 5.1l-2 2-1.8-.6-.6-1.8 2-2A3.5 3.5 0 0 0 10 1.8z" />
  ),
}

export function NavIcon({ name }: { name: NavIconName | 'dashboard' }) {
  return (
    <svg
      aria-hidden="true"
      className="kc-nav__icon"
      fill="none"
      height="16"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.4"
      viewBox="0 0 16 16"
      width="16"
    >
      {paths[name]}
    </svg>
  )
}
