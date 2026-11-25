'use client'

import React, { useRef } from 'react'

type Group = { letter: string; terms: { title: string; url: string }[] }

const Plus = () => (
  <svg aria-hidden="true" className="blx-gl__plus" height="15" viewBox="0 0 448 512" width="13">
    <path d="M256 80c0-17.7-14.3-32-32-32s-32 14.3-32 32V224H48c-17.7 0-32 14.3-32 32s14.3 32 32 32H192V432c0 17.7 14.3 32 32 32s32-14.3 32-32V288H400c17.7 0 32-14.3 32-32s-14.3-32-32-32H256V80z" fill="currentColor" />
  </svg>
)
const Minus = () => (
  <svg aria-hidden="true" className="blx-gl__minus" height="15" viewBox="0 0 448 512" width="13">
    <path d="M432 256c0 17.7-14.3 32-32 32L48 288c-17.7 0-32-14.3-32-32s14.3-32 32-32l352 0c17.7 0 32 14.3 32 32z" fill="currentColor" />
  </svg>
)

/**
 * A–Z bar and one <details> per letter (one open at a time, the first open), like Elementor's
 * nested accordion. A letter in the bar opens its list and scrolls to it, 130px below the top.
 */
export function GlossaryAccordion({ groups }: { groups: Group[] }) {
  const root = useRef<HTMLDivElement>(null)

  const open = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const item = root.current?.querySelector<HTMLDetailsElement>(`#${id}`)
    if (!item) return
    e.preventDefault()
    item.open = true
    window.scrollTo({ top: item.getBoundingClientRect().top + window.scrollY - 130, behavior: 'smooth' })
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <div className="blx-gl__inner" ref={root}>
      <nav aria-label="Glossary letters" className="blx-gl__bar">
        <ul>
          {groups.map((g) => (
            <li key={g.letter}>
              <a href={`#${g.letter.toLowerCase()}`} onClick={(e) => open(e, g.letter.toLowerCase())}>
                {g.letter}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="blx-gl__list">
        {groups.map((g, i) => (
          <details className="blx-gl__item" id={g.letter.toLowerCase()} key={g.letter} name="glossary" open={i === 0}>
            <summary className="blx-gl__title">
              <span>{g.letter}</span>
              <Plus />
              <Minus />
            </summary>
            <div className="blx-gl__panel">
              {g.terms.length ? (
                <ul className="blx-gl__terms">
                  {g.terms.map((t) => (
                    <li key={`${t.title}${t.url}`}>
                      <a href={t.url}>{t.title}</a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}
