import React from 'react'

import type { LogoStripSection } from '@/payload-types'

import { Img } from '../ui'
import './logos.css'

/**
 * Client logo strip (kanerika.com: Elementor carousel 8808042, autoplay with no pause = marquee).
 * Optimised: a pure CSS marquee (no JavaScript, no carousel library); it pauses on hover and
 * stands still for visitors who prefer reduced motion. The second copy is hidden from screen readers.
 */
export function LogoStrip({ block }: { block: LogoStripSection }) {
  const logos = (block.logos ?? []).filter((l) => l.image)
  if (!logos.length) return null
  const style = {
    '--pv-d': block.perView?.desktop || 8,
    '--pv-t': block.perView?.tablet || 2,
    '--pv-m': block.perView?.mobile || 3,
    '--dur': `${logos.length * (block.speed || 2)}s`,
  } as React.CSSProperties
  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className="ks-logos__list">
      {logos.map((l, i) => {
        const img = <Img alt={copy ? '' : undefined} media={l.image} />
        return (
          <li className="ks-logos__item" key={`${copy ? 'b' : 'a'}${l.id ?? i}`} style={{ '--h': `${l.height || 67}px` } as React.CSSProperties}>
            {l.url && !copy ? <a href={l.url}>{img}</a> : img}
          </li>
        )
      })}
    </ul>
  )
  return (
    <section aria-label="Our clients" className="ks-logos">
      <div className="ks-wrap ks-logos__wrap" style={style}>
        <div className="ks-logos__track">
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  )
}
