import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import type { AuthorArchive } from '@/lib/site/data'
import type { Media as MediaType, Post } from '@/payload-types'
import type { Where } from 'payload'

import { authorPostsWhere, getLinker, latest } from '@/lib/site/data'
import { docPath, postCategoryId } from '@/lib/site/routes'

import { formatDate } from '../blocks'
import { Media, mediaURL } from '../Media'

import './single/blog-post.css'
import './author-page.css'

/** Articles per page (kanerika.com's author page: 3 columns × 3 rows). */
export const AUTHOR_PAGE_SIZE = 9
const DEFAULT_AVATAR = '/brand/default-avatar.svg'

function ArrowRight() {
  return (
    <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}

/**
 * /author/<slug>/: "Meet the Author" (photo, name, designation, e-mail and LinkedIn, bio) and the
 * posts this person wrote or reviewed, newest first, 9 a page, filterable by category, as on
 * kanerika.com's author page.
 */
export async function AuthorTemplate({ archive, query = {} }: { archive: AuthorArchive; query?: Record<string, string | string[] | undefined> }) {
  const { user, page, basePath } = archive
  const linker = await getLinker()
  const theirs = authorPostsWhere(user.id)

  // Category filter: the categories of their posts ("All" first).
  const all = await latest('posts', 500, theirs)
  const catIds = new Set<number>()
  for (const p of all.docs as Post[]) {
    const id = postCategoryId(p, linker)
    if (id) catIds.add(id)
  }
  const cats = [...catIds].map((id) => linker.categories.get(id)).filter(Boolean) as { id: number; name: string; slug: string }[]
  const wanted = typeof query.category === 'string' ? cats.find((c) => c.slug === query.category) : undefined

  const where: Where = wanted ? { and: [theirs, { categories: { in: [wanted.id] } }] } : theirs
  const result = await latest('posts', AUTHOR_PAGE_SIZE, where, page)
  if (page > 1 && !result.docs.length) notFound()

  const qs = wanted ? `?category=${wanted.slug}` : ''
  const pageHref = (n: number) => `${n <= 1 ? basePath : `${basePath}page/${n}/`}${qs}`
  const photo = mediaURL(user.author_profile_picture as MediaType | null, 'medium') ?? mediaURL(user.author_profile_picture as MediaType | null) ?? DEFAULT_AVATAR

  return (
    <>
      <section className="au-head">
        <div className="au-wrap au-head__inner">
          <h1 className="au-title">Meet the Author</h1>
          <div className="au-person">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={user.name ?? ''} className="au-person__photo" height={180} src={photo} width={180} />
            <div className="au-person__text">
              <h2 className="au-person__name">{user.name}</h2>
              {user.designation ? <p className="au-person__role">{user.designation}</p> : null}
              <ul className="au-person__links">
                <li>
                  <a aria-label={`E-mail ${user.name ?? ''}`} href={`mailto:${user.email}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" height={34} src="/brand/author-email.svg" width={34} />
                  </a>
                </li>
                {user.author_linkedin_url ? (
                  <li>
                    <a aria-label={`${user.name ?? ''} on LinkedIn`} href={user.author_linkedin_url} rel="noopener noreferrer" target="_blank">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img alt="" height={34} src="/brand/author-linkedin.svg" width={34} />
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
          {user.bio ? <p className="au-bio">{user.bio}</p> : null}
        </div>
      </section>

      <section className="au-body" id="author_body">
        <div className="au-wrap">
          <div className="au-body__head">
            <h2 className="au-title">Authored Articles</h2>
            {cats.length ? (
              <nav aria-label="Filter by category" className="au-filter">
                <Link aria-current={!wanted ? 'true' : undefined} href={basePath}>
                  All
                </Link>
                {cats.map((c) => (
                  <Link aria-current={wanted?.id === c.id ? 'true' : undefined} href={`${basePath}?category=${c.slug}`} key={c.id}>
                    {c.name}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>

          {result.docs.length ? (
            <div className="au-grid">
              {(result.docs as Post[]).map((r) => (
                <article className="bp-card" key={r.id}>
                  <div className="bp-card__image">
                    <Media fallback media={r.featuredImage as MediaType} size="medium" />
                  </div>
                  <div className="bp-card__body">
                    {r.publishedAt ? <time className="bp-card__date">{formatDate(r.publishedAt)}</time> : null}
                    <h3 className="bp-card__title">
                      <Link className="bl-stretch" href={docPath(linker, 'posts', r)}>
                        {r.title}
                      </Link>
                    </h3>
                    <span className="bp-card__more">
                      Read More <ArrowRight />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="au-empty">This author hasn’t shared any content yet.</p>
          )}

          {result.totalPages > 1 ? (
            <nav aria-label="Pages" className="au-pages">
              {result.hasPrevPage ? <Link href={pageHref(page - 1)}>&lt;</Link> : null}
              {pageNumbers(page, result.totalPages).map((n, i) =>
                n === null ? (
                  <span aria-hidden="true" className="au-pages__gap" key={`gap-${i}`}>
                    …
                  </span>
                ) : (
                  <Link aria-current={n === page ? 'page' : undefined} href={pageHref(n)} key={n}>
                    {n}
                  </Link>
                ),
              )}
              {result.hasNextPage ? <Link href={pageHref(page + 1)}>&gt;</Link> : null}
            </nav>
          ) : null}
        </div>
      </section>
    </>
  )
}

/** 1 2 3 … 9 (shortened like Elementor's numbered pagination). */
function pageNumbers(current: number, total: number): (number | null)[] {
  const out: (number | null)[] = []
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - current) <= 1 || (current <= 3 && n <= 3)) out.push(n)
    else if (out[out.length - 1] !== null) out.push(null)
  }
  return out
}

