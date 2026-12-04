import Link from 'next/link'
import React from 'react'

import type { Media as MediaType, Webinar } from '@/payload-types'
import { getListingCrumb } from '@/lib/site/data'

import { Media, mediaURL } from '../../Media'
import { hasText, RichText } from '../../RichText'
import { WebinarForm } from './WebinarForm'
import './webinar.css'

const CONSENT =
  'I agree to receive marketing messages from Kanerika via automated calls, texts, or emails. This isn’t required for purchase and I can opt out anytime.'

const Chevron = () => (
  <svg aria-hidden="true" className="wb-crumbs__sep" height="13" viewBox="0 0 8 13" width="8">
    <path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)

// The calendar and clock icons of kanerika.com's webinar pages.
const Calendar = () => (
  <svg aria-hidden="true" className="wb-when__cal" fill="none" height="18" viewBox="0 0 18 21" width="18">
    <path
      d="M2 20.5c-.55 0-1.02-.2-1.41-.59A1.93 1.93 0 0 1 0 18.5v-14c0-.55.2-1.02.59-1.41C.98 2.7 1.45 2.5 2 2.5h1v-2h2v2h8v-2h2v2h1c.55 0 1.02.2 1.41.59.39.39.59.86.59 1.41v14c0 .55-.2 1.02-.59 1.41-.39.39-.86.59-1.41.59H2Zm0-2h14v-10H2v10Zm0-12h14v-2H2v2Z"
      fill="currentColor"
    />
  </svg>
)
const Clock = () => (
  <svg aria-hidden="true" className="wb-when__clock" fill="none" height="20" viewBox="0 0 24 24" width="20">
    <path
      d="M14.55 16.55 11 13V8h2v4.18l2.95 2.95-1.4 1.42ZM11 6V4h2v2h-2Zm7 7v-2h2v2h-2Zm-7 7v-2h2v2h-2Zm-7-7v-2h2v2H4Zm8 9a9.74 9.74 0 0 1-3.9-.79 10.1 10.1 0 0 1-3.18-2.13 10.1 10.1 0 0 1-2.13-3.18A9.74 9.74 0 0 1 2 12c0-1.38.26-2.68.79-3.9a10.1 10.1 0 0 1 2.13-3.18A10.1 10.1 0 0 1 8.1 2.79 9.74 9.74 0 0 1 12 2c1.38 0 2.68.26 3.9.79a10.1 10.1 0 0 1 3.18 2.13 10.1 10.1 0 0 1 2.13 3.18c.53 1.22.79 2.52.79 3.9s-.26 2.68-.79 3.9a10.1 10.1 0 0 1-2.13 3.18 10.1 10.1 0 0 1-3.18 2.13A9.74 9.74 0 0 1 12 22Zm0-2c2.23 0 4.13-.78 5.68-2.33C19.23 16.13 20 14.23 20 12s-.78-4.13-2.33-5.68C16.13 4.78 14.23 4 12 4s-4.13.78-5.68 2.33C4.78 7.88 4 9.77 4 12s.78 4.13 2.33 5.68C7.88 19.23 9.77 20 12 20Z"
      fill="currentColor"
    />
  </svg>
)

const UTC = { timeZone: 'UTC' } as const
const longDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { ...UTC, month: 'long', day: 'numeric', year: 'numeric' }) : '')
/** "11:00 am" (times of day are stored as UTC on 1 Jan 1970, see the webinar import). */
const clock = (v?: string | null) =>
  v ? new Date(v).toLocaleTimeString('en-US', { ...UTC, hour: 'numeric', minute: '2-digit' }).replace(/\s?(AM|PM)$/, (_, m: string) => ` ${m.toLowerCase()}`) : ''

const slugsOf = (rels: Webinar['webinarStatus']) =>
  (rels ?? []).map((r) => (r && typeof r === 'object' ? (r as { slug?: string | null }).slug : null)).filter(Boolean) as string[]

/** On-demand: status "On Demand", or (no status) the webinar day has passed. */
export const isOnDemand = (w: Webinar) => {
  const status = slugsOf(w.webinarStatus)
  if (status.includes('on-demand')) return true
  if (status.length) return false
  return Boolean(w.webinar_date && new Date(w.webinar_date).getTime() + 86_400_000 < Date.now())
}

export const SPEAKERS_SHORTCODE = '[webinar_speakers]'

type LexNode = { type?: string; text?: string; children?: LexNode[] }
const nodeText = (n: LexNode): string => (n.text ?? '') + (n.children ?? []).map(nodeText).join('')

/**
 * Splits rich text at the first top-level paragraph (or Shortcode block) that holds only the
 * shortcode (that node itself is dropped). [content, null] when the shortcode is not there.
 */
function splitAtShortcode(content: Webinar['content'], code: string): [Webinar['content'], Webinar['content'] | null] {
  const children = (content?.root?.children ?? []) as LexNode[]
  // A paragraph holding only the shortcode, or a "Shortcode" block (block library) with it.
  const at = children.findIndex((n) => {
    const block = (n as { fields?: { blockType?: string; code?: string } }).fields
    if (n.type === 'block' && block?.blockType === 'shortcode') return (block.code ?? '').trim() === code
    return nodeText(n).trim() === code
  })
  if (!content || at < 0) return [content, null]
  const part = (nodes: LexNode[]) => ({ ...content, root: { ...content.root, children: nodes } }) as Webinar['content']
  return [part(children.slice(0, at)), part(children.slice(at + 1))]
}

type Speaker = { photo?: number | MediaType | null; name: string; role?: string | null; bio?: string | null }

function Speakers({ heading, speakers }: { heading: string; speakers: Speaker[] }) {
  return (
    <section className="wb-speakers">
      <h3 className="wb-h">{heading}</h3>
      {speakers.map((s, i) => (
        <div className="wb-speaker" key={`${s.name}-${i}`}>
          <div className="wb-speaker__photo">
            <Media media={s.photo} size="medium" />
          </div>
          <div className="wb-speaker__text">
            <p>
              <strong>{s.name}</strong>
              {s.role ? ` | ${s.role}` : null}
            </p>
            {(s.bio ?? '')
              .split(/\n{2,}/)
              .filter((p) => p.trim())
              .map((p, j) => (
                <p key={j}>{p.trim()}</p>
              ))}
          </div>
        </div>
      ))}
    </section>
  )
}

/**
 * A webinar page, laid out like kanerika.com's "ongoing / ondemand webinar details" (Elementor
 * templates 55710 / 55797, and the webinars built from copies of them): breadcrumbs; the banner,
 * title, date and time, the Content, then the speakers (or where [webinar_speakers] is in the
 * Content); beside them the sticky "Register" form (upcoming) or "Watch Now" form (on demand).
 * The banner is the Featured Image. No previous / next links.
 */
export async function WebinarPage({ webinar }: { webinar: Webinar }) {
  const listing = (await getListingCrumb('webinars')) ?? { label: 'Events and Webinars', href: '/resources/events-and-webinars/' }
  const onDemand = isOnDemand(webinar)
  const date = longDate(webinar.webinar_date)
  const start = clock(webinar.start_time)
  const end = clock(webinar.end_time)
  const zone = webinar.time_zone?.trim()
  const timeText = start ? `${start}${end ? ` - ${end}` : ''}${zone ? ` (${zone})` : ''}` : ''
  const speakers = (webinar.speakers ?? []).filter((s) => s?.name) as Speaker[]
  const banner = webinar.featuredImage as MediaType | number | null | undefined
  // [webinar_speakers] in the Content places the speakers there; otherwise they follow the Content.
  const [before, after] = splitAtShortcode(webinar.content, SPEAKERS_SHORTCODE)
  const speakersBlock = speakers.length ? (
    <Speakers heading={webinar.speakers_heading || (speakers.length > 1 ? 'Speakers' : 'Speaker')} speakers={speakers} />
  ) : null
  // Register form choices, as on kanerika.com: the webinar day and its start time.
  const slot = start ? `${start.replace(' ', '').toUpperCase()}${zone ? ` (${zone})` : ''}` : ''

  return (
    <article className="wb">
      <div className="wb-wrap">
        <nav aria-label="Breadcrumb" className="wb-crumbs">
          <Link href="/">Home</Link>
          <Chevron />
          <Link href={listing.href}>{listing.label}</Link>
          <Chevron />
          <span aria-current="page">{webinar.title}</span>
        </nav>
      </div>

      <div className="wb-wrap wb-cols">
        <div className="wb-main">
          {mediaURL(banner as MediaType) ? <Media className="wb-banner" media={banner} priority /> : null}
          <h1 className="wb-title">{webinar.title}</h1>
          <div className="wb-body">
            {date || timeText ? (
              <ul className="wb-when">
                {date ? (
                  <li>
                    <Calendar />
                    <span>{date}</span>
                  </li>
                ) : null}
                {timeText ? (
                  <li>
                    <Clock />
                    <span>{timeText}</span>
                  </li>
                ) : null}
              </ul>
            ) : null}
            <div className="wb-secs">
              {hasText(before) ? (
                <section className="wb-sec">
                  <RichText className="wb-rt" data={before} />
                </section>
              ) : null}
              {after ? speakersBlock : null}
              {after && hasText(after) ? (
                <section className="wb-sec">
                  <RichText className="wb-rt" data={after} />
                </section>
              ) : null}
              {after ? null : speakersBlock}
            </div>
          </div>
        </div>

        <aside className="wb-side wb-side--sticky">
          {onDemand ? (
            <div className="wb-box wb-box--watch">
              <p className="wb-box__title">Access the &quot;{webinar.title.trim()}&quot; Webinar Video</p>
              <WebinarForm consent={CONSENT} hasVideo={Boolean(webinar.webinar_video)} kind="watch" webinarId={webinar.id} />
            </div>
          ) : (
            <div className="wb-box wb-box--register">
              <h2 className="wb-box__title">{webinar.title}</h2>
              <WebinarForm consent={CONSENT} dates={date ? [date] : []} kind="register" times={slot ? [slot] : []} webinarId={webinar.id} />
            </div>
          )}
          <div aria-hidden="true" className="wb-side__spacer" />
        </aside>
      </div>
    </article>
  )
}
