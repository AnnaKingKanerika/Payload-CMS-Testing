import React from 'react'

import type { TextImageSection } from '@/payload-types'

import { Img, spacingStyle } from '../ui'
import './text-image.css'

/** Heading, intro and bullet points beside an image (see config.ts). */
export function TextImage({ block }: { block: TextImageSection }) {
  const points = (block.points ?? []).filter((p) => p.label || p.text)
  return (
    <section className="ks-timg ks-space" style={spacingStyle(block.spacing, [80, 80, 40, 40])}>
      <div className="ks-wrap">
        <div className="ks-timg__row">
          <div className="ks-timg__text">
            {block.heading || block.intro ? (
              <div className="ks-timg__head">
                {block.heading ? <h3 className="ks-timg__heading">{block.heading}</h3> : null}
                {block.intro ? <p className="ks-timg__intro">{block.intro}</p> : null}
              </div>
            ) : null}
            {points.length ? (
              <ul className="ks-timg__points">
                {points.map((p, i) => (
                  <li key={p.id ?? i}>
                    {p.label ? <strong>{p.label}</strong> : null}
                    {p.label && p.text ? ' ' : null}
                    {p.text}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {block.image ? (
            <div className="ks-timg__image">
              <Img media={block.image} size="large" />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
