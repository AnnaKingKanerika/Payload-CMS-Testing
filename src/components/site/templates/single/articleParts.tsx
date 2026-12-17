import { GET_STARTED_CONTAINER, GlobalContainer } from '@/sections/RenderSections'
import Link from 'next/link'
import React from 'react'

import type { Media as MediaType, Post } from '@/payload-types'
import { getPayloadClient, isPreview, type SingleTemplate } from '@/lib/site/data'
import { docPath, type Linker } from '@/lib/site/routes'

import { formatDate } from '../../blocks'
import { Media } from '../../Media'

/** Pieces shared by the post pages (Blog, Glossary, Newsroom, Listing blog, Infographic, Whitepaper). */

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://kanerika.com').replace(/\/$/, '')

export const Chevron = () => (
  <svg aria-hidden="true" className="pp-crumbs__sep" height="13" viewBox="0 0 8 13" width="8">
    <path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)

export const ArrowRight = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 14" width="16">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/** Home › category › post title. `className`: the nav's classes (each post template has its own look). */
export function Crumbs({ category, title, className = 'pp-crumbs pp-crumbs--wp ap-crumbs' }: { category?: { name: string; href: string }; title: string; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <Link href="/">Home</Link>
      <Chevron />
      {category ? (
        <>
          <Link href={category.href}>{category.name}</Link>
          <Chevron />
        </>
      ) : null}
      <span aria-current="page">{title}</span>
    </nav>
  )
}

/** Facebook, X and LinkedIn share links (Elementor share buttons, "framed" skin, icons only). */
export function ShareLinks({ path, title, label, className = '' }: { path: string; title: string; label?: string | null; className?: string }) {
  const url = encodeURIComponent(`${SITE}${path}`)
  const text = encodeURIComponent(title)
  return (
    <div className={`ap-share ${className}`}>
      {label ? <p className="ap-share__label">{label}</p> : null}
      <div className="ap-share__icons">
        <a aria-label="Share on Facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${url}`} rel="noopener noreferrer" target="_blank">
          <svg aria-hidden="true" height="26" viewBox="0 0 24 24" width="26">
            <path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" fill="currentColor" />
          </svg>
        </a>
        <a aria-label="Share on X" href={`https://twitter.com/intent/tweet?url=${url}&text=${text}`} rel="noopener noreferrer" target="_blank">
          <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24">
            <path d="M18.2 2.3h3.4l-7.4 8.4 8.7 11.5h-6.8l-5.3-7-6.1 7H1.3l7.9-9L.8 2.3h7l4.8 6.4 5.6-6.4zm-1.2 17.9h1.9L6.9 4.2H4.9l12.1 16z" fill="currentColor" />
          </svg>
        </a>
        <a aria-label="Share on LinkedIn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${url}`} rel="noopener noreferrer" target="_blank">
          <svg aria-hidden="true" height="26" viewBox="0 0 24 24" width="26">
            <path d="M20.4 2H3.6A1.6 1.6 0 0 0 2 3.6v16.8A1.6 1.6 0 0 0 3.6 22h16.8a1.6 1.6 0 0 0 1.6-1.6V3.6A1.6 1.6 0 0 0 20.4 2zM8 19H5V9.5h3V19zM6.5 8.2a1.7 1.7 0 1 1 0-3.5 1.7 1.7 0 0 1 0 3.5zM19 19h-3v-4.6c0-1.1 0-2.5-1.5-2.5S12.8 13 12.8 14.3V19h-3V9.5h2.9v1.3a3.2 3.2 0 0 1 2.9-1.6c3.1 0 3.6 2 3.6 4.7V19z" fill="currentColor" />
          </svg>
        </a>
      </div>
    </div>
  )
}

/** Newest published posts of the given categories, without the current post. */
export async function latestPosts(categoryIds: number[], excludeId: number, count: number): Promise<Post[]> {
  if (!categoryIds.length || count < 1) return []
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const { docs } = await payload.find({
    collection: 'posts',
    where: {
      and: [{ categories: { in: categoryIds } }, { id: { not_equals: excludeId } }, ...(draft ? [] : [{ _status: { equals: 'published' } }])],
    },
    sort: '-publishedAt',
    limit: count,
    depth: 1,
    draft,
    overrideAccess: true,
    select: { title: true, slug: true, categories: true, primaryCategory: true, publishedAt: true, featuredImage: true } as never,
  })
  return docs as Post[]
}

/** Elementor Posts widget, "Cards" skin: image, date, title, Read More. The whole card is the link. */
export function PostCard({ post, linker, readMore, className = '', prefix = 'ap' }: { post: Post; linker: Linker; readMore?: string | null; className?: string; prefix?: 'ap' | 'bp' }) {
  return (
    <article className={`${prefix}-card${className ? ` ${className}` : ''}`}>
      <div className={`${prefix}-card__image`}>
        <Media media={post.featuredImage as MediaType} size="medium" />
      </div>
      <div className={`${prefix}-card__body`}>
        {post.publishedAt ? <time className={`${prefix}-card__date`}>{formatDate(post.publishedAt)}</time> : null}
        <h3 className={`${prefix}-card__title`}>
          <Link className="bl-stretch" href={docPath(linker, 'posts', post)}>
            {post.title}
          </Link>
        </h3>
        <span className={`${prefix}-card__more`}>
          {readMore || 'Read More'} <ArrowRight />
        </span>
      </div>
    </article>
  )
}

type Contact = NonNullable<SingleTemplate['blog']>['contact']

/** "Let’s Transform Your Business": the shared Get Started form container, when the template shows it. */
export function ContactSection({ contact }: { contact?: Contact | null; formName?: string }) {
  if (!contact?.show) return null
  return <GlobalContainer slug={GET_STARTED_CONTAINER} />
}
