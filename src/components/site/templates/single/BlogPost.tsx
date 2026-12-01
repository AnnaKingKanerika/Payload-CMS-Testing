import { GET_STARTED_CONTAINER, GlobalContainer } from '@/sections/RenderSections'
import Link from 'next/link'
import React from 'react'

import type { Media as MediaType, Post, User } from '@/payload-types'
import { faqBlockItems, faqPageSchema, jsonLd } from '@/blocks/faq/schema'
import { getLinker, getPayloadClient, isPreview, type SingleTemplate } from '@/lib/site/data'
import { docPath, postCategoryId, termPath } from '@/lib/site/routes'

import { formatDate } from '../../blocks'
import { Media, mediaURL } from '../../Media'
import { anchorId, headingsOf, plainText, RichText } from '../../RichText'
import { SmartLink } from '../../SmartLink'
import { BlogToc } from './BlogToc'
import { PostCard } from './articleParts'
import { RelatedCarousel } from './RelatedCarousel'
import { YouTube } from '@/sections/media'
import '../listing-page.css'
import './post-page.css'
import './blog-post.css'

const DEFAULT_AVATAR = '/brand/default-avatar.svg'
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://kanerika.com').replace(/\/$/, '')
const FAQ_HEADING = 'Frequently Asked Questions'

const Chevron = () => (
  <svg aria-hidden="true" className="pp-crumbs__sep" height="13" viewBox="0 0 8 13" width="8">
    <path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)

const ArrowRight = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 14" width="16">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/** Public details of an author / reviewer (no e-mail or account data). */
type Person = { name: string; designation?: string | null; bio?: string | null; photo: string; profile?: string | null }

async function person(rel: unknown): Promise<Person | null> {
  const id = rel && typeof rel === 'object' ? (rel as { id: number }).id : (rel as number | null | undefined)
  if (!id) return null
  const payload = await getPayloadClient()
  const u = (await payload.findByID({ collection: 'users', id, depth: 1, overrideAccess: true }).catch(() => null)) as User | null
  if (!u?.name) return null
  return {
    name: u.name,
    designation: u.designation,
    bio: (u as { bio?: string | null }).bio,
    photo: mediaURL(u.author_profile_picture as MediaType | null, 'thumbnail') ?? mediaURL(u.author_profile_picture as MediaType | null) ?? DEFAULT_AVATAR,
    // "View Profile" opens their author page, as on kanerika.com.
    profile: u.slug ? `/author/${u.slug}/` : u.author_linkedin_url,
  }
}

/** Newest posts of the same category (the related resources carousel). */
async function relatedPosts(post: Post, categoryId: number | null, count: number) {
  if (!categoryId) return []
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const { docs } = await payload.find({
    collection: 'posts',
    where: {
      and: [{ categories: { in: [categoryId] } }, { id: { not_equals: post.id } }, ...(draft ? [] : [{ _status: { equals: 'published' } }])],
    },
    sort: '-publishedAt',
    limit: count,
    depth: 1,
    draft,
    overrideAccess: true,
    select: { title: true, slug: true, categories: true, publishedAt: true, featuredImage: true } as never,
  })
  return docs as Post[]
}

/** "15 min read": the post's Read time, else its words at 200 a minute (as kanerika.com counts). */
export const readTime = (post: Post) => {
  if (post.read_time && post.read_time > 0) return post.read_time
  const words = plainText(post.content as never).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

function PersonBox({ heading, person: p, profileLabel }: { heading: string; person: Person; profileLabel: string }) {
  return (
    <div className="bp-person">
      <p className="bp-person__heading">{heading}</p>
      <div className="bp-person__row">
        {p.profile?.startsWith('/') ? (
          <Link aria-hidden="true" href={p.profile} tabIndex={-1}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={p.name} className="bp-person__photo" height={120} loading="lazy" src={p.photo} width={120} />
          </Link>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt={p.name} className="bp-person__photo" height={120} loading="lazy" src={p.photo} width={120} />
        )}
        <div className="bp-person__text">
          <p className="bp-person__name">
            <strong>{p.name}</strong>
            {p.designation ? <span> | {p.designation}</span> : null}
          </p>
          {p.bio ? <p className="bp-person__bio">{p.bio}</p> : null}
          {p.profile?.startsWith('/') ? (
            <Link className="bp-person__link" href={p.profile}>
              {profileLabel}
            </Link>
          ) : p.profile ? (
            <a className="bp-person__link" href={p.profile} rel="noopener noreferrer" target="_blank">
              {profileLabel}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/**
 * Blog post (Elementor "blog details" 5614, cleaned up: the hidden duplicate title / banner and
 * the background video are left out). Breadcrumbs; a sticky left column with the table of contents,
 * "Add to Preferred Sources" and share links; the title, read time, date, author and "Submit Guest
 * Post"; the banner; the content and its FAQ; the author and reviewer; related resources with a
 * "Write for Us" card; the contact section.
 */
export async function BlogPost({ post, template, variant = 'blog' }: { post: Post; template: SingleTemplate; variant?: 'blog' | 'listing' }) {
  // "listing": Elementor Single Post #94495 ("Listing Blogs" posts): the title, meta line and banner
  // span the page above the columns, and related posts are a 3-card grid.
  const listing = variant === 'listing'
  const t = (template.blog ?? {}) as NonNullable<SingleTemplate['blog']>
  const linker = await getLinker()
  const categoryId = postCategoryId(post, linker)
  const category = categoryId ? linker.categories.get(categoryId) : undefined
  const path = docPath(linker, 'posts', post)
  const shareUrl = encodeURIComponent(`${SITE}${path}`)
  const shareText = encodeURIComponent(post.title)

  const faqItems = post.faq_toggle_button ? (post.faq_data_v1 ?? []).filter((f) => f.faq_question_v2) : []
  const contentHeadings = headingsOf(post.content)
  // The content often ends with its own "Frequently Asked Questions" heading (where WordPress put
  // the FAQ shortcode): then the questions go under it and no second heading is added.
  const contentHasFaqHeading = contentHeadings.some((h) => /frequently asked questions|^faqs?$/i.test(h.text))
  const toc = [...contentHeadings, ...(faqItems.length && !contentHasFaqHeading ? [{ id: anchorId(FAQ_HEADING), text: FAQ_HEADING }] : [])]
  const [author, reviewer, related] = await Promise.all([
    person(post.author),
    person(post.reviewed_by),
    relatedPosts(post, categoryId, t.relatedCount || 6),
  ])
  const schema = faqItems.length
    ? faqPageSchema([
        ...faqItems.map((f) => ({ question: String(f.faq_question_v2), answer: plainText(f.faq_answer_v2 as never) })),
        ...faqBlockItems(post.content),
      ])
    : null
  const promo = listing ? null : t.promo
  const contact = t.contact

  const head = (
    <>
      <header className="bp-head">
        <h1 className="bp-title">{post.title}</h1>
        <div className="bp-meta">
          <ul className="bp-meta__list">
            <li>{readTime(post)} min read</li>
            {post.publishedAt ? (
              <li>
                on <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              </li>
            ) : null}
            {author ? (
              <li>
                <a className="bp-meta__author" href="#author-section">
                  by {author.name}
                </a>
              </li>
            ) : null}
          </ul>
          {t.guestLabel && t.guestUrl ? (
            <SmartLink className="bp-guest" href={t.guestUrl}>
              {t.guestLabel} <ArrowRight />
            </SmartLink>
          ) : null}
        </div>
      </header>

      {post.featuredImage ? (
        <div className="bp-banner">
          <Media media={post.featuredImage as MediaType} priority size="large" />
        </div>
      ) : null}
    </>
  )

  return (
    <article className={`pp bp${listing ? ' bp--listing' : ''}`}>
      <div className="container pp-wrap bp-wrap">
        <nav aria-label="Breadcrumb" className="pp-crumbs pp-crumbs--wp bp-crumbs">
          <Link href="/">Home</Link>
          <Chevron />
          {category ? (
            <>
              <Link href={termPath(linker, 'categories', category)}>{category.name}</Link>
              <Chevron />
            </>
          ) : null}
          <span aria-current="page">{post.title}</span>
        </nav>

        {listing ? <div className="bp-top">{head}</div> : null}

        <div className="bp-cols">
          <aside className="bp-side">
            <div className="bp-side__sticky">
              <BlogToc items={toc} title={t.tocTitle || 'Table of Contents'} />
              {t.preferredSource !== false ? (
                <a
                  className="bp-pref"
                  href={`https://www.google.com/preferences/source?q=${encodeURIComponent(new URL(SITE).host)}`}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <svg aria-hidden="true" height="22" viewBox="0 0 48 48" width="22">
                    <path d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" fill="#FFC107" />
                    <path d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" fill="#FF3D00" />
                    <path d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" fill="#4CAF50" />
                    <path d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" fill="#1976D2" />
                  </svg>
                  Add to Preferred Sources
                </a>
              ) : null}
              <div className="bp-share">
                <p className="bp-share__title">{t.shareLabel || 'Social Share'}</p>
                <div className="bp-share__row">
                  <a aria-label="Share on Facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`} rel="noopener noreferrer" target="_blank">
                    <svg aria-hidden="true" height="26" viewBox="0 0 24 24" width="26">
                      <path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" fill="currentColor" />
                    </svg>
                  </a>
                  <a aria-label="Share on X" href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`} rel="noopener noreferrer" target="_blank">
                    <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24">
                      <path d="M18.2 2.3h3.4l-7.4 8.4 8.7 11.5h-6.8l-5.3-7-6.1 7H1.3l7.9-9L.8 2.3h7l4.8 6.4 5.6-6.4zm-1.2 17.9h1.9L6.9 4.2H4.9l12.1 16z" fill="currentColor" />
                    </svg>
                  </a>
                  <a aria-label="Share on LinkedIn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} rel="noopener noreferrer" target="_blank">
                    <svg aria-hidden="true" height="26" viewBox="0 0 24 24" width="26">
                      <path d="M20.4 2H3.6A1.6 1.6 0 0 0 2 3.6v16.8A1.6 1.6 0 0 0 3.6 22h16.8a1.6 1.6 0 0 0 1.6-1.6V3.6A1.6 1.6 0 0 0 20.4 2zM8 19H5V9.5h3V19zM6.5 8.2a1.7 1.7 0 1 1 0-3.5 1.7 1.7 0 0 1 0 3.5zM19 19h-3v-4.6c0-1.1 0-2.5-1.5-2.5S12.8 13 12.8 14.3V19h-3V9.5h2.9v1.3a3.2 3.2 0 0 1 2.9-1.6c3.1 0 3.6 2 3.6 4.7V19z" fill="currentColor" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </aside>

          <div className="bp-main">
            {listing ? null : head}

            <div className="bp-content">
              {/* One FAQPage per page: with the FAQ below, it also carries the FAQ blocks' questions. */}
              <RichText data={post.content} faqSchema={!schema} />
              {/* The post's "YouTube Video Link" (meta box): at the end of the article, HD preview, player on click. */}
              {post.youtube_video_link ? <YouTube className="bp-video" title={post.title} url={post.youtube_video_link} /> : null}
              {faqItems.length ? (
                <section className="bp-faq">
                  {contentHasFaqHeading ? null : <h2 id={anchorId(FAQ_HEADING)}>{FAQ_HEADING}</h2>}
                  {faqItems.map((f, i) => (
                    <div className="bp-faq__item" key={f.id ?? i}>
                      <h3>{f.faq_question_v2}</h3>
                      <div className="bp-faq__answer">
                        <RichText data={f.faq_answer_v2 as never} faqSchema={false} />
                      </div>
                    </div>
                  ))}
                  {schema ? <script dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} type="application/ld+json" /> : null}
                </section>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {author || reviewer ? (
        <section className="bp-people" id="author-section">
          <div className="container pp-wrap bp-people__row">
            {author ? <PersonBox heading={t.authoredBy || 'Authored by'} person={author} profileLabel={t.profileLabel || 'View Profile ⇒'} /> : null}
            {reviewer ? <PersonBox heading={t.reviewedBy || 'Reviewed by'} person={reviewer} profileLabel={t.profileLabel || 'View Profile ⇒'} /> : null}
          </div>
        </section>
      ) : null}

      {related.length || promo?.show ? (
        <section className="bp-related">
          <div className="container pp-wrap">
            <h2 className="bp-related__heading">{t.relatedHeading || 'Related resources'}</h2>
            <div
              className={`bp-related__row${!promo?.show ? ' bp-related__row--full' : !related.length ? ' bp-related__row--promo-only' : ''}`}
            >
              {related.length && listing ? (
                <div className="bp-grid">
                  {related.slice(0, 3).map((r) => (
                    <PostCard key={r.id} linker={linker} post={r} readMore={t.readMoreLabel} />
                  ))}
                </div>
              ) : related.length ? (
                <RelatedCarousel label={t.relatedHeading || 'Related resources'}>
                  {related.map((r) => (
                    <article className="bp-card" key={r.id}>
                      <div className="bp-card__image">
                        <Media media={r.featuredImage as MediaType} size="medium" />
                      </div>
                      <div className="bp-card__body">
                        {r.publishedAt ? <time className="bp-card__date">{formatDate(r.publishedAt)}</time> : null}
                        <h3 className="bp-card__title">
                          <Link className="bl-stretch" href={docPath(linker, 'posts', r)}>
                            {r.title}
                          </Link>
                        </h3>
                        <span className="bp-card__more">
                          {t.readMoreLabel || 'Read More'} <ArrowRight />
                        </span>
                      </div>
                    </article>
                  ))}
                </RelatedCarousel>
              ) : null}
              {promo?.show ? (
                <article className="bp-card bp-card--promo">
                  <div className="bp-card__image">
                    <Media media={promo.image as MediaType} size="medium" />
                  </div>
                  <div className="bp-card__body">
                    {promo.label ? <span className="bp-card__date">{promo.label}</span> : null}
                    <h3 className="bp-card__title">
                      <SmartLink className="bl-stretch" href={promo.url}>
                        {promo.title}
                      </SmartLink>
                    </h3>
                    <span className="bp-card__more">
                      {t.readMoreLabel || 'Read More'} <ArrowRight />
                    </span>
                  </div>
                </article>
              ) : null}
            </div>
            {t.viewAllLabel && t.viewAllUrl ? (
              <p className="bp-related__all">
                <SmartLink className="bp-related__all-link" href={t.viewAllUrl}>
                  {t.viewAllLabel} <ArrowRight />
                </SmartLink>
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {contact?.show ? <GlobalContainer slug={GET_STARTED_CONTAINER} /> : null}
    </article>
  )
}
