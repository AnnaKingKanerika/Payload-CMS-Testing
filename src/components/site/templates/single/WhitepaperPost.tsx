import Link from 'next/link'
import React from 'react'

import type { Post } from '@/payload-types'
import { getLinker, type SingleTemplate } from '@/lib/site/data'
import { postCategoryId, termPath } from '@/lib/site/routes'

import { formatDate } from '../../blocks'
import { mediaURL } from '../../Media'
import { RichText } from '../../RichText'
import { WhitepaperForm } from './WhitepaperForm'
import './post-page.css'

const Chevron = () => (
  <svg aria-hidden="true" className="pp-crumbs__sep" height="13" viewBox="0 0 8 13" width="8">
    <path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)

const Calendar = () => (
  <svg aria-hidden="true" className="pp-wp__cal" height="18" viewBox="0 0 18 18" width="18">
    <rect fill="none" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.5" width="15" x="1.5" y="2.75" />
    <path d="M1.5 7h15M5.5 1v3.5M12.5 1v3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
  </svg>
)

/**
 * Whitepaper post (Elementor "whitepaper-details" 54493): breadcrumbs, then two columns.
 * Left (75%): the featured image as a 450px banner, the date, the post's content.
 * Right (25%, sticky): "Download Your Whitepaper Now" and the whitepaper form (template 53757);
 * after it is sent the post's Whitepaper PDF opens in a new tab.
 */
export async function WhitepaperPost({ post, template }: { post: Post; template: SingleTemplate }) {
  const linker = await getLinker()
  const categoryId = postCategoryId(post, linker)
  const category = categoryId ? linker.categories.get(categoryId) : undefined
  const banner = mediaURL(post.featuredImage, 'large') ?? mediaURL(post.featuredImage)
  const date = formatDate(post.publishedAt)
  const gate = template.gate

  return (
    <article className="pp pp--whitepaper">
      <div className="container pp-wrap">
        <nav aria-label="Breadcrumb" className="pp-crumbs pp-crumbs--wp">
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

        <div className="pp-wp">
          <div className="pp-wp__main">
            <div
              aria-label={post.title}
              className="pp-wp__banner"
              role="img"
              style={banner ? { backgroundImage: `url("${banner}")` } : undefined}
            />
            {date ? (
              <p className="pp-wp__date">
                <Calendar />
                <time dateTime={post.publishedAt ?? undefined}>{date}</time>
              </p>
            ) : null}
            <RichText className="pp-wp__content" data={post.content} />
          </div>

          <aside className="pp-wp__side">
            <div className="pp-wp__sticky">
              {/* An h1 on kanerika.com too: the banner image carries the title. */}
              <h1 className="pp-wp__heading">{gate?.heading || 'Download Your Whitepaper Now'}</h1>
              <WhitepaperForm
                businessEmailOnly={gate?.businessEmailOnly !== false}
                consent={gate?.consent ?? ''}
                formName={gate?.formName || 'Whitepaper Form'}
                postId={post.id}
                submitLabel={gate?.submitLabel || 'Download Now'}
                title={post.title}
              />
            </div>
          </aside>
        </div>
      </div>
    </article>
  )
}
