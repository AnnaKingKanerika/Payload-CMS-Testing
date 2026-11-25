import React from 'react'

import type { Media as MediaType } from '@/payload-types'
import { SmartLink } from '@/components/site/SmartLink'

import { Carousel, type PerView } from '../Carousel'
import { Img, SectionButton, type LinkValue } from '../ui'
import './cardCarousel.css'

export type CardVariant = 'industry' | 'partner' | 'recognition'

/** Stored shape of the cardCarousel block (mirrors config.ts). */
export type CardCarouselData = {
  blockType: 'cardCarousel'
  id?: string | null
  heading?: string | null
  variant: CardVariant
  cards?:
    | {
        id?: string | null
        image: number | MediaType
        title?: string | null
        text?: string | null
        url?: string | null
      }[]
    | null
  button?: LinkValue
  perView?: PerView
  autoplay?: number | null
}

/** Gap between cards per variant: [desktop, tablet, mobile] (Elementor slides gap). */
const GAPS: Record<CardVariant, [number, number, number]> = {
  industry: [10, 10, 10],
  partner: [16, 16, 16],
  recognition: [10, 10, 10],
}

/**
 * Card carousels of kanerika.com's home page: Industries (3ddccd5 / template 130731),
 * Strategic Partnerships (a5388c5 / 171014) and Recognitions (2e59436 / 130739).
 * Optimised: each card is one link (its title or text carries the link name) instead of an
 * empty arrow button plus an invisible overlay; no Swiper; lazy images.
 */
export function CardCarousel({ block }: { block: CardCarouselData }) {
  const cards = (block.cards ?? []).filter((c) => c.image)
  if (!cards.length) return null
  const v: CardVariant = block.variant || 'industry'
  return (
    <section className={`ks-cards ks-cards--${v}`}>
      <div className="ks-wrap ks-cards__inner">
        {block.heading ? <h2 className="ks-cards__heading">{block.heading}</h2> : null}
        <Carousel
          autoplay={block.autoplay}
          className="ks-cards__car"
          dots
          gap={GAPS[v]}
          label={block.heading || 'Cards'}
          perView={block.perView}
        >
          {cards.map((c, i) => (
            <Card card={c} key={c.id ?? i} variant={v} />
          ))}
        </Carousel>
        {block.button?.label && block.button.url ? (
          <div className="ks-cards__cta">
            <SectionButton fallbackStyle="blue" link={block.button} />
          </div>
        ) : null}
      </div>
    </section>
  )
}

function Card({ card, variant }: { card: NonNullable<CardCarouselData['cards']>[number]; variant: CardVariant }) {
  const linked = Boolean(card.url) && variant !== 'recognition'
  return (
    <div className={`ks-card ks-card--${variant}`}>
      <div className="ks-card__media">
        <Img media={card.image} />
      </div>
      <div className="ks-card__body">
        {variant === 'industry' && card.title ? (
          <h3 className="ks-card__title">
            {linked ? (
              <SmartLink className="ks-card__link" href={card.url}>
                {card.title}
              </SmartLink>
            ) : (
              card.title
            )}
          </h3>
        ) : null}
        {card.text ? (
          <p className="ks-card__text">
            {linked && variant === 'partner' ? (
              <SmartLink className="ks-card__link" href={card.url}>
                {card.text}
              </SmartLink>
            ) : (
              card.text
            )}
          </p>
        ) : null}
        {linked ? <span aria-hidden="true" className="ks-card__arrow" /> : null}
      </div>
    </div>
  )
}
