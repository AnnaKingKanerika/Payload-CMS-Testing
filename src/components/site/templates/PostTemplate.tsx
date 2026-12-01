import React from 'react'

import type { Post } from '@/payload-types'
import { getLinker, getSingleTemplate, latest } from '@/lib/site/data'
import { docPath, postCategoryId, termPath } from '@/lib/site/routes'

import { YouTube } from '@/sections/media'

import { AuthorBox, Breadcrumbs, Card, DownloadCTA, FAQ, formatDate, nameOf } from '../blocks'
import { Media, mediaURL } from '../Media'
import { headingsOf, RichText } from '../RichText'
import { faqBlockItems } from '@/blocks/faq/schema'

import { InfographicPost } from './single/InfographicPost'
import { BlogPost } from './single/BlogPost'
import { WhitepaperPost } from './single/WhitepaperPost'
import { GlossaryPost } from './single/GlossaryPost'
import { ListingBlogPost } from './single/ListingBlogPost'
import { NewsroomPost } from './single/NewsroomPost'

/** Category ids of a post (ids or populated docs). */
const categoryIds = (post: Post) =>
  (post.categories ?? []).map((c) => (typeof c === 'object' && c ? c.id : c)).filter((n): n is number => typeof n === 'number')

export async function PostTemplate({ post }: { post: Post }) {
  // A Post page template (Reuse Templates) for one of the post's categories sets its layout.
  // Only the layout: the URL stays as WordPress had it.
  const template = await getSingleTemplate(categoryIds(post))
  if (template?.layout === 'infographic') return <InfographicPost post={post} template={template} />
  if (template?.layout === 'whitepaper') return <WhitepaperPost post={post} template={template} />
  if (template?.layout === 'blog') return <BlogPost post={post} template={template} />
  if (template?.layout === 'listing-blog') return <ListingBlogPost post={post} template={template} />
  if (template?.layout === 'glossary') return <GlossaryPost post={post} template={template} />
  if (template?.layout === 'newsroom') return <NewsroomPost post={post} template={template} />

  const linker = await getLinker()
  // The category the URL uses: primary category, else the lowest-ID one (WordPress's rule).
  const categoryId = postCategoryId(post, linker)
  const category = categoryId ? linker.categories.get(categoryId) : undefined
  const toc = headingsOf(post.content)
  const hasAcfFaq = Boolean(post.faq_toggle_button && post.faq_data_v1?.some((f) => f.faq_question_v2))
  // The post's date is its Published Date (the old "Post Date" field is no longer edited).
  const date = formatDate(post.publishedAt)
  const author = nameOf(post.author)
  const reviewer = nameOf(post.reviewed_by)

  const related = category
    ? (await latest('posts', 4, { categories: { in: [category.id] } })).docs.filter((p) => p.id !== post.id).slice(0, 3)
    : []

  return (
    <article>
      <header className="hero hero--post">
        <div className="container">
          <Breadcrumbs
            items={[
              ...(category ? [{ label: category.name, href: termPath(linker, 'categories', category) }] : []),
              { label: post.title },
            ]}
          />
          {category ? <p className="eyebrow eyebrow--light">{category.name}</p> : null}
          <h1>{post.title}</h1>
          {post.excerpt ? <p className="hero__lead">{post.excerpt}</p> : null}
          <ul className="meta">
            {author ? <li>By {author}</li> : null}
            {reviewer ? <li>Reviewed by {reviewer}</li> : null}
            {date ? <li>{date}</li> : null}
            {post.read_time ? <li>{post.read_time} min read</li> : null}
          </ul>
        </div>
      </header>

      <div className="container layout-sidebar">
        <aside className="toc">
          {toc.length ? (
            <nav aria-label="Table of contents">
              <p className="toc__title">Table of Contents</p>
              <ol>
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
        </aside>

        <div className="article">
          <Media media={post.featuredImage} className="article__image" priority />
          {/* One FAQPage per page: with the ACF FAQ box shown, it carries the FAQ blocks' questions too. */}
          <RichText data={post.content} faqSchema={!hasAcfFaq} />

          {post.youtube_video_link ? <YouTube className="bp-video" title={post.title} url={post.youtube_video_link} /> : null}

          {post.infographics_download_link ? (
            <div className="download-block">
              <Media media={post.infographic_preview_image} size="medium" />
              <DownloadCTA href={post.infographics_download_link} label="Download Infographic" text={post.infographic_about} />
            </div>
          ) : null}
          <DownloadCTA href={mediaURL(post.whitepaper_pdf)} label="Download Whitepaper" />

          {post.faq_toggle_button ? (
            <FAQ
              alsoInSchema={faqBlockItems(post.content)}
              items={(post.faq_data_v1 ?? []).map((f) => ({ question: f.faq_question_v2, answer: f.faq_answer_v2 }))}
            />
          ) : null}

          <AuthorBox author={post.author} heading="Authored by" />
          <AuthorBox author={post.reviewed_by} heading="Reviewed by" />
        </div>
      </div>

      {related.length ? (
        <section className="section section--tint">
          <div className="container">
            <h2 className="section__title">Related Reads</h2>
            <div className="card-grid">
              {related.map((p) => (
                <Card key={p.id} href={docPath(linker, 'posts', p)} title={p.title} image={p.featuredImage} eyebrow={category?.name} text={p.excerpt} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </article>
  )
}
