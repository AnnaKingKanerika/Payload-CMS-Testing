import React from 'react'

import type { IconFeaturesSection } from '@/payload-types'

import { Img, spacingStyle } from '../ui'
import './icon-features.css'

/** Icon features: "list" (two columns, icon beside text) or "cards" (one row of cards); see config.ts. */
export function IconFeatures({ block }: { block: IconFeaturesSection }) {
  const items = (block.items ?? []).filter((i) => i.text)
  const cards = block.layout === 'cards'
  return (
    <section className={`ks-ifeat ks-space ks-ifeat--${cards ? 'cards' : 'list'}`} style={spacingStyle(block.spacing, [80, 80, 40, 40])}>
      <div className="ks-wrap">
        <div className="ks-ifeat__inner">
          {block.heading ? <h3 className="ks-ifeat__heading">{block.heading}</h3> : null}
          <ul className="ks-ifeat__items" style={{ '--rows': Math.ceil(items.length / 2) } as React.CSSProperties}>
            {items.map((item, i) => (
              <li className="ks-ifeat__item" key={item.id ?? i}>
                {item.icon ? (
                  <span className="ks-ifeat__icon">
                    <Img media={item.icon} />
                  </span>
                ) : null}
                <div className="ks-ifeat__text">
                  {cards && item.title ? <p className="ks-ifeat__title">{item.title}</p> : null}
                  <p className="ks-ifeat__desc">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
