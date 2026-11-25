import React from 'react'

import type { CtaBannerSection } from '@/payload-types'

import { Img, SectionButton, urlOf } from '../ui'
import './cta-banner.css'


/** The section's stored data (generated from config.ts). */
export type CtaBannerBlock = CtaBannerSection

/**
 * Microsoft funding banner (kanerika.com: Elementor container 5e45a7f).
 * Desktop: text left, image right. Mobile: heading, text, image, then a full-width button.
 * One button in the HTML (live has two, one hidden per device); CSS moves it below the image.
 */
export function CtaBanner({ block }: { block: CtaBannerBlock }) {
  const bg = urlOf(block.background)
  const mobHeading = block.mobileHeading?.trim()
  const mobText = block.mobileText?.trim()
  return (
    <section className="ks-cta" style={bg ? ({ backgroundImage: `url("${bg}")` } as React.CSSProperties) : undefined}>
      <div className="ks-wrap ks-cta__row">
        <div className="ks-cta__text">
          <h2 className="ks-cta__title">
            <span className={mobHeading ? 'ks-cta__desk' : undefined}>{block.heading}</span>
            {mobHeading ? <span className="ks-cta__mob">{mobHeading}</span> : null}
          </h2>
          {block.text ? <p className={`ks-cta__p${mobText ? ' ks-cta__desk' : ''}`}>{block.text}</p> : null}
          {mobText ? <p className="ks-cta__p ks-cta__mob">{mobText}</p> : null}
        </div>
        {block.image ? (
          <div className="ks-cta__media">
            <Img className="ks-cta__img" media={block.image} />
          </div>
        ) : null}
        <div className="ks-cta__btn">
          <SectionButton fallbackStyle="blue" link={block.button} />
        </div>
      </div>
    </section>
  )
}
