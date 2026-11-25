import React from 'react'

/** Icons (24×24, stroke) of the embeds blocks, by the `icon` name used in library/embeds.ts. */
export const EMBEDS_ICONS: Record<string, React.ReactNode> = {
  embed: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="4" />
      <path d="m10 9-3 3 3 3M14 9l3 3-3 3" />
    </>
  ),
  xEmbed: <path d="M4 4l16 16M20 4l-6.6 7.5M4 20l6.6-7.5M4 4h4l12 16h-4z" />,
  youtubeEmbed: (
    <>
      <rect height="14" rx="4" width="20" x="2" y="5" />
      <path d="m10 9 5 3-5 3z" fill="currentColor" />
    </>
  ),
}
