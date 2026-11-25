import React from 'react'

import type { Media as MediaType, Post } from '@/payload-types'
import { getLinker, type SingleTemplate } from '@/lib/site/data'
import { docPath, postCategoryId, termPath } from '@/lib/site/routes'

import { mediaURL } from '../../Media'
import { RichText } from '../../RichText'
import { SmartLink } from '../../SmartLink'
import { ArrowRight, ContactSection, Crumbs, latestPosts, PostCard, ShareLinks } from './articleParts'
import { NewsletterForm } from './NewsletterForm'
import '../listing-page.css'
import './post-page.css'
import './blog-post.css'
import './article-post.css'

const relIds = (v: unknown): number[] =>
  (Array.isArray(v) ? v : []).map((c) => (c && typeof c === 'object' ? (c as { id: number }).id : c)).filter((n): n is number => typeof n === 'number')

/**
 * Glossary term page (Elementor "Glossary Single Page" 12377): breadcrumbs; a banner (the
 * template's background image, "A-Z Glossary" and the term); share links; the text with
 * "Glossary terms" and share links under it, and beside it the newest post ("Other Resources")
 * and the newsletter box; the contact section. No previous / next links.
 */
export async function GlossaryPost({ post, template }: { post: Post; template: SingleTemplate }) {
  const t = (template.article ?? {}) as NonNullable<SingleTemplate['article']>
  const linker = await getLinker()
  const categoryId = postCategoryId(post, linker)
  const category = categoryId ? linker.categories.get(categoryId) : undefined
  const path = docPath(linker, 'posts', post)
  const related = t.related ?? {}
  const others = await latestPosts(relIds(related.categories), post.id, related.count || 1)
  const banner = mediaURL(t.bannerImage as MediaType | null, 'large') ?? mediaURL(t.bannerImage as MediaType | null)
  const news = t.newsletter

  return (
    <article className="pp ap ap--glossary">
      <div className="container pp-wrap">
        <Crumbs category={category ? { name: category.name, href: termPath(linker, 'categories', category) } : undefined} title={post.title} />

        <header className="ap-gbanner" style={banner ? { backgroundImage: `url("${banner}")` } : undefined}>
          <div className="ap-gbanner__text">
            {t.eyebrow ? <p className="ap-gbanner__eyebrow">{t.eyebrow}</p> : null}
            <h1 className="ap-gbanner__title">{post.title}</h1>
          </div>
        </header>
        <ShareLinks className="ap-share--top" label={t.shareLabel} path={path} title={post.title} />

        <div className="ap-gcols">
          <div className="ap-gmain">
            <div className="bp-content ap-content">
              <RichText data={post.content} />
            </div>
            <div className="ap-gfoot">
              {t.backLabel && t.backUrl ? (
                <SmartLink className="ap-link" href={t.backUrl}>
                  {t.backLabel} <ArrowRight />
                </SmartLink>
              ) : (
                <span />
              )}
              <ShareLinks className="ap-share--bottom" label={t.shareLabel} path={path} title={post.title} />
            </div>
          </div>

          <aside className="ap-gside">
            {others.length ? (
              <div className="ap-gother">
                {related.heading ? <h2 className="ap-gother__heading">{related.heading}</h2> : null}
                {others.map((p) => (
                  <PostCard className="ap-card--side" key={p.id} linker={linker} post={p} readMore={related.readMoreLabel} />
                ))}
              </div>
            ) : null}
            {news?.show !== false && news ? (
              <div className="ap-gnews">
                <NewsletterForm
                  buttonLabel={news.buttonLabel}
                  formName={news.formName}
                  heading={news.heading}
                  note={news.note}
                  placeholder={news.placeholder}
                  text={news.text}
                />
              </div>
            ) : null}
          </aside>
        </div>
      </div>

      <ContactSection contact={t.contact} formName="Glossary" />
    </article>
  )
}
