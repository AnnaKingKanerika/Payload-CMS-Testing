import React from 'react'

import type { Page } from '@/payload-types'
import { faqBlockItems } from '@/blocks/faq/schema'
import { ElementorContent } from '@/elementor/ElementorContent'
import { RenderSections } from '@/sections/RenderSections'
import { isPageTemplate } from '@/lib/site/pageTemplates'

import { Breadcrumbs, FAQ, VideoEmbed } from '../blocks'
import { FormTopic } from '../FormTopic'
import { Media } from '../Media'
import { RichText } from '../RichText'

/**
 * The page's Template (Pages sidebar, src/lib/site/pageTemplates.ts):
 *   Default     as before;
 *   Full width  a plain page loses its title banner and its text runs the full content width;
 *   Canvas      as Full width, and the site header and footer are hidden (styles.css, .kc-canvas).
 * Elementor and section-built pages are already full width: only Canvas changes them.
 */
export function PageTemplate({ page }: { page: Page }) {
  const topic = page.formTopic?.trim() || null
  const template = isPageTemplate(page.template) ? page.template : 'default'
  return (
    <>
      {topic ? <FormTopic topic={topic} /> : null}
      {template === 'elementor_canvas' ? <span className="kc-canvas" hidden /> : null}
      <PageBody fullWidth={template !== 'default'} page={page} topic={topic} />
    </>
  )
}

function PageBody({ page, topic, fullWidth }: { page: Page; topic: string | null; fullWidth: boolean }) {
  const parent = typeof page.parent === 'object' && page.parent ? page.parent : null
  const video = page.youtube_video_url || page.business_function_youtube_video_url || page.case_studies_video_url
  const hasAcfFaq = Boolean(page.faq_for_local_page && page.faq_field?.some((f) => f.faq_question))

  // A page migrated from Elementor: its layout blocks with its stored CSS (src/elementor).
  const el = (page as { elementor?: { wpId?: number | null; bodyClasses?: string | null; css?: string | null } | null }).elementor
  if (el?.wpId) {
    return (
      <article className="kc-el-page">
        <ElementorContent bodyClasses={el.bodyClasses} content={page.content as never} css={el.css} formTopic={topic} pageTitle={page.title} wpId={el.wpId} />
      </article>
    )
  }

  // A page built from sections (Elementor-style): the sections are the page; any body text follows.
  if (page.sections?.length) {
    const hasBody = Boolean(page.content?.root?.children?.some((n) => JSON.stringify(n).includes('"text":"') || (n as { type?: string }).type !== 'paragraph'))
    return (
      <article className="ks-page">
        <RenderSections sections={page.sections} />
        {hasBody ? (
          <div className="container container--narrow section">
            <RichText data={page.content} />
          </div>
        ) : null}
      </article>
    )
  }

  const body = (
    <>
      {/* One FAQPage per page: with the ACF FAQ box shown, it carries the FAQ blocks' questions too. */}
      <RichText data={page.content} faqSchema={!hasAcfFaq} />
      <VideoEmbed url={video} title={page.title} />
      {page.faq_for_local_page ? (
        <FAQ
          alsoInSchema={faqBlockItems(page.content)}
          items={(page.faq_field ?? []).map((f) => ({ question: f.faq_question, answer: f.faq_answer }))}
        />
      ) : null}
    </>
  )

  // Full width / Canvas: no title banner, the full content width.
  if (fullWidth) {
    return (
      <article className="kc-page-full">
        <div className="container section">{body}</div>
      </article>
    )
  }

  return (
    <article>
      <header className="hero">
        <div className="container hero__split">
          <div>
            <Breadcrumbs
              items={[...(parent ? [{ label: parent.title, href: parent.path ?? undefined }] : []), { label: page.title }]}
            />
            {page.service_page_tag && page.service_name ? <p className="eyebrow eyebrow--light">{page.service_name}</p> : null}
            <h1>{page.title}</h1>
            {page.excerpt || page.service_description ? (
              <p className="hero__lead">{page.excerpt || page.service_description}</p>
            ) : null}
            <a href="/contact-us/" className="btn btn--accent">
              Get in Touch
            </a>
          </div>
          <Media media={page.featuredImage} className="hero__image" priority />
        </div>
      </header>

      <div className="container container--narrow section">{body}</div>
    </article>
  )
}
