import React from 'react'

/** Icons (24×24, stroke) of the design blocks, by the `icon` name used in library/design.ts. */
export const DESIGN_ICONS: Record<string, React.ReactNode> = {
  group: (
    <>
      <rect height="12" rx="2" width="12" x="3" y="3" />
      <path d="M9 9h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-2" />
    </>
  ),
  columns: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="4" />
      <path d="M9 4v16M15 4v16" />
    </>
  ),
  row: (
    <>
      <path d="M4 5v14M20 5v14" />
      <rect height="8" rx="1.5" width="5" x="6.5" y="8" />
      <rect height="8" rx="1.5" width="5" x="12.5" y="8" />
    </>
  ),
  stack: (
    <>
      <path d="M5 4h14M5 20h14" />
      <rect height="5" rx="1.5" width="10" x="7" y="6.5" />
      <rect height="5" rx="1.5" width="10" x="7" y="12.5" />
    </>
  ),
  grid: (
    <>
      <rect height="7" rx="1.5" width="7" x="4" y="4" />
      <rect height="7" rx="1.5" width="7" x="13" y="4" />
      <rect height="7" rx="1.5" width="7" x="4" y="13" />
      <rect height="7" rx="1.5" width="7" x="13" y="13" />
    </>
  ),
  tabs: (
    <>
      <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M3 9V6a2 2 0 0 1 2-2h4l2 5M13 9l-1.5-5H15l2 5" />
    </>
  ),
  accordion: (
    <>
      <path d="M4 5h16M4 12h16M4 19h16" />
      <path d="m17 8 1.5 1.5L20 8" />
    </>
  ),
  buttons: (
    <>
      <rect height="7" rx="3" width="9" x="2" y="8.5" />
      <rect height="7" rx="3" width="9" x="13" y="8.5" />
    </>
  ),
  spacer: <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />,
}
