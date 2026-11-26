'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { SmartLink } from './SmartLink'
import { SocialIcons, type SocialLink } from './socialIcons'

type Lnk = { label: string; url: string }
export type NavCard = Lnk & { description: string | null; icon: string | null }
export type NavTab = {
  label: string
  url: string | null
  heading: string | null
  subheading: string | null
  columns: '1' | '2' | '3'
  intro: { icon: string | null; text: string | null; button: Lnk | null } | null
  cards: NavCard[]
  buttons: Lnk[]
}
export type NavMenu = {
  label: string
  url: string | null
  tabs: NavTab[]
  event: { title: string; url: string; button: string; image: string | null } | null
}

type Props = {
  logo: string
  menu: NavMenu[]
  cta: Lnk | null
  call: { title: string; display: string; number: string } | null
  search: { placeholder: string; quickLinks: Lnk[] }
  mobileButtons: Lnk[]
  social: SocialLink[]
}

const Chevron = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={className} height="12" viewBox="0 0 8 12" width="8">
    <path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
  </svg>
)
const Arrow = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 16" width="14">
    <path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)
const SearchIcon = () => (
  <svg aria-hidden="true" height="22" viewBox="0 0 24 24" width="22">
    <circle cx="10.5" cy="10.5" fill="none" r="7" stroke="currentColor" strokeWidth="2.2" />
    <path d="M16 16l5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" />
  </svg>
)
const CloseIcon = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 14 14" width="14">
    <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
  </svg>
)

const telHref = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`
/** A menu link to the home page: "/", or the site's own address with no path. */
const isHomeUrl = (url?: string | null) => {
  const u = (url ?? '').trim()
  if (u === '/' || u === '') return u === '/'
  try {
    const parsed = new URL(u, 'http://x')
    return parsed.pathname === '/' && !parsed.hash && (u.startsWith('/') || /kanerika\.com|localhost/.test(parsed.host))
  } catch {
    return false
  }
}

const hrefOf = (url: string) => (url.startsWith('tel:') ? telHref(url.slice(4)) : url)

function Pane({ tab }: { tab: NavTab }) {
  return (
    <div className="kh-pane">
      {tab.intro ? (
        <>
          <div className="kh-intro">
            <div className="kh-intro__text">
              {tab.intro.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="" className="kh-intro__icon" height={44} src={tab.intro.icon} width={44} />
              ) : null}
              {tab.intro.text ? <p>{tab.intro.text}</p> : null}
            </div>
            {tab.intro.button ? (
              <SmartLink className="kh-textlink kh-intro__btn" href={tab.intro.button.url}>
                {tab.intro.button.label}
                <Chevron />
              </SmartLink>
            ) : null}
          </div>
          <hr className="kh-divider" />
        </>
      ) : null}

      {tab.heading || tab.subheading ? (
        <div className="kh-pane__head">
          {tab.heading ? <p className="kh-pane__title">{tab.heading}</p> : null}
          {tab.subheading ? <p className="kh-pane__sub">{tab.subheading}</p> : null}
        </div>
      ) : null}

      {tab.cards.length ? (
        <ul className={`kh-cards kh-cards--${tab.columns}`}>
          {tab.cards.map((c) => (
            <li key={c.url + c.label}>
              <SmartLink className="kh-card" href={c.url}>
                {c.label}
              </SmartLink>
            </li>
          ))}
        </ul>
      ) : null}

      {tab.buttons.length ? (
        <>
          {tab.intro ? <hr className="kh-divider kh-hide-m" /> : null}
          <div className="kh-pane__buttons kh-hide-m">
            {tab.buttons.map((b) => (
              <SmartLink className="kh-textlink" href={b.url} key={b.url + b.label}>
                {b.label}
                <Chevron />
              </SmartLink>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

function EventCard({ event }: { event: NonNullable<NavMenu['event']> }) {
  return (
    <SmartLink className="kh-event" href={event.url}>
      {event.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" height={150} loading="lazy" src={event.image} width={300} />
      ) : null}
      <span className="kh-event__title">{event.title}</span>
      <span className="kh-event__more">
        {event.button}
        <Arrow />
      </span>
    </SmartLink>
  )
}

function MegaPanel({
  menu,
  active,
  setActive,
  anchor,
}: {
  menu: NavMenu
  active: number
  setActive: (i: number) => void
  /** The menu button that opened the panel: a one-section panel is placed under it. */
  anchor: HTMLElement | null
}) {
  const single = menu.tabs.length === 1
  const box = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState<number | null>(null)
  // A one-section panel (Industries) is a short list: a compact box under its menu item, kept
  // inside the page width. Desktop only (the mobile menu is a full-width accordion).
  useLayoutEffect(() => {
    if (!single || !anchor) return
    const place = () => {
      const el = box.current
      const wrap = el?.parentElement
      if (!el || !wrap || window.innerWidth <= 1024) return setLeft(null)
      const w = wrap.getBoundingClientRect()
      const pad = parseFloat(getComputedStyle(wrap).paddingLeft) || 0
      const room = w.width - 2 * pad - el.offsetWidth
      setLeft(Math.max(0, Math.min(anchor.getBoundingClientRect().left - w.left - pad - 28, room)))
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [single, anchor])
  return (
    <div className="kh-mega">
      <div className="container">
        <div
          className={`kh-mega__box${single ? ' kh-mega__box--single' : ''}`}
          ref={box}
          style={single && left !== null ? { marginLeft: left } : undefined}
        >
          {single ? (
            <Pane tab={menu.tabs[0]} />
          ) : (
            <>
              {/* Desktop: the tab list on the left. */}
              <div className="kh-rail" role="tablist">
                {menu.tabs.map((t, i) =>
                  t.url ? (
                    <SmartLink className="kh-rail__tab" href={t.url} key={t.label + i}>
                      {t.label}
                      <Chevron />
                    </SmartLink>
                  ) : (
                    <button
                      aria-selected={i === active}
                      className="kh-rail__tab"
                      key={t.label + i}
                      onClick={() => setActive(i)}
                      role="tab"
                      type="button"
                    >
                      {t.label}
                      <Chevron />
                    </button>
                  ),
                )}
                {menu.event ? <EventCard event={menu.event} /> : null}
              </div>
              {/* Tab contents; on mobile each tab title sits above its own content (accordion). */}
              <div className="kh-tabs">
                {menu.tabs.map((t, i) => (
                  <div className={`kh-tab${i === active ? ' is-active' : ''}`} key={t.label + i}>
                    {t.url ? (
                      <SmartLink className="kh-tab__btn" href={t.url}>
                        {t.label}
                        <Chevron />
                      </SmartLink>
                    ) : (
                      <button aria-expanded={i === active} className="kh-tab__btn" onClick={() => setActive(i === active ? -1 : i)} type="button">
                        {t.label}
                        <Chevron />
                      </button>
                    )}
                    {!t.url && i === active ? <Pane tab={t} /> : null}
                  </div>
                ))}
              </div>
            </>
          )}
          {single && menu.event ? <div className="kh-mega__event">{<EventCard event={menu.event} />}</div> : null}
        </div>
      </div>
    </div>
  )
}

export function HeaderNav({ logo, menu, cta, call, search, mobileButtons, social }: Props) {
  const [open, setOpen] = useState<number | null>(null)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [tabs, setTabs] = useState<Record<number, number>>({})
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const pathname = usePathname()

  const closeAll = useCallback(() => {
    setOpen(null)
    setSearchOpen(false)
    setMobileOpen(false)
  }, [])

  // Close on navigation, outside click, Escape, and (desktop) scrolling down the page.
  useEffect(closeAll, [pathname, closeAll])
  useEffect(() => {
    if (open === null && !searchOpen && !mobileOpen) return
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element
      if (!ref.current?.contains(target)) return closeAll()
      // The dimmed page around an open mega menu belongs to the header: a click there closes it too.
      if (target.closest?.('.kh-mega') && !target.closest('.kh-mega__box')) closeAll()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAll()
    }
    const onScroll = () => {
      if (!mobileOpen && window.scrollY > 80) closeAll()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
    }
  }, [open, searchOpen, mobileOpen, closeAll])
  // The page behind the open mobile menu does not scroll.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  return (
    <header className={`kh${open !== null ? ' kh--mega-open' : ''}${mobileOpen ? ' kh--mobile-open' : ''}`} ref={ref}>
      <div className="container kh__bar">
        <Link aria-label="Kanerika home" className="kh__logo" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="Kanerika" height={46} src={logo} width={150} />
        </Link>

        <nav aria-label="Main" className="kh__nav">
          <ul className="kh__menu">
            {menu.map((m, i) => {
              const hasMega = m.tabs.length > 0
              const isOpen = open === i
              // On the home page the "Home" item is not shown (you are already there).
              if (!hasMega && pathname === '/' && isHomeUrl(m.url)) return null
              return (
                <li className={`kh__item${isOpen ? ' is-open' : ''}`} key={m.label + i}>
                  {hasMega ? (
                    <button
                      aria-expanded={isOpen}
                      className="kh__label"
                      onClick={(e) => {
                        setSearchOpen(false)
                        setAnchor(e.currentTarget)
                        setOpen(isOpen ? null : i)
                      }}
                      type="button"
                    >
                      {m.label}
                      <Chevron className="kh__caret" />
                    </button>
                  ) : (
                    <SmartLink className="kh__label" href={m.url}>
                      {m.label}
                    </SmartLink>
                  )}
                  {hasMega && isOpen ? (
                    <MegaPanel active={tabs[i] ?? 0} anchor={anchor} menu={m}setActive={(t) => setTabs((s) => ({ ...s, [i]: t }))} />
                  ) : null}
                </li>
              )
            })}
          </ul>

          {/* Mobile menu only: quick buttons, Contact Us and social links. */}
          <div className="kh__mobile">
            {mobileButtons.length ? (
              <div className="kh__mobile-row">
                {mobileButtons
                  .filter((b) => !(cta && b.url === cta.url))
                  .map((b) => (
                    <a className={`kh__mobile-btn${b.url.startsWith('tel:') ? ' kh__mobile-btn--plain' : ''}`} href={hrefOf(b.url)} key={b.url}>
                      {b.label}
                    </a>
                  ))}
              </div>
            ) : null}
            {cta ? (
              <SmartLink className="kh-btn kh-btn--block" href={cta.url}>
                {cta.label}
                <Arrow />
              </SmartLink>
            ) : null}
            <SocialIcons className="kh__social" links={social} />
          </div>
        </nav>

        <div className="kh__actions">
          <button
            aria-expanded={searchOpen}
            aria-label="Search"
            className={`kh__search-btn${searchOpen ? ' is-active' : ''}`}
            onClick={() => {
              setOpen(null)
              setSearchOpen((v) => !v)
            }}
            type="button"
          >
            <SearchIcon />
          </button>
          {call ? (
            <a className="kh__call" href={telHref(call.number)}>
              <span className="kh__call-title">{call.title}</span>
              <span className="kh__call-number">{call.display}</span>
            </a>
          ) : null}
          {cta ? (
            <SmartLink className="kh-btn" href={cta.url}>
              {cta.label}
              <Arrow />
            </SmartLink>
          ) : null}
        </div>

        <button
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="kh__burger"
          onClick={() => {
            setOpen(null)
            setMobileOpen((v) => !v)
          }}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {searchOpen ? (
        <div className="kh-search">
          <div className="kh-search__inner">
            <form action="/search/" className="kh-search__form" role="search">
              <input aria-label="Search" autoFocus name="q" placeholder={search.placeholder} type="search" />
              <button aria-label="Search" type="submit">
                <Arrow />
              </button>
            </form>
            <button aria-label="Close search" className="kh-search__close" onClick={() => setSearchOpen(false)} type="button">
              <CloseIcon />
            </button>
            {search.quickLinks.length ? (
              <div className="kh-search__quick">
                <p className="kh-search__heading">Quick Links</p>
                <ul>
                  {search.quickLinks.map((l) => (
                    <li key={l.url + l.label}>
                      <SmartLink href={l.url}>
                        {l.label}
                        <Arrow />
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  )
}
