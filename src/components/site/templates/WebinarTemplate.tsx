import React from 'react'

import type { Webinar } from '@/payload-types'

import { Breadcrumbs, formatDate, nameOf, VideoEmbed } from '../blocks'
import { Media } from '../Media'
import { hasText, RichText } from '../RichText'

const time = (value?: string | null) =>
  value ? new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) : null

export function WebinarTemplate({ webinar }: { webinar: Webinar }) {
  const status = nameOf(webinar.webinarStatus?.find((s) => typeof s === 'object'))
  const date = formatDate(webinar.webinar_date)
  const start = time(webinar.start_time)
  const end = time(webinar.end_time)
  const upcoming = webinar.webinar_date ? new Date(webinar.webinar_date).getTime() > Date.now() - 86_400_000 : false

  return (
    <article>
      <header className="hero">
        <div className="container hero__split">
          <div>
            <Breadcrumbs items={[{ label: 'Events & Webinars', href: '/resources/events-and-webinars/' }, { label: webinar.title }]} />
            <p className="eyebrow eyebrow--light">{status ?? (upcoming ? 'Upcoming Webinar' : 'On-Demand Webinar')}</p>
            <h1>{webinar.title}</h1>
            <ul className="meta">
              {date ? <li>{date}</li> : null}
              {start ? <li>{[start, end].filter(Boolean).join(' – ')}{webinar.time_zone ? ` ${webinar.time_zone}` : ''}</li> : null}
            </ul>
            {webinar.microsoft_webinar_url && upcoming ? (
              <a href={webinar.microsoft_webinar_url} className="btn btn--accent" target="_blank" rel="noopener noreferrer">
                Register Now
              </a>
            ) : null}
          </div>
          <Media media={webinar.carousel_image ?? webinar.featuredImage} className="hero__image" priority />
        </div>
      </header>

      <div className="container layout-sidebar layout-sidebar--right section">
        <div className="article">
          <RichText data={webinar.intro_text} />
          <VideoEmbed url={webinar.webinar_video} title={webinar.title} />
          {hasText(webinar.learn_pointers) ? (
            <div className="panel panel--solution">
              <h2>What You Will Learn</h2>
              <RichText data={webinar.learn_pointers} />
            </div>
          ) : null}
          <RichText data={webinar.content} />
        </div>
        {hasText(webinar.speaker_title) || webinar.speaker_photo ? (
          <aside className="speaker">
            <p className="toc__title">Speaker</p>
            <Media media={webinar.speaker_photo} size="medium" />
            <RichText data={webinar.speaker_title} />
          </aside>
        ) : null}
      </div>
    </article>
  )
}
