import Link from 'next/link'
import React from 'react'

import type { Media as MediaType, User } from '@/payload-types'

import { faqPageSchema, jsonLd, type SchemaQA } from '@/blocks/faq/schema'
import { formatSiteDate } from '@/lib/site/siteDates'

import { Media } from './Media'
import { hasText, plainText, RichText } from './RichText'

type RT = Parameters<typeof RichText>[0]['data']

/** "August 12, 2026", like kanerika.com: Settings → General date format and timezone (siteDates.ts). */
export const formatDate = (value?: string | null, opts?: { dayOnly?: boolean }) => (value ? formatSiteDate(value, opts) || null : null)

export const nameOf = (rel: unknown): string | null => {
  if (!rel || typeof rel !== 'object') return null
  const r = rel as { name?: string | null; title?: string | null; email?: string }
  return r.name || r.title || null
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href="/">Home</Link>
        </li>
        {items.map((item) => (
          <li key={item.label}>{item.href ? <Link href={item.href}>{item.label}</Link> : <span>{item.label}</span>}</li>
        ))}
      </ol>
    </nav>
  )
}

/**
 * The ACF FAQ box below a post / page, with the page's FAQPage JSON-LD. `alsoInSchema`: questions of
 * FAQ blocks in the content, merged in so the page has one FAQPage (the content's RichText then
 * gets faqSchema={false}).
 */
export function FAQ({
  items,
  title = 'Frequently Asked Questions',
  alsoInSchema = [],
}: {
  items: { question?: string | null; answer?: RT }[]
  title?: string
  alsoInSchema?: SchemaQA[]
}) {
  const list = items.filter((i) => i.question)
  if (!list.length) return null
  const schema = faqPageSchema([...list.map((i) => ({ question: String(i.question), answer: plainText(i.answer) })), ...alsoInSchema])
  return (
    <section className="faq">
      <h2>{title}</h2>
      {list.map((item, i) => (
        <details key={i} className="faq__item" open={i === 0}>
          <summary>{item.question}</summary>
          {hasText(item.answer) ? <RichText data={item.answer} /> : null}
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    </section>
  )
}

/** YouTube / Vimeo URL -> embeddable player. Other URLs become a plain link. */
export function VideoEmbed({ url, title }: { url?: string | null; title: string }) {
  if (!url) return null
  let src: string | null = null
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\.|^m\./, '')
    if (host === 'youtu.be') src = `https://www.youtube.com/embed/${u.pathname.slice(1)}`
    else if (host === 'youtube.com') {
      const id = u.searchParams.get('v') ?? u.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1]
      if (id) src = `https://www.youtube.com/embed/${id}`
    } else if (host === 'vimeo.com') src = `https://player.vimeo.com/video/${u.pathname.split('/').filter(Boolean)[0]}`
  } catch {
    return null
  }
  if (!src) {
    return (
      <p>
        <a href={url} target="_blank" rel="noopener noreferrer">
          Watch the video
        </a>
      </p>
    )
  }
  return (
    <div className="video">
      <iframe src={src} title={title} loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
    </div>
  )
}

/** A post's author or reviewer: photo, name, designation, bio and their author page (or LinkedIn). */
export function AuthorBox({ author, heading }: { author: number | User | null | undefined; heading?: string }) {
  if (!author || typeof author !== 'object') return null
  const profile = author.slug ? `/author/${author.slug}/` : null
  return (
    <aside className="author-box">
      {author.author_profile_picture && typeof author.author_profile_picture === 'object' ? (
        <Media media={author.author_profile_picture as MediaType} size="thumbnail" className="author-box__photo" />
      ) : (
        // Authors without a profile picture get the default one.
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" className="author-box__photo" height={96} src="/brand/default-avatar.svg" width={96} />
      )}
      <div>
        {heading ? <p className="author-box__heading">{heading}</p> : null}
        <p className="author-box__name">{author.name ?? 'Kanerika'}</p>
        {author.designation ? <p className="author-box__role">{author.designation}</p> : null}
        {author.bio ? <p className="author-box__bio">{author.bio}</p> : null}
        {profile ? (
          <Link className="author-box__link" href={profile}>
            View Profile ⇒
          </Link>
        ) : author.author_linkedin_url ? (
          <a className="author-box__link" href={author.author_linkedin_url} rel="noopener noreferrer" target="_blank">
            LinkedIn
          </a>
        ) : null}
      </div>
    </aside>
  )
}

export function Card({ href, title, image, eyebrow, text }: { href: string; title: string; image?: number | MediaType | null; eyebrow?: string | null; text?: string | null }) {
  return (
    <Link href={href} className="card">
      <div className="card__image">
        <Media media={image} size="medium" />
      </div>
      <div className="card__body">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h3>{title}</h3>
        {text ? <p className="card__text">{text}</p> : null}
        <span className="card__more">Read more →</span>
      </div>
    </Link>
  )
}

export function DownloadCTA({ href, label, text }: { href?: string | null; label: string; text?: string | null }) {
  if (!href) return null
  return (
    <div className="download-cta">
      {text ? <p>{text}</p> : null}
      <a className="btn btn--accent" href={href} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    </div>
  )
}
