'use client'

import React, { useRef, useState } from 'react'

import { fileURL, useMediaList, type MediaDoc } from './useMedia'

export type PlaylistProps = {
  type?: 'audio' | 'video' | null
  items?: { file?: number | MediaDoc | null; title?: string | null; id?: string | null }[] | null
  showTracklist?: boolean | null
  showNumbers?: boolean | null
}

/**
 * Playlist (WordPress "Playlist"): one player and the list of tracks below it. A click plays a
 * track; at the end of one the next starts.
 */
export function Playlist({ type, items, showTracklist = true, showNumbers = true }: PlaylistProps) {
  const docs = useMediaList((items ?? []).map((i) => i.file ?? null))
  const titles = new Map((items ?? []).map((i) => [typeof i.file === 'object' && i.file ? i.file.id : i.file, i.title]))
  const [index, setIndex] = useState(0)
  const player = useRef<HTMLMediaElement | null>(null)
  if (!docs.length) return <p className="kb-m-empty">Playlist: add files with “Edit”.</p>

  const current = docs[Math.min(index, docs.length - 1)]
  const titleOf = (d: MediaDoc) => titles.get(d.id)?.trim() || d.title || d.filename || 'Track'
  const play = (i: number) => {
    setIndex(i)
    // Start the chosen track once the player has its new source.
    requestAnimationFrame(() => void player.current?.play().catch(() => undefined))
  }
  const next = () => {
    if (index < docs.length - 1) play(index + 1)
  }
  const props = {
    controls: true,
    onEnded: next,
    preload: 'metadata' as const,
    src: fileURL(current) ?? undefined,
  }

  return (
    <div className={`kb-m-playlist kb-m-playlist--${type === 'video' ? 'video' : 'audio'}`}>
      <p className="kb-m-playlist__now">
        <span className="kb-m-playlist__label">Now playing</span> {titleOf(current)}
      </p>
      {type === 'video' ? (
        <video {...props} className="kb-m-playlist__player" playsInline ref={(el) => void (player.current = el)} />
      ) : (
        <audio {...props} className="kb-m-playlist__player" ref={(el) => void (player.current = el)} />
      )}
      {showTracklist !== false ? (
        <ol className="kb-m-playlist__list">
          {docs.map((d, i) => (
            <li key={`${d.id}-${i}`}>
              <button aria-current={i === index ? 'true' : undefined} className="kb-m-playlist__track" onClick={() => play(i)} type="button">
                {showNumbers !== false ? <span className="kb-m-playlist__no">{i + 1}.</span> : null}
                <span>{titleOf(d)}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}
