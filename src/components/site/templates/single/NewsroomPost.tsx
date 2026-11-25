import Link from 'next/link'
import React from 'react'

import type { Media as MediaType, Post, User } from '@/payload-types'
import { getLinker, getPayloadClient, type SingleTemplate } from '@/lib/site/data'
import { postCategoryId, termPath } from '@/lib/site/routes'

import { formatDate } from '../../blocks'
import { Media, mediaURL } from '../../Media'
import { RichText } from '../../RichText'
import { SmartLink } from '../../SmartLink'
import { ArrowRight, ContactSection, Crumbs, latestPosts, PostCard } from './articleParts'
import { readTime } from './BlogPost'
import { NewsletterForm } from './NewsletterForm'
import '../listing-page.css'
import './post-page.css'
import './blog-post.css'
import './article-post.css'

const DEFAULT_AVATAR = '/brand/default-avatar.svg'

const relIds = (v: unknown): number[] =>
  (Array.isArray(v) ? v : []).map((c) => (c && typeof c === 'object' ? (c as { id: number }).id : c)).filter((n): n is number => typeof n === 'number')

/**
 * Press release page (Elementor "newsroom-details" 50669, also used for Spotlight posts):
 * breadcrumbs; read time; the title and featured image; the author with their team, the category
 * and the date; the text with the newsletter box beside it; the newest blogs ("Recent blogs");
 * the contact section. No previous / next links.
 */
export async function NewsroomPost({ post, template }: { post: Post; template: SingleTemplate }) {
  const t = (template.article ?? {}) as NonNullable<SingleTemplate['article']>
  const linker = await getLinker()
  const categoryId = postCategoryId(post, linker)
  const category = categoryId ? linker.categories.get(categoryId) : undefined
  const categoryHref = category ? termPath(linker, 'categories', category) : undefined
  const related = t.related ?? {}
  const authorId = post.author && typeof post.author === 'object' ? post.author.id : post.author
  const payload = await getPayloadClient()
  const [author, recent] = await Promise.all([
    authorId ? (payload.findByID({ collection: 'users', id: authorId, depth: 1, overrideAccess: true }).catch(() => null) as Promise<User | null>) : null,
    latestPosts(relIds(related.categories), post.id, related.count || 3),
  ])
  const photo = (author && (mediaURL(author.author_profile_picture as MediaType | null, 'thumbnail') ?? mediaURL(author.author_profile_picture as MediaType | null))) || DEFAULT_AVATAR
  const news = t.newsletter

  return (
    <article className="pp ap ap--news">
      <div className="container pp-wrap">
        <Crumbs category={category && categoryHref ? { name: category.name, href: categoryHref } : undefined} title={post.title} />
        <p className="ap-nread">{readTime(post)} min read</p>

        <header className="ap-nhead">
          <h1 className="ap-nhead__title">{post.title}</h1>
          {post.featuredImage ? (
            <div className="ap-nhead__image">
              <Media media={post.featuredImage as MediaType} priority size="large" />
            </div>
          ) : null}
        </header>

        {author?.name ? (
          <div className="ap-author">
            <div className="ap-author__photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt={author.name} height={51} src={photo} width={51} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" className="ap-author__badge" height={35} src="/brand/kanerika-profile-favicon.svg" width={35} />
            </div>
            <div className="ap-author__text">
              <p className="ap-author__name">{author.name}</p>
              <ul className="ap-author__meta">
                {author.team_name ? <li>{author.team_name}</li> : null}
                {category && categoryHref ? (
                  <li>
                    <Link href={categoryHref}>{category.name}</Link>
                  </li>
                ) : null}
                {post.publishedAt ? (
                  <li>
                    <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
        ) : null}

        <div className="ap-ncols">
          <div className="bp-content ap-content ap-ncontent">
            <RichText data={post.content} />
          </div>
          <aside className="ap-nside">
            {news?.show !== false && news ? (
              <NewsletterForm
                buttonLabel={news.buttonLabel}
                formName={news.formName}
                heading={news.heading}
                note={news.note}
                placeholder={news.placeholder}
                text={news.text}
              />
            ) : null}
          </aside>
        </div>
      </div>

      {recent.length ? (
        <section className="ap-recent">
          <div className="container pp-wrap">
            {related.heading ? <h2 className="ap-recent__heading">{related.heading}</h2> : null}
            <div className="ap-recent__grid">
              {recent.map((p) => (
                <PostCard key={p.id} linker={linker} post={p} readMore={related.readMoreLabel} />
              ))}
            </div>
            {related.viewAllLabel && related.viewAllUrl ? (
              <p className="ap-recent__all">
                <SmartLink className="ap-link" href={related.viewAllUrl}>
                  {related.viewAllLabel} <ArrowRight />
                </SmartLink>
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <ContactSection contact={t.contact} formName="Newsroom" />
    </article>
  )
}
