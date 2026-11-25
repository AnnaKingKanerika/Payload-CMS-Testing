'use client'

import React, { useState } from 'react'

export type EventCard = {
  id: number
  href: string
  title: string
  image: string | null
  imageAlt: string
  badges: { label: string; icon: string; accent?: boolean }[]
  date: string
  time: string
  zone: string
  button: string
}
export type EventGroup = { heading: string; perPage: number; cards: EventCard[] }

const Arrow = () => (
  <svg aria-hidden="true" fill="none" height="10" viewBox="0 0 16 14" width="11">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/** Webinar card (Elementor loop item 94762 "New Webinar Loop"): the whole card is the link. */
function Card({ c, first }: { c: EventCard; first?: boolean }) {
  return (
    <article className="blx-wc">
      <div className="blx-wc__image">
        {c.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt={c.imageAlt} loading={first ? 'eager' : 'lazy'} src={c.image} />
        ) : null}
      </div>
      <div className="blx-wc__body">
        {c.badges.length ? (
          <ul className="blx-wc__badges">
            {c.badges.map((b) => (
              <li className={b.accent ? 'blx-wc__badge blx-wc__badge--accent' : 'blx-wc__badge'} key={b.label}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" height={20} src={b.icon} width={20} />
                {b.label}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="blx-wc__main">
          <h3 className="blx-wc__title">
            <a className="bl-stretch" href={c.href}>
              {c.title}
            </a>
          </h3>
          <div className="blx-wc__when">
            <span className="blx-wc__date">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" height={20} src="/icons/webinars/calendar.svg" width={20} />
              {c.date}
            </span>
            <span className="blx-wc__time">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" height={20} src="/icons/webinars/clock.svg" width={20} />
              {c.time}
              {c.zone ? <span className="blx-wc__zone">{c.zone}</span> : null}
            </span>
          </div>
          <span aria-hidden="true" className="blx-wc__btn">
            {c.button} <Arrow />
          </span>
        </div>
      </div>
    </article>
  )
}

/** A group of cards; "View More" shows the next page of them. */
function Group({ g, index }: { g: EventGroup; index: number }) {
  const [shown, setShown] = useState(g.perPage)
  if (!g.cards.length) return null
  return (
    <div className="blx-ev__group">
      {g.heading ? <h2 className="blx-ev__heading">{g.heading}</h2> : null}
      <div className="blx-ev__grid">
        {g.cards.slice(0, shown).map((c, i) => (
          <Card c={c} first={index === 0 && i < 3} key={c.id} />
        ))}
      </div>
      {shown < g.cards.length ? (
        <div className="blx-ev__more">
          <button onClick={() => setShown((n) => n + g.perPage)} type="button">
            View More
            <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 14" width="16">
              <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  )
}

/** Tabs (Elementor nested tabs "theme-tabs"): Upcoming, On Demand, In Person. */
export function EventsTabs({ tabs }: { tabs: { label: string; groups: EventGroup[] }[] }) {
  const [active, setActive] = useState(0)
  return (
    <div className="blx-ev__tabs">
      <div aria-label="Events" className="blx-ev__tablist" role="tablist">
        {tabs.map((t, i) => (
          <button
            aria-controls={`ev-panel-${i}`}
            aria-selected={i === active}
            className="blx-ev__tab"
            id={`ev-tab-${i}`}
            key={t.label}
            onClick={() => setActive(i)}
            role="tab"
            tabIndex={i === active ? 0 : -1}
            type="button"
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div aria-labelledby={`ev-tab-${i}`} className="blx-ev__panel" hidden={i !== active} id={`ev-panel-${i}`} key={t.label} role="tabpanel">
          {t.groups.map((g, j) => (
            <Group g={g} index={j} key={j} />
          ))}
        </div>
      ))}
    </div>
  )
}
