import { GET_STARTED_CONTAINER, GlobalContainer } from '@/sections/RenderSections'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import type { CaseStudy, Checklist, DataSheet, Media as MediaType, Post, User } from '@/payload-types'
import type { Where } from 'payload'

import { getLinker, getPayloadClient, getTerms, latest, withDescendants, type Archive, type ListingTemplate } from '@/lib/site/data'
import { docPath } from '@/lib/site/routes'

import { formatDate } from '../blocks'
import { Media, mediaURL } from '../Media'
import { SmartLink } from '../SmartLink'
import { FilterSelect } from './FilterSelect'
import { EventsListing } from './listing/EventsListing'
import { GlossaryListing } from './listing/GlossaryListing'
import { SidebarListing } from './listing/SidebarListing'
import { VideoTabsListing } from './listing/VideoTabsListing'
import { YouTubeFeedServer } from '../YouTubeFeed/YouTubeFeedServer'
import '../YouTubeFeed/youtube-feed.css'
import './listing-page.css'

type Query = Record<string, string | string[] | undefined>
type Term = { id: number; name: string; slug: string }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

/** "September 3rd", like the YouTube feed on kanerika.com. */
const shortDate = (value?: string | null) => {
  if (!value) return null
  const d = new Date(value)
  const day = d.getUTCDate()
  const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th'
  return `${d.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })} ${day}${suffix}`
}

/** YouTube link -> video id (watch?v=, youtu.be/, /embed/, /shorts/). */
const youtubeId = (url: string) => {
  try {
    const u = new URL(url)
    if (u.hostname.endsWith('youtu.be')) return u.pathname.slice(1) || null
    return u.searchParams.get('v') ?? u.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] ?? null
  } catch {
    return null
  }
}

/** Page numbers like WordPress with "shorten": 1 2 3 … 191, or 1 … 4 5 6 … 191. */
const pageList = (current: number, total: number): (number | '…')[] => {
  const pages = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total))
  if (current <= 3) [2, 3].forEach((n) => n <= total && pages.add(n))
  const sorted = [...pages].sort((a, b) => a - b)
  return sorted.flatMap((n, i) => (i && n - sorted[i - 1] > 1 ? (['…', n] as const) : ([n] as const)))
}

const Arrow = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 16" width="14">
    <path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)

const authorOf = (post: Post) => (post.author && typeof post.author === 'object' ? (post.author as User) : null)

/** One of the three "Latest Articles" cards: the first with the image, the other two text only. */
function LatestCard({ post, href, withImage }: { post: Post; href: string; withImage?: boolean }) {
  return (
    <article className={`bl-latest__card${withImage ? ' bl-latest__card--main' : ''}`}>
      {withImage && post.featuredImage ? (
        <div className="bl-latest__image">
          <Media media={post.featuredImage as MediaType} priority size="large" />
        </div>
      ) : null}
      <div className="bl-latest__text">
        <p className="bl-latest__date">{formatDate(post.publishedAt)}</p>
        <h3 className="bl-latest__title">
          <Link className="bl-stretch" href={href}>
            {post.title}
          </Link>
        </h3>
        {post.excerpt ? <p className="bl-latest__excerpt">{post.excerpt}</p> : null}
        <span className="bl-more">
          Read More <Arrow />
        </span>
      </div>
    </article>
  )
}

/** Picture for authors who have no profile picture. */
const DEFAULT_AVATAR = '/brand/default-avatar.svg'

/** Blog grid card (Elementor loop item 143392): image, author photo, name and date, title. */
function PostCard({ post, href, photo }: { post: Post; href: string; photo: string | null }) {
  const author = authorOf(post)
  return (
    <article className="bl-card">
      <div className="bl-card__image">
        <Media fallback media={post.featuredImage as MediaType} size="medium" />
      </div>
      <div className="bl-card__meta">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" className="bl-card__avatar" height={48} loading="lazy" src={photo} width={48} />
        ) : null}
        <p>
          {author?.name ? <span className="bl-card__author">{author.name}</span> : null}
          <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
        </p>
      </div>
      <h3 className="bl-card__title">
        <Link className="bl-stretch" href={href}>
          {post.title}
        </Link>
      </h3>
    </article>
  )
}

/** Case study grid card (Elementor loop item 10354): title, "Read Case Study →", then the image. */
function CaseCard({ item, href, buttonLabel }: { item: CaseStudy; href: string; buttonLabel: string }) {
  return (
    <article className="bl-case">
      <h3 className="bl-case__title">
        <Link className="bl-stretch" href={href}>
          {item.title}
        </Link>
      </h3>
      <span className="bl-case__more">
        {buttonLabel} <Arrow />
      </span>
      <div className="bl-case__image">
        <Media fallback media={item.featuredImage as MediaType} size="medium" />
      </div>
    </article>
  )
}

/** Resource card (Elementor loop items 12310 and 39221: Whitepapers, Newsroom…): image, title, outlined button (none when the label is empty). */
function ResourceCard({ item, href, buttonLabel }: { item: Item; href: string; buttonLabel: string }) {
  return (
    <article className="bl-res">
      <div className="bl-res__image">
        <Media fallback media={item.featuredImage as MediaType} size="medium" />
      </div>
      <div className="bl-res__body">
        <h3 className="bl-res__title">
          <Link className="bl-stretch" href={href}>
            {item.title}
          </Link>
        </h3>
        {buttonLabel ? (
          <span className="bl-res__btn">
            {buttonLabel} <Arrow />
          </span>
        ) : null}
      </div>
    </article>
  )
}

/** Info card (Elementor loop items 77851 and 81510: Infographics, Datasheets, Checklists): image, date, title, Read More. */
export function InfoCard({ item, href, buttonLabel }: { item: Item; href: string; buttonLabel: string }) {
  return (
    <article className="bl-info">
      <div className="bl-info__image">
        <Media fallback media={item.featuredImage as MediaType} size="medium" />
      </div>
      <div className="bl-info__body">
        {item.publishedAt ? (
          <time className="bl-info__date" dateTime={item.publishedAt}>
            {formatDate(item.publishedAt)}
          </time>
        ) : null}
        <h3 className="bl-info__title">
          <Link className="bl-stretch" href={href}>
            {item.title}
          </Link>
        </h3>
        {buttonLabel ? (
          <span className="bl-info__more">
            {buttonLabel} <Arrow />
          </span>
        ) : null}
      </div>
    </article>
  )
}

type Item = Post | CaseStudy | DataSheet | Checklist
const SOURCES = ['posts', 'case-studies', 'data-sheets', 'checklists'] as const

/** Breadcrumbs and the banner (when the template has a banner heading): the top of every listing layout. */
export function ListingHead({ archive, banner }: { archive: Archive; banner: ListingTemplate['banner'] }) {
  const bannerImage = mediaURL(banner?.image as MediaType, 'large')
  const bannerImageMobile = mediaURL(banner?.imageMobile as MediaType, 'large')
  return (
    <>
      <div className="container">
        <nav aria-label="Breadcrumb" className="bl-crumbs">
          <Link href="/">Home</Link>
          <svg aria-hidden="true" height="10" viewBox="0 0 8 12" width="7">
            <path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <span aria-current="page">{archive.term.name}</span>
        </nav>
      </div>

      {banner?.heading ? (
        <section className="bl-banner">
          <div className="container">
            <div
              className={`bl-banner__box${bannerImage ? '' : ' bl-banner__box--plain'}`}
              style={{
                ...(bannerImage ? { backgroundImage: `url(${bannerImage})` } : {}),
                ...(bannerImageMobile ? { ['--bl-banner-img-m' as string]: `url(${bannerImageMobile})` } : {}),
                ...(banner.height ? { ['--bl-banner-h' as string]: `${banner.height}px` } : {}),
              }}
            >
              <div className="bl-banner__text">
                {banner.eyebrow ? <p className="bl-banner__eyebrow">{banner.eyebrow}</p> : null}
                <h1 className="bl-banner__heading">{banner.heading}</h1>
                {banner.buttonLabel ? (
                  <SmartLink className="bl-banner__btn" href={banner.buttonUrl || '#listing-grid'}>
                    {banner.buttonLabel} <Arrow />
                  </SmartLink>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </>
  )
}

/**
 * A category's listing page (Reuse Templates > Listing page), replicating the Elementor archive
 * templates on kanerika.com: Blogs (Latest Articles, grid with author cards, video library), Case
 * Studies (banner, intro, CTA band, three filters, case study cards, contact form) and the others.
 * Each section shows only when the template fills it in. Filters are plain links
 * (?industries=a,b&service=c&domain=d), so the grid works without JavaScript.
 */
export async function ListingPage({ archive, query, template }: { archive: Archive; query: Query; template: ListingTemplate }) {
  // Layouts other than the card grid (src/collections/listingLayouts.ts).
  if (template.layout === 'events') return <EventsListing archive={archive} template={template} />
  if (template.layout === 'glossary') return <GlossaryListing archive={archive} template={template} />
  if (template.layout === 'sidebar') return <SidebarListing archive={archive} template={template} />
  if (template.layout === 'videos') return <VideoTabsListing archive={archive} template={template} />
  const linker = await getLinker()
  const source = SOURCES.find((s) => s === template.source) ?? 'posts'
  const perPage = Math.min(48, Math.max(3, template.perPage || 6))
  const card = template.cardStyle || (source === 'posts' ? 'blog' : 'case')
  const f = template.filters
  const filtersOn = f?.show !== false

  const [industries, services, domains]: Term[][] = await Promise.all([
    filtersOn && f?.industries !== false ? getTerms('industries') : [],
    filtersOn && f?.services !== false ? getTerms('services') : [],
    filtersOn && f?.domains ? getTerms('domains') : [],
  ])
  const chosenIndustries = one(query.industries).split(',').filter((s) => industries.some((t) => t.slug === s))
  const chosenService = services.find((t) => t.slug === one(query.service)) ?? null
  const chosenDomain = domains.find((t) => t.slug === one(query.domain)) ?? null

  // Posts are listed by category; other content types list all their published items.
  const scope: Where = source === 'posts' ? { categories: { in: withDescendants(linker, archive.term.id) } } : {}
  const filtered: Where = {
    and: [
      scope,
      ...chosenIndustries.map((slug) => ({ industries: { in: [industries.find((t) => t.slug === slug)!.id] } })),
      ...(chosenService ? [{ services: { in: [chosenService.id] } }] : []),
      ...(chosenDomain ? [{ domains: { in: [chosenDomain.id] } }] : []),
    ],
  }

  const showLatest = source === 'posts' && Boolean(template.latestHeading)
  const [newest, grid] = await Promise.all([
    showLatest ? latest('posts', 3, scope) : null,
    latest(source, perPage, filtered, archive.page),
  ])
  if (archive.page > 1 && !grid.docs.length) notFound()

  // Blog cards: author photos, in one query for the whole grid.
  const photos = new Map<number, string>()
  if (source === 'posts') {
    const ids = [...new Set((grid.docs as Post[]).map((p) => authorOf(p)?.author_profile_picture).filter((v): v is number => typeof v === 'number'))]
    if (ids.length) {
      const payload = await getPayloadClient()
      const { docs } = await payload.find({ collection: 'media', where: { id: { in: ids } }, depth: 0, limit: ids.length, overrideAccess: true })
      for (const m of docs) {
        const url = mediaURL(m, 'thumbnail')
        if (url) photos.set(m.id, url)
      }
    }
  }
  /** The author's photo; authors without one get the default picture. No author: no picture. */
  const photoOf = (p: Post) => {
    const author = authorOf(p)
    if (!author) return null
    const pic = author.author_profile_picture
    const url = typeof pic === 'number' ? (photos.get(pic) ?? null) : mediaURL(pic as MediaType, 'thumbnail')
    return url ?? DEFAULT_AVATAR
  }

  /** URL of the listing with these filters, page 1 unless given. */
  const listHref = (opts: { industries?: string[]; service?: string | null; domain?: string | null; page?: number }) => {
    const params = new URLSearchParams()
    const ind = opts.industries ?? chosenIndustries
    const svc = opts.service === undefined ? chosenService?.slug : opts.service
    const dom = opts.domain === undefined ? chosenDomain?.slug : opts.domain
    if (ind.length) params.set('industries', ind.join(','))
    if (svc) params.set('service', svc)
    if (dom) params.set('domain', dom)
    const page = opts.page ?? 1
    const path = page > 1 ? `${archive.basePath}page/${page}/` : archive.basePath
    const qs = params.toString()
    return `${path}${qs ? `?${qs}` : ''}`
  }
  const toggle = (slug: string) =>
    listHref({ industries: chosenIndustries.includes(slug) ? chosenIndustries.filter((s) => s !== slug) : [...chosenIndustries, slug] })

  const videos = (template.videos?.items ?? []).map((v) => ({ ...v, vid: youtubeId(v.url) })).filter((v) => v.vid)
  const [main, ...side] = (newest?.docs ?? []) as Post[]
  const banner = template.banner
  const cta = template.cta
  const form = template.contactForm
  const headingIsH1 = !banner?.heading && !(showLatest && main)

  return (
    <div className={`bl bl--${source} bl--card-${card}${card === 'blog' ? '' : ' bl--filled'}`}>
      <ListingHead archive={archive} banner={banner} />

      {template.intro ? (
        <section className="bl-intro">
          <div className="container">
            <p>{template.intro}</p>
          </div>
        </section>
      ) : null}

      {showLatest && main ? (
        <section className="bl-latest">
          <div className="container">
            {banner?.heading ? (
              <h2 className="bl-latest__heading">{template.latestHeading}</h2>
            ) : (
              <h1 className="bl-latest__heading">{template.latestHeading}</h1>
            )}
            <div className="bl-latest__row">
              <LatestCard href={docPath(linker, 'posts', main)} post={main} withImage />
              {side.length ? (
                <div className="bl-latest__side">
                  {side.map((p) => (
                    <LatestCard href={docPath(linker, 'posts', p)} key={p.id} post={p} />
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
      {headingIsH1 ? <h1 className="bl-sr">{archive.term.name}</h1> : null}

      {cta?.heading ? (
        <section className="bl-cta">
          <div className="container">
            <div className="bl-cta__box">
              <div>
                <h2 className="bl-cta__heading">{cta.heading}</h2>
                {cta.text ? <p className="bl-cta__text">{cta.text}</p> : null}
              </div>
              {cta.buttonLabel && cta.buttonUrl ? (
                <SmartLink className="bl-cta__btn" href={cta.buttonUrl}>
                  {cta.buttonLabel}
                </SmartLink>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bl-list" id="blog-list">
        <div className="container" id="listing-grid">
          {template.gridHeading ? <h2 className="bl-list__heading">{template.gridHeading}</h2> : null}
          {industries.length || services.length || domains.length ? (
            <div className="bl-filters">
              <ul aria-label="Filter by industry" className="bl-chips">
                {industries.map((t) => {
                  const on = chosenIndustries.includes(t.slug)
                  return (
                    <li key={t.id}>
                      <Link aria-pressed={on} className="bl-chip" href={`${toggle(t.slug)}#blog-list`} rel="nofollow" scroll={false}>
                        {t.name}
                      </Link>
                    </li>
                  )
                })}
              </ul>
              <div className="bl-selects">
                {services.length ? (
                  <FilterSelect
                    allHref={`${listHref({ service: null })}#blog-list`}
                    allLabel={f?.servicesLabel || 'All Services'}
                    label="Filter by service"
                    options={services.map((t) => ({ label: t.name, href: `${listHref({ service: t.slug })}#blog-list`, value: t.slug }))}
                    value={chosenService?.slug ?? ''}
                  />
                ) : null}
                {domains.length ? (
                  <FilterSelect
                    allHref={`${listHref({ domain: null })}#blog-list`}
                    allLabel={f?.domainsLabel || 'All Business Functions'}
                    label="Filter by business function"
                    options={domains.map((t) => ({ label: t.name, href: `${listHref({ domain: t.slug })}#blog-list`, value: t.slug }))}
                    value={chosenDomain?.slug ?? ''}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          {grid.docs.length ? (
            <div className="bl-grid">
              {(grid.docs as Item[]).map((item) => {
                const href = docPath(linker, source, item)
                if (card === 'info') return <InfoCard buttonLabel={template.cardButtonLabel?.trim() ?? ''} href={href} item={item} key={item.id} />
                if (card === 'resource') return <ResourceCard buttonLabel={template.cardButtonLabel?.trim() ?? ''} href={href} item={item} key={item.id} />
                if (card === 'case') return <CaseCard buttonLabel={template.cardButtonLabel || 'Read Case Study'} href={href} item={item as CaseStudy} key={item.id} />
                return <PostCard href={href} key={item.id} photo={photoOf(item as Post)} post={item as Post} />
              })}
            </div>
          ) : (
            <p className="bl-empty">It seems we can’t find what you’re looking for.</p>
          )}

          {grid.totalPages > 1 ? (
            <nav aria-label="Pagination" className="bl-pages">
              {grid.hasPrevPage ? (
                <Link aria-label="Previous page" href={listHref({ page: archive.page - 1 })}>
                  &lt;
                </Link>
              ) : (
                <span aria-hidden="true">&lt;</span>
              )}
              {pageList(archive.page, grid.totalPages).map((n, i) =>
                n === '…' ? (
                  <span className="bl-pages__dots" key={`d${i}`}>
                    …
                  </span>
                ) : n === archive.page ? (
                  <span aria-current="page" className="bl-pages__current" key={n}>
                    {n}
                  </span>
                ) : (
                  <Link href={listHref({ page: n })} key={n}>
                    {n}
                  </Link>
                ),
              )}
              {grid.hasNextPage ? (
                <Link aria-label="Next page" href={listHref({ page: archive.page + 1 })}>
                  &gt;
                </Link>
              ) : (
                <span aria-hidden="true">&gt;</span>
              )}
            </nav>
          ) : null}
        </div>
      </section>

      {template.videos?.feed ? (
        <section className="bl-videos bl-videos--feed">
          <div className="container">
            {template.videos.heading ? <h2 className="bl-videos__heading">{template.videos.heading}</h2> : null}
            <YouTubeFeedServer feed={template.videos.feed} />
          </div>
        </section>
      ) : videos.length ? (
        <section className="bl-videos">
          <div className="container">
            {template.videos?.heading ? <h2 className="bl-videos__heading">{template.videos.heading}</h2> : null}
            <ul className="bl-videos__grid">
              {videos.map((v) => (
                <li className="bl-video" key={v.id ?? v.vid}>
                  <div className="bl-video__thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" height={720} loading="lazy" src={`/next/yt-thumb/${v.vid}`} width={1280} />
                    <span aria-hidden="true" className="bl-video__play" />
                  </div>
                  <p className="bl-video__meta">{[template.videos?.channel, shortDate(v.date)].filter(Boolean).join('  •  ')}</p>
                  <h3 className="bl-video__title">
                    <a className="bl-stretch" href={`https://www.youtube.com/watch?v=${v.vid}`} rel="noopener noreferrer" target="_blank">
                      {v.title}
                    </a>
                  </h3>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {form?.show ? <GlobalContainer slug={GET_STARTED_CONTAINER} /> : null}
    </div>
  )
}
