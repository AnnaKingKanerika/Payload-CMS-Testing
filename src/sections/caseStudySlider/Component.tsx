import React from 'react'

import type { Media as MediaType } from '@/payload-types'

import { Carousel } from '../Carousel'
import { Highlight, Img, SectionButton, urlOf, type LinkValue } from '../ui'
import './caseStudySlider.css'

/** Stored shape of the caseStudySlider block (mirrors config.ts). */
export type CaseStudySliderData = {
  blockType: 'caseStudySlider'
  id?: string | null
  heading?: string | null
  background?: number | MediaType | null
  slides?:
    | {
        id?: string | null
        title: string
        titleHighlight?: string | null
        text?: string | null
        primaryButton?: LinkValue
        secondaryButton?: LinkValue
        image?: number | MediaType | null
        stats?: { id?: string | null; value: string; suffix?: string | null; label: string }[] | null
      }[]
    | null
  autoplay?: number | null
}

/**
 * Customer success stories (kanerika.com: section 0cc54af with template 130769, carousel 5df408c).
 * Optimised: static numbers instead of Elementor's count-up script, one carousel without Swiper,
 * lazy images, a real list of headings (h3 per case study under the section's h2).
 */
export function CaseStudySlider({ block }: { block: CaseStudySliderData }) {
  const slides = block.slides ?? []
  if (!slides.length) return null
  const bg = urlOf(block.background)
  return (
    <section className="ks-cases" style={bg ? ({ '--ks-cases-bg': `url("${bg}")` } as React.CSSProperties) : undefined}>
      <div className="ks-wrap ks-cases__inner">
        {block.heading ? <h2 className="ks-cases__heading">{block.heading}</h2> : null}
        <Carousel autoplay={block.autoplay} className="ks-cases__car" dots label={block.heading || 'Case studies'} perView={{ desktop: 1, tablet: 1, mobile: 1 }}>
          {slides.map((s, i) => (
            <article className="ks-cases__slide" key={s.id ?? i}>
              <div className="ks-cases__text">
                <h3 className="ks-cases__title">
                  <Highlight highlight={s.titleHighlight} text={s.title} />
                </h3>
                {s.text ? <p className="ks-cases__body">{s.text}</p> : null}
                <div className="ks-cases__buttons">
                  <SectionButton fallbackStyle="orange" link={s.primaryButton} />
                  <SectionButton fallbackStyle="outline" link={s.secondaryButton} />
                </div>
              </div>
              <div className="ks-cases__card">
                <div className="ks-cases__media">
                  <Img media={s.image} />
                </div>
                {s.stats?.length ? (
                  <dl className="ks-cases__stats">
                    {s.stats.map((st, j) => (
                      <div className="ks-cases__stat" key={st.id ?? j}>
                        <dt>{st.label}</dt>
                        <dd>
                          {st.value}
                          {st.suffix ? <span>{st.suffix}</span> : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  )
}
