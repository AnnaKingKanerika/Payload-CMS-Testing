import React from 'react'
import { preload } from 'react-dom'

import { directMediaURL } from '@/lib/directMediaURL'
import type { HeroSliderSection, Media } from '@/payload-types'

import { Carousel } from '../Carousel'
import { AutoVideo } from '../media'
import { Img, SectionButton } from '../ui'
import './hero.css'

/**
 * Home hero (kanerika.com: Elementor nested carousel 44f0213 + stat grid e396475).
 * Optimised: the first slide's heading is the page H1 (live has none), the first video is in the
 * server HTML and starts at once (no wait for scripts), the other videos load only for the
 * slide on screen (and the next one, just before it slides in), the poster shows until a video
 * plays, and no carousel library is loaded. Videos and posters come straight from Blob's CDN.
 */
export function HeroSlider({ block }: { block: HeroSliderSection }) {
  const slides = block.slides ?? []
  if (!slides.length) return null
  // The first poster is what the page shows first: fetched at once, ahead of scripts.
  const firstPoster = directMediaURL(slides[0].poster as Media)
  if (firstPoster) preload(firstPoster, { as: 'image', fetchPriority: 'high' })
  return (
    <section className="ks-hero">
      <Carousel autoplay={block.autoplay} className="ks-hero__car" dots label="Highlights" perView={{ desktop: 1, tablet: 1, mobile: 1 }}>
        {slides.map((s, i) => {
          const Title = i === 0 ? 'h1' : 'h2'
          const video = directMediaURL(s.video as Media)
          return (
            <div className="ks-hero__slide" key={s.id ?? i}>
              {video ? (
                <AutoVideo className="ks-hero__video" eager={i === 0} poster={directMediaURL(s.poster as Media)} src={video} />
              ) : s.poster ? (
                <Img className="ks-hero__video" media={s.poster} priority={i === 0} />
              ) : null}
              <div className="ks-hero__content">
                <div className={`ks-hero__text${s.narrow ? ' ks-hero__text--narrow' : ''}`}>
                  {s.logo ? (
                    <div className="ks-hero__logo">
                      <Img media={s.logo} />
                    </div>
                  ) : null}
                  <Title className="ks-hero__title">{s.title}</Title>
                  {s.text ? <p className="ks-hero__sub">{s.text}</p> : null}
                </div>
                <SectionButton fallbackStyle="gradient" link={s.button} />
              </div>
            </div>
          )
        })}
      </Carousel>
      {block.stats?.length ? (
        <ul className="ks-hero__stats">
          {block.stats.map((st, i) => (
            <li className="ks-hero__stat" key={st.id ?? i}>
              <strong>{st.value}</strong>
              <span>{st.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
