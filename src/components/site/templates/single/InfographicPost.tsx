import Link from 'next/link'
import React from 'react'

import type { Media as MediaType, Post } from '@/payload-types'
import { getLinker, getPayloadClient, isPreview, type SingleTemplate } from '@/lib/site/data'
import { docPath, postCategoryId, termPath } from '@/lib/site/routes'

import { mediaURL } from '../../Media'
import { InfoCard } from '../ListingPage'
import { NoInspect } from './NoInspect'
import { GatedDownload } from './GatedDownload'
import '../listing-page.css'
import './post-page.css'

const relIds = (v: unknown): number[] =>
  Array.isArray(v) ? v.map((c) => (c && typeof c === 'object' ? (c as { id: number }).id : c)).filter((c): c is number => typeof c === 'number') : []

/** The sidebar's posts: the newest of the chosen categories, without the post being read. */
async function sidebarPosts(post: Post, categoryIds: number[], count: number) {
  if (!categoryIds.length) return []
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const { docs } = await payload.find({
    collection: 'posts',
    where: {
      and: [
        { categories: { in: categoryIds } },
        { id: { not_equals: post.id } },
        ...(draft ? [] : [{ _status: { equals: 'published' } }]),
      ],
    },
    sort: '-publishedAt',
    limit: count,
    depth: 1,
    draft,
    overrideAccess: true,
  })
  return docs as Post[]
}

const Chevron = () => (
  <svg aria-hidden="true" className="pp-crumbs__sep" height="13" viewBox="0 0 8 13" width="8">
    <path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)

/**
 * Infographic post (Elementor "Infographic Single Page" 90073): breadcrumbs, then two columns.
 * Left: title, "Infographic About" text, "See Full Infographic" buttons that open the download
 * form (popup 77880) and the preview image with its lower part blurred. Right-click and the
 * developer-tools shortcuts are turned off on this page (NoInspect).
 * Right: "Read Your Blogs", the newest posts (loop item 77851).
 */
export async function InfographicPost({ post, template }: { post: Post; template: SingleTemplate }) {
  const linker = await getLinker()
  const categoryId = postCategoryId(post, linker)
  const category = categoryId ? linker.categories.get(categoryId) : undefined
  const preview = (post.infographic_preview_image ?? post.featuredImage) as MediaType | number | null | undefined
  const previewSrc = mediaURL(preview, 'large') ?? mediaURL(preview)
  const alt = (typeof preview === 'object' && preview?.alt) || post.title
  const gate = template.gate
  const side = template.sidebar
  const showSide = side?.show !== false
  const posts = showSide ? await sidebarPosts(post, relIds(side?.categories), side?.count || 3) : []

  const button = (
    <GatedDownload
      buttonLabel={gate?.buttonLabel || 'See Full Infographic'}
      businessEmailOnly={gate?.businessEmailOnly !== false}
      consent={gate?.consent ?? ''}
      formName={gate?.formName || 'Infographics Download Form'}
      heading={gate?.heading || 'Your Free Resource is Just a Click Away!'}
      postId={post.id}
      submitLabel={gate?.submitLabel || 'View Infographic'}
      title={post.title}
    />
  )

  return (
    <article className="pp pp--infographic">
      <NoInspect />
      <div className="container pp-wrap">
        <nav aria-label="Breadcrumb" className="pp-crumbs">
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

        <div className={showSide ? 'pp-cols' : undefined}>
          <div className="pp-main">
            <h1 className="pp-info__title">{post.title}</h1>
            {post.infographic_about ? <p className="pp-info__about">{post.infographic_about}</p> : null}
            <div className="pp-info__action">{button}</div>

            {previewSrc ? (
              <div className="pp-info__preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={alt} decoding="async" draggable={false} src={previewSrc} />
                {/* The lower 70% is blurred: the full infographic comes with the form. Inline, because
                    the CSS build drops backdrop-filter from the stylesheet. */}
                <span
                  aria-hidden="true"
                  className="pp-info__blur"
                  style={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
                />
              </div>
            ) : null}
            <div className="pp-info__action pp-info__action--bottom">{button}</div>
          </div>

          {showSide ? (
            <aside className="pp-side">
              {side?.heading ? <p className="pp-side__heading">{side.heading}</p> : null}
              <div className="pp-side__list">
                {posts.map((p) => (
                  <InfoCard buttonLabel={side?.buttonLabel ?? 'Read More'} href={docPath(linker, 'posts', p)} item={p} key={p.id} />
                ))}
              </div>
            </aside>
          ) : null}
        </div>
      </div>
    </article>
  )
}
