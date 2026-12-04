import { GET_STARTED_CONTAINER, GlobalContainer } from '@/sections/RenderSections'
import Link from 'next/link'
import React from 'react'

import type { CaseStudy } from '@/payload-types'
import { getListingCrumb } from '@/lib/site/data'
import { YouTube } from '@/sections/media'

import { Media } from '../Media'
import { hasText, RichText } from '../RichText'
import '@/sections/sections.css'
import './listing-page.css'
import './case-study.css'

const Chevron = () => (
  <svg aria-hidden="true" className="cs-crumbs__sep" height="13" viewBox="0 0 320 512" width="8">
    <path
      d="M285.476 272.971 91.132 467.314c-9.373 9.373-24.569 9.373-33.941 0l-22.667-22.667c-9.357-9.357-9.375-24.522-.04-33.901L188.505 256 34.484 101.255c-9.335-9.379-9.317-24.544.04-33.901l22.667-22.667c9.373-9.373 24.569-9.373 33.941 0L285.475 239.03c9.373 9.372 9.373 24.568.001 33.941z"
      fill="currentColor"
    />
  </svg>
)

/**
 * Case study page, laid out like kanerika.com/case-studies/* (Elementor "Case Study Template-single-post"
 * 54650): banner over the featured image with three counters, About the Client, challenges and
 * solutions, video, tools, business outcomes, Why Kanerika and the "Let's Transform Your Business"
 * form. Sizes measured on kanerika.com at 1440 and 390 px. The template's testimonial carousel is
 * hidden on kanerika.com, so it is not shown here either (the fields are kept); no previous/next links.
 */
export async function CaseStudyTemplate({ cs }: { cs: CaseStudy }) {
  const listing = (await getListingCrumb('case-studies')) ?? { label: 'Case Studies', href: '/resources/case-studies/' }
  const counters = ([1, 2, 3] as const)
    .map((n) => ({ number: cs[`counter_${n}_number`], text: cs[`counter_${n}_text`] }))
    .filter((c) => c.number || c.text)
  const arsenal = ([1, 2, 3, 4, 5] as const).map((n) => cs[`technological_arsenal_image_${n}`]).filter(Boolean)
  const banner = typeof cs.featuredImage === 'object' ? cs.featuredImage : null


  return (
    <article className="cs">
      <nav aria-label="Breadcrumb" className="cs-crumbs">
        <span>
          <Link href="/">Home</Link>
        </span>{' '}
        <Chevron />{' '}
        <span>
          <Link href={listing.href}>{listing.label}</Link>
        </span>{' '}
        <Chevron />{' '}
        <span aria-current="page" className="cs-crumbs__last">
          {cs.title}
        </span>
      </nav>

      <header className="cs-hero">
        <div
          className="cs-hero__banner"
          style={banner?.url ? ({ '--cs-banner': `url("${banner.url}")` } as React.CSSProperties) : undefined}
        >
          <div className="cs-hero__text">
            {cs.banner_subtitle ? <p className="cs-hero__sub">{cs.banner_subtitle}</p> : null}
            <h1 className="cs-hero__title">{cs.title}</h1>
          </div>
        </div>
        {counters.length ? (
          <div className="cs-hero__stats">
            <ul className="cs-stats">
              {counters.map((c, i) => (
                <li className="cs-stat" key={i}>
                  <strong className="cs-stat__num">{c.number}</strong>
                  <span className="cs-stat__text">{c.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </header>

      {cs.overview_title || hasText(cs.overview_text) ? (
        <section className="cs-overview">
          <div className="cs-box cs-overview__row">
            <div className="cs-overview__media">{cs.overview ? <Media media={cs.overview} size="large" /> : null}</div>
            <div className="cs-overview__text">
              {cs.overview_title ? <h2 className="cs-h2">{cs.overview_title}</h2> : null}
              <RichText className="cs-rt" data={cs.overview_text} />
            </div>
          </div>
        </section>
      ) : null}

      {cs.challenges_and_solutions_title || hasText(cs.challenges_list) || hasText(cs.solutions_list) ? (
        <section className="cs-success">
          <div className="cs-box cs-success__head">
            {cs.challenges_and_solutions_subtitle ? <p className="cs-eyebrow">{cs.challenges_and_solutions_subtitle}</p> : null}
            {cs.challenges_and_solutions_title ? <h2 className="cs-h2">{cs.challenges_and_solutions_title}</h2> : null}
            {hasText(cs.challenges_and_solutions_paragraph) ? (
              <RichText className="cs-rt cs-success__intro" data={cs.challenges_and_solutions_paragraph} />
            ) : null}
          </div>
          <div className="cs-split">
            <div className="cs-split__title">
              <h2 className="cs-h2">{cs.challenges_title || 'Challenges'}</h2>
            </div>
            <RichText className="cs-rt cs-ticks cs-ticks--flag" data={cs.challenges_list} />
          </div>
          <div className="cs-split cs-split--solutions">
            <div className="cs-split__title">
              <h2 className="cs-h2">{cs.solutions_title || 'Solutions'}</h2>
            </div>
            <RichText className="cs-rt cs-ticks cs-ticks--check" data={cs.solutions_list} />
          </div>
        </section>
      ) : null}

      {/* Elementor's video container: 20px high when empty, as on kanerika.com. */}
      <div className="cs-video">
        {cs.add_case_study_video ? (
          <div className="cs-video__player">
            <YouTube title={cs.title} url={cs.add_case_study_video} />
          </div>
        ) : null}
      </div>

      {arsenal.length ? (
        <section className="cs-tools">
          <h2 className="cs-h2 cs-tools__title">{cs.technological_arsenal_title || 'Tools & Technologies Deployed'}</h2>
          <div className="cs-tools__row">
            {arsenal.map((img, i) => (
              <div className="cs-tools__logo" key={i}>
                <Media media={img} size="medium" />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {cs.business_impact_title || hasText(cs.business_impact_list) ? (
        <section className="cs-impact">
          <div className="cs-box cs-impact__head">
            {cs.business_impact_subtitle ? <p className="cs-impact__sub">{cs.business_impact_subtitle}</p> : null}
            {cs.business_impact_title ? <h2 className="cs-h2">{cs.business_impact_title}</h2> : null}
          </div>
          <div className="cs-box cs-impact__row">
            <div className="cs-impact__list">
              <RichText className="cs-rt cs-outcomes" data={cs.business_impact_list} />
            </div>
            <div className="cs-impact__media">
              {cs.business_impact_image ? <Media media={cs.business_impact_image} size="large" /> : null}
            </div>
          </div>
        </section>
      ) : null}

      {cs.why_kanerika || hasText(cs.why_kanerika_text) ? (
        <section className="cs-why">
          <div className="cs-box cs-why__row">
            <div className="cs-why__media">{cs.why_kanerika_image ? <Media media={cs.why_kanerika_image} size="large" /> : null}</div>
            <div className="cs-why__text">
              {cs.why_kanerika ? <h2 className="cs-h2">{cs.why_kanerika}</h2> : null}
              <RichText className="cs-rt" data={cs.why_kanerika_text} />
            </div>
          </div>
        </section>
      ) : null}

      {hasText(cs.content) ? (
        <section className="cs-content">
          <div className="cs-box">
            <RichText className="cs-rt" data={cs.content} />
          </div>
        </section>
      ) : null}

      {/* "Let's Transform Your Business": the shared Get Started form container. */}
      <GlobalContainer slug={GET_STARTED_CONTAINER} />
    </article>
  )
}
