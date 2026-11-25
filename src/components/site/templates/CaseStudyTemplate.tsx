import React from 'react'

import type { CaseStudy } from '@/payload-types'

import { Breadcrumbs, VideoEmbed } from '../blocks'
import { Media } from '../Media'
import { hasText, RichText } from '../RichText'

/** Laid out like kanerika.com/case-studies/*: banner with counters, then one section per ACF group. */
export function CaseStudyTemplate({ cs }: { cs: CaseStudy }) {
  const counters = ([1, 2, 3] as const)
    .map((n) => ({ number: cs[`counter_${n}_number`], text: cs[`counter_${n}_text`] }))
    .filter((c) => c.number || c.text)
  const arsenal = ([1, 2, 3, 4, 5] as const).map((n) => cs[`technological_arsenal_image_${n}`]).filter(Boolean)
  const industry = cs.industries?.find((i) => typeof i === 'object')

  return (
    <article>
      <header className="hero">
        <div className="container hero__split">
          <div>
            <Breadcrumbs items={[{ label: 'Case Studies', href: '/resources/case-studies/' }, { label: cs.title }]} />
            {industry && typeof industry === 'object' ? <p className="eyebrow eyebrow--light">{industry.name}</p> : null}
            <h1>{cs.title}</h1>
            {cs.banner_subtitle ? <p className="hero__lead">{cs.banner_subtitle}</p> : null}
          </div>
          <Media media={cs.featuredImage} className="hero__image" priority />
        </div>
        {counters.length ? (
          <div className="container">
            <ul className="counters">
              {counters.map((c, i) => (
                <li key={i}>
                  <strong>{c.number}</strong>
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </header>

      {cs.overview_title || hasText(cs.overview_text) ? (
        <section className="section">
          <div className="container split">
            <Media media={cs.overview} size="medium" />
            <div>
              <p className="eyebrow">Overview</p>
              {cs.overview_title ? <h2>{cs.overview_title}</h2> : null}
              <RichText data={cs.overview_text} />
            </div>
          </div>
        </section>
      ) : null}

      {cs.challenges_and_solutions_title || hasText(cs.challenges_list) || hasText(cs.solutions_list) ? (
        <section className="section section--tint">
          <div className="container">
            {cs.challenges_and_solutions_subtitle ? <p className="eyebrow">{cs.challenges_and_solutions_subtitle}</p> : null}
            {cs.challenges_and_solutions_title ? <h2 className="section__title">{cs.challenges_and_solutions_title}</h2> : null}
            <RichText data={cs.challenges_and_solutions_paragraph} />
            <div className="two-col">
              <div className="panel panel--challenge">
                <h3>{cs.challenges_title || 'Challenges'}</h3>
                <RichText data={cs.challenges_list} />
              </div>
              <div className="panel panel--solution">
                <h3>{cs.solutions_title || 'Solutions'}</h3>
                <RichText data={cs.solutions_list} />
              </div>
            </div>
            <VideoEmbed url={cs.add_case_study_video} title={cs.title} />
          </div>
        </section>
      ) : null}

      {arsenal.length ? (
        <section className="section">
          <div className="container">
            <h2 className="section__title">{cs.technological_arsenal_title || 'Technological Arsenal'}</h2>
            <div className="logo-row">
              {arsenal.map((img, i) => (
                <Media key={i} media={img} size="thumbnail" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {cs.business_impact_title || hasText(cs.business_impact_list) ? (
        <section className="section section--dark">
          <div className="container split">
            <div>
              {cs.business_impact_subtitle ? <p className="eyebrow eyebrow--light">{cs.business_impact_subtitle}</p> : null}
              <h2>{cs.business_impact_title || 'Business Impact'}</h2>
              <RichText data={cs.business_impact_list} className="prose--light" />
            </div>
            <Media media={cs.business_impact_image} size="medium" />
          </div>
        </section>
      ) : null}

      {cs.why_kanerika || hasText(cs.why_kanerika_text) ? (
        <section className="section">
          <div className="container split">
            <Media media={cs.why_kanerika_image} size="medium" />
            <div>
              <h2>{cs.why_kanerika || 'Why Kanerika'}</h2>
              <RichText data={cs.why_kanerika_text} />
            </div>
          </div>
        </section>
      ) : null}

      {hasText(cs.content) ? (
        <section className="section">
          <div className="container container--narrow">
            <RichText data={cs.content} />
          </div>
        </section>
      ) : null}

      {hasText(cs.testimonial_content) ? (
        <section className="section section--tint">
          <div className="container container--narrow testimonial">
            <RichText data={cs.testimonial_content} />
            <div className="testimonial__person">
              <Media media={cs.testimonial_image} size="thumbnail" />
              <div>
                {cs.testimonial_name ? <strong>{cs.testimonial_name}</strong> : null}
                {cs.testimonial_title ? <span>{cs.testimonial_title}</span> : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </article>
  )
}
