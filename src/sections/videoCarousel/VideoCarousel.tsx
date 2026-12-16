import React from 'react'

import type { VideoCarouselSection } from '@/payload-types'

import { Carousel } from '../Carousel'
import { SectionButton, urlOf } from '../ui'
import { VideoCard } from './VideoCard'
import './video-carousel.css'


/** The section's stored data (generated from config.ts). */
export type VideoCarouselBlock = VideoCarouselSection

/**
 * "Watch What We've Built" (kanerika.com: Elementor container 9cf062d, carousel 1aed61d).
 * Text left, one video per view right with the arrows below; on mobile the button moves below
 * the carousel (one button in the HTML, placed by CSS grid).
 */
export function VideoCarousel({ block }: { block: VideoCarouselBlock }) {
  const videos = (block.videos ?? []).filter((v) => v.url)
  return (
    <section className="ks-videos">
      <div className="ks-wrap ks-videos__row">
        <div className="ks-videos__text">
          <h2 className="ks-videos__title">
            <span>{block.heading}</span>
          </h2>
          {block.text ? <p className="ks-videos__p">{block.text}</p> : null}
        </div>
        {videos.length ? (
          <div className="ks-videos__media">
            <Carousel
              autoplay={block.autoplay}
              className="ks-videos__car"
              dots
              label={block.heading}
              perView={{ desktop: 1, tablet: 1, mobile: 1 }}
              speed={200}
              stopOnInteraction
            >
              {videos.map((v, i) => (
                <VideoCard key={v.id ?? i} poster={urlOf(v.poster)} title={v.title || `${block.heading} — video ${i + 1}`} url={v.url} />
              ))}
            </Carousel>
          </div>
        ) : null}
        <div className="ks-videos__btn">
          <SectionButton fallbackStyle="blue" link={block.button} />
        </div>
      </div>
    </section>
  )
}
