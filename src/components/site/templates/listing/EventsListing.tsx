import React from 'react'

import type { Media as MediaType, Webinar, WebinarStatus } from '@/payload-types'

import { getLinker, latest, type Archive, type ListingTemplate } from '@/lib/site/data'
import { docPath } from '@/lib/site/routes'
import { Carousel } from '@/sections/Carousel'
import '@/sections/sections.css'

import { DEFAULT_LISTING_IMAGE, mediaURL } from '../../Media'
import { Crumbs } from './Crumbs'
import { EventsTabs, type EventCard, type EventGroup } from './EventsTabs'
import './listing-layouts.css'

type Rel = number | { id: number } | null | undefined
const ids = (list: Rel[] | null | undefined) => new Set((list ?? []).map((r) => (r && typeof r === 'object' ? r.id : r)).filter((n): n is number => typeof n === 'number'))

/** Webinar Status slugs that show a badge on the card (Elementor loop item 94762), in badge order. */
const BADGES: { slug: string; label: string; icon: string; accent?: boolean }[] = [
  { slug: 'on-going', label: 'Upcoming', icon: '/icons/webinars/upcoming.svg', accent: true },
  { slug: 'on-demand', label: 'On Demand', icon: '/icons/webinars/on-demand.svg' },
  { slug: 'microsoft', label: 'Microsoft', icon: '/icons/webinars/microsoft.svg' },
  { slug: 'in-person', label: 'In Person', icon: '/icons/webinars/in-person.svg' },
]

const statusesOf = (w: Webinar) => (w.webinarStatus ?? []).filter((s): s is WebinarStatus => typeof s === 'object' && s !== null)

/** "December 3, 2026" (the date as entered, no time zone shift). */
const dateLabel = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : null

/** "11:00 am" (the time as entered). */
const timeLabel = (v?: string | null) =>
  v ? new Date(v).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).toLowerCase() : null

const matches = (w: Webinar, include: Set<number>, exclude: Set<number>) => {
  const mine = statusesOf(w).map((s) => s.id)
  if (include.size && !mine.some((id) => include.has(id))) return false
  return !mine.some((id) => exclude.has(id))
}

const time = (v?: string | null) => (v ? new Date(v).getTime() : null)

/**
 * Events & Webinars listing (Elementor "Events and Webinars Template" 59955): a carousel of the
 * upcoming webinars' banners, then tabs (Upcoming, On Demand, In Person) whose groups list webinar
 * cards by Webinar Status, with "View More". Everything is in the page; the tabs only show / hide.
 */
export async function EventsListing({ archive, template }: { archive: Archive; template: ListingTemplate }) {
  const linker = await getLinker()
  const { docs } = await latest('webinars', 300)
  const webinars = docs as Webinar[]
  const ev = template.events

  const card = (w: Webinar): EventCard => {
    const slugs = new Set(statusesOf(w).map((s) => s.slug))
    const date = dateLabel(w.webinar_date)
    const start = timeLabel(w.start_time)
    return {
      id: w.id,
      href: docPath(linker, 'webinars', w),
      title: w.title,
      image: mediaURL(w.featuredImage as MediaType, 'medium') ?? DEFAULT_LISTING_IMAGE,
      imageAlt: (w.featuredImage as MediaType | null)?.alt ?? '',
      badges: BADGES.filter((b) => slugs.has(b.slug)).map(({ label, icon, accent }) => ({ label, icon, accent })),
      date: date ?? 'To Be Announced',
      time: start ?? 'To Be Announced',
      zone: start && w.time_zone ? `(${w.time_zone})` : '',
      // kanerika.com: recordings say "Watch On Demand", dated upcoming events "Register Now".
      button: slugs.has('on-demand') ? 'Watch On Demand' : slugs.has('on-going') && date ? 'Register Now' : 'Learn More',
    }
  }

  const tabs = (ev?.tabs ?? []).map((tab) => ({
    label: tab.label,
    groups: (tab.groups ?? []).map((g): EventGroup => {
      const list = webinars.filter((w) => matches(w, ids(g.include as Rel[]), ids(g.exclude as Rel[])))
      list.sort((a, b) => {
        const ta = time(a.webinar_date)
        const tb = time(b.webinar_date)
        if (ta === null || tb === null) return ta === tb ? (g.soonestFirst ? a.id - b.id : 0) : ta === null ? 1 : -1
        return g.soonestFirst ? ta - tb : tb - ta
      })
      return { heading: g.heading ?? '', perPage: g.perPage || 9, cards: list.map(card) }
    }),
  }))

  const c = ev?.carousel
  const slides =
    c?.show === false
      ? []
      : webinars.filter((w) => w.carousel_image && matches(w, ids(c?.include as Rel[]), ids(c?.exclude as Rel[])))

  return (
    <div className="blx blx--events">
      <Crumbs label={archive.term.name} />
      <h1 className="bl-sr">{archive.term.name}</h1>
      {slides.length ? (
        <section className="blx-ev-car">
          <div className="ks-wrap">
            <Carousel arrows={slides.length > 1} autoplay={c?.autoplay ?? 5} className="blx-ev-car__car" label="Upcoming webinars" perView={{ desktop: 1, tablet: 1, mobile: 1 }}>
              {slides.map((w) => {
                const desktop = mediaURL(w.carousel_image as MediaType)
                const mobile = mediaURL(w.carousel_image_mobile as MediaType) ?? desktop
                return (
                  <a className="blx-ev-car__slide" href={docPath(linker, 'webinars', w)} key={w.id}>
                    <picture>
                      {mobile && mobile !== desktop ? <source media="(max-width: 767px)" srcSet={mobile} /> : null}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img alt={(w.carousel_image as MediaType | null)?.alt || w.title} src={desktop ?? ''} />
                    </picture>
                  </a>
                )
              })}
            </Carousel>
          </div>
        </section>
      ) : null}
      {tabs.length ? (
        <section className="blx-ev">
          <div className="ks-wrap">
            <EventsTabs tabs={tabs} />
          </div>
        </section>
      ) : null}
    </div>
  )
}
