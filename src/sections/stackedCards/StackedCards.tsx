import React from 'react'

import type { StackedCardsSection } from '@/payload-types'

import { Highlight, Img, SectionButton } from '../ui'
import './stacked-cards.css'


/** The section's stored data (generated from config.ts). */
export type StackedCardsBlock = StackedCardsSection

/**
 * "Production-Ready AI Agents" (kanerika.com: Elementor container 00c2eb0).
 * The heading and each card stick while scrolling, each card 20px lower than the one before, so
 * the cards stack (Elementor "sticky" rebuilt with CSS position: sticky, no JavaScript).
 */
export function StackedCards({ block }: { block: StackedCardsBlock }) {
  const cards = block.cards ?? []
  if (!cards.length) return null
  const mobile = block.mobileHeading || block.heading
  return (
    <section className="ks-agents">
      <div className="ks-wrap">
        <div className="ks-agents__stack">
          <header className="ks-agents__head">
            {/* One h2: the mobile heading is a different text, shown below 768px instead. */}
            <h2 className="ks-agents__title">
              <span className="ks-agents__title-desk">
                <Highlight highlight={block.headingHighlight} text={block.heading} />
              </span>
              {mobile !== block.heading ? (
                <span className="ks-agents__title-mob">
                  <Highlight highlight={block.mobileHeadingHighlight} text={mobile} />
                </span>
              ) : null}
            </h2>
            {block.subheading ? <p className="ks-agents__sub">{block.subheading}</p> : null}
          </header>
          <ul className="ks-agents__cards">
            {cards.map((c, i) => (
              <li className="ks-agents__card" key={c.id ?? i} style={{ '--i': i } as React.CSSProperties}>
                <div className="ks-agents__body">
                  <h3 className="ks-agents__name">
                    {c.icon ? <Img alt="" className="ks-agents__icon" media={c.icon} /> : null}
                    <span>{c.title}</span>
                  </h3>
                  {c.text ? <p className={`ks-agents__text${c.shortText ? ' ks-agents__text--long' : ''}`}>{c.text}</p> : null}
                  {c.shortText ? <p className="ks-agents__text ks-agents__text--short">{c.shortText}</p> : null}
                </div>
                <div className="ks-agents__panel">
                  {/* Shown 420px wide (tablets 45% of the card, phones the card's width): phones get a resized copy. */}
                  <Img className="ks-agents__img" media={c.image} sizes="(max-width: 767px) calc(100vw - 100px), (max-width: 1024px) calc(45vw - 80px), 420px" />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="ks-agents__cta">
          <SectionButton fallbackStyle="blue" link={block.button} />
        </div>
      </div>
    </section>
  )
}
