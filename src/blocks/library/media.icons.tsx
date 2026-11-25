import React from 'react'

/** Icons (24×24, stroke) of the media blocks, by the `icon` name used in library/media.ts. */
export const MEDIA_ICONS: Record<string, React.ReactNode> = {
  gallery: (
    <>
      <rect height="14" rx="2" width="14" x="7" y="3" />
      <path d="M3 7v12a2 2 0 0 0 2 2h12" />
      <path d="m21 13-4-4-6 6" />
    </>
  ),
  audio: (
    <>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="16" r="2.5" />
    </>
  ),
  cover: (
    <>
      <rect height="16" rx="2" width="18" x="3" y="4" />
      <path d="M7 9h10M9 13h6" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </>
  ),
  mediaText: (
    <>
      <rect height="12" rx="1.5" width="9" x="3" y="6" />
      <path d="M15 8h6M15 12h6M15 16h4" />
    </>
  ),
  playlist: (
    <>
      <path d="M3 6h12M3 11h12M3 16h7" />
      <path d="M17 18V9l4 2" />
      <circle cx="15.5" cy="18" r="1.5" />
    </>
  ),
  video: (
    <>
      <rect height="14" rx="2" width="18" x="3" y="5" />
      <path d="m10 9 5 3-5 3z" />
    </>
  ),
  iconBlock: (
    <>
      <circle cx="7" cy="7" r="3" />
      <path d="m17 4 3 5h-6z" />
      <rect height="6" rx="1" width="6" x="4" y="14" />
      <path d="M14 17h6M17 14v6" />
    </>
  ),
}
