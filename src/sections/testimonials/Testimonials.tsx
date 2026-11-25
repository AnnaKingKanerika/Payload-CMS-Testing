import React from 'react'

import type { TestimonialsSection } from '@/payload-types'

import { Carousel } from '../Carousel'
import { YouTube } from '../media'
import { Highlight, Img, SectionButton, urlOf } from '../ui'
import { FractionCarousel } from './FractionCarousel'
import './testimonials.css'

/** Stored shape of the `testimonials` block (config.ts). */
export type TestimonialsBlock = TestimonialsSection

const Star = ({ className }: { className: string }) => (
  <svg aria-hidden="true" className={className} viewBox="0 0 576 512">
    <path d="M259.3 17.8 194 150.2 47.9 171.5c-26.2 3.8-36.7 36.1-17.7 54.6l105.7 103-25 145.5c-4.5 26.3 23.2 46 46.4 33.7L288 439.6l130.7 68.7c23.2 12.2 50.9-7.4 46.4-33.7l-25-145.5 105.7-103c19-18.5 8.5-50.8-17.7-54.6L382 150.2 316.7 17.8c-11.7-23.6-45.6-23.9-57.4 0z" />
  </svg>
)

const Stars = ({ count, className, label }: { count: number; className: string; label: string }) => (
  <span aria-label={label} className={`${className}s`} role="img">
    {Array.from({ length: Math.max(0, Math.round(count)) }, (_, i) => (
      <Star className={className} key={i} />
    ))}
  </span>
)

/**
 * "Hear from Our Elite Clients" (kanerika.com: e929150 + Elementor templates 130776 and 170191).
 * Optimised: no Elementor/Swiper JS (native scroll-snap carousels), lazy images, and the video
 * testimonials load YouTube only when played (inline, instead of Elementor's lightbox).
 */
export function Testimonials({ block }: { block: TestimonialsBlock }) {
  const columns = (block.photoColumns ?? []).filter((c) => c.photos?.length)
  const testimonials = block.testimonials ?? []
  const reviews = block.reviews ?? []
  const perView = { desktop: block.perView?.desktop || 3, tablet: block.perView?.tablet || 2, mobile: block.perView?.mobile || 1 }

  return (
    <section className="ks-testi">
      <div className="ks-wrap ks-testi__wrap">
        {block.heading ? (
          <h2 className="ks-testi__heading">
            <Highlight highlight={block.headingHighlight} text={block.heading} />
          </h2>
        ) : null}

        {columns.length ? (
          <div aria-hidden="true" className="ks-testi__collage" style={{ '--cols': columns.length } as React.CSSProperties}>
            {columns.map((col, c) => (
              <div className={`ks-testi__col${col.square ? ' ks-testi__col--square' : ''}`} key={col.id ?? c}>
                {(col.photos ?? []).map((p, i) => (
                  <Img alt="" key={i} media={p} />
                ))}
              </div>
            ))}
          </div>
        ) : null}

        <div className="ks-testi__carousels">
          {testimonials.length ? (
            <FractionCarousel autoplay={block.autoplay} className="ks-testi__car" label="Client testimonials" perView={perView}>
              {testimonials.map((t, i) => (
                <figure className="ks-testi__card" key={t.id ?? i}>
                  <div className="ks-testi__body">
                    {t.videoUrl ? (
                      <YouTube className="ks-testi__video" poster={urlOf(t.videoPoster)} title={`${t.name}: client testimonial`} url={t.videoUrl} />
                    ) : (
                      <>
                        <Stars className="ks-testi__star" count={t.rating ?? 5} label={`${t.rating ?? 5} out of 5 stars`} />
                        {t.quote ? (
                          <blockquote className="ks-testi__quote">
                            <p>{t.quote}</p>
                          </blockquote>
                        ) : null}
                      </>
                    )}
                  </div>
                  <figcaption className="ks-testi__by">
                    <Img className="ks-testi__photo" media={t.photo} size="thumbnail" />
                    <span className="ks-testi__who">
                      <span className="ks-testi__name">{t.name}</span>
                      {t.role ? <span className="ks-testi__role">{t.role}</span> : null}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </FractionCarousel>
          ) : null}

          {reviews.length ? (
            <div className="ks-testi__reviews">
              {block.reviewsHeading ? <h2 className="ks-testi__heading">{block.reviewsHeading}</h2> : null}
              <Carousel autoplay={block.reviewsAutoplay} className="ks-testi__rcar" dots gap={[24, 24, 24]} label="Reviews" perView={perView}>
                {reviews.map((r, i) => {
                  const rating = r.rating ?? 5
                  return (
                    <article className="ks-testi__review" key={r.id ?? i}>
                      <div className="ks-testi__rtop">
                        {r.logo ? (
                          <span className="ks-testi__rlogo" style={{ '--h': `${r.logoHeight || 28}px` } as React.CSSProperties}>
                            <Img alt={r.platform || undefined} media={r.logo} />
                          </span>
                        ) : r.platform ? (
                          <strong className="ks-testi__rlogo">{r.platform}</strong>
                        ) : null}
                        <div className="ks-testi__rating">
                          <span className="ks-testi__score">
                            <Stars className="ks-testi__rstar" count={rating} label={`${rating} out of 5 stars`} />
                            <span>
                              {Number.isInteger(rating) ? rating : rating.toFixed(1)}
                              <b>/5</b>
                            </span>
                          </span>
                          {r.count ? <span className="ks-testi__count">{r.count}</span> : null}
                        </div>
                        {r.quote ? <p className="ks-testi__rquote">{r.quote}</p> : null}
                      </div>
                      <div className="ks-testi__rbottom">
                        {r.author || r.role ? (
                          <p className="ks-testi__rby">
                            {r.author ? <b>{r.author}</b> : null}
                            {r.role ? <span>{r.role}</span> : null}
                          </p>
                        ) : null}
                        <hr />
                        {r.url ? (
                          <a className="ks-testi__more" href={r.url} rel="noopener noreferrer" target="_blank">
                            Read More
                            <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 14" width="16">
                              <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                            </svg>
                            <span className="ks-sr">{r.platform ? ` on ${r.platform}` : ''} (opens in a new tab)</span>
                          </a>
                        ) : null}
                      </div>
                    </article>
                  )
                })}
              </Carousel>
            </div>
          ) : null}
        </div>

        <div className="ks-testi__cta">
          <SectionButton fallbackStyle="blue" link={block.button} />
        </div>
      </div>
    </section>
  )
}
