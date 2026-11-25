import React from 'react'

import type { HeroSliderSection } from '@/payload-types'

import { Carousel } from '../Carousel'
import { AutoVideo } from '../media'
import { Img, SectionButton, urlOf } from '../ui'
import './hero.css'

/**
 * Home hero (kanerika.com: Elementor nested carousel 44f0213 + stat grid e396475).
 * Optimised: the first slide's heading is the page H1 (live has none), videos load only for the
 * slide on screen, the poster shows until a video plays, and no carousel library is loaded.
 */
export function HeroSlider({ block }: { block: HeroSliderSection }) {
  const slides = block.slides ?? []
  if (!slides.length) return null
  return (
    <section className="ks-hero">
      <Carousel autoplay={block.autoplay} className="ks-hero__car" dots label="Highlights" perView={{ desktop: 1, tablet: 1, mobile: 1 }}>
        {slides.map((s, i) => {
          const Title = i === 0 ? 'h1' : 'h2'
          const video = urlOf(s.video)
          return (
            <div className="ks-hero__slide" key={s.id ?? i}>
              {video ? (
                <AutoVideo className="ks-hero__video" poster={urlOf(s.poster)} src={video} />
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
