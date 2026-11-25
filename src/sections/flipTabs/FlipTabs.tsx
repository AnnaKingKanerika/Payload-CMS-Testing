import React from 'react'

import type { FlipTabsSection, Media as MediaType } from '@/payload-types'

import { urlOf } from '../ui'
import { FlipTabsClient, type FlipPic, type FlipTab } from './FlipTabsClient'
import './flip-tabs.css'

type MediaValue = number | MediaType | null | undefined

export type { FlipTabsSection }

const pic = (m: MediaValue): FlipPic | null => {
  const src = urlOf(m)
  if (!src || !m || typeof m !== 'object') return null
  return { src, alt: m.alt ?? '', width: m.width ?? null, height: m.height ?? null }
}

/**
 * Feature Tabs (kanerika.com home: Elementor container ba7e6a9, nested tabs 8ae884b).
 * Optimised: every tab, item and picture is in the HTML (search engines see all of it), tabs follow
 * the ARIA tabs pattern, pictures load lazily when their tab / item is shown, no Elementor JS.
 */
export function FlipTabs({ block }: { block: FlipTabsSection }) {
  const tabs: FlipTab[] = (block.tabs ?? []).map((t, i) => ({
    key: t.id ?? String(i),
    label: t.label,
    mobileLabel: t.mobileLabel || null,
    introHeading: t.introHeading || null,
    introText: t.introText || null,
    items: (t.items ?? []).map((it, j) => ({
      key: it.id ?? String(j),
      title: it.title,
      text: it.text || null,
      mobileText: it.mobileText || null,
      image: pic(it.image),
    })),
    logo: pic(t.logo),
    image: pic(t.image),
    visualHtml: t.visualHtml || null,
    button: t.button?.label && t.button.url ? { label: t.button.label, url: t.button.url, newTab: Boolean(t.button.newTab), style: t.button.style || 'blue' } : null,
  }))
  if (!tabs.length) return null
  const bg = urlOf(block.background)
  return (
    <section className="ks-flip" style={bg ? ({ '--ks-flip-bg': `url("${bg}")` } as React.CSSProperties) : undefined}>
      <div className="ks-wrap ks-flip__wrap">
        {block.heading || block.subheading ? (
          <header className="ks-flip__head">
            {block.heading ? (
              <h2 className="ks-flip__title">
                {block.headingHighlight && block.heading.includes(block.headingHighlight) ? (
                  <>
                    {block.heading.slice(0, block.heading.indexOf(block.headingHighlight))}
                    <span className="ks-hl">{block.headingHighlight}</span>
                    {block.heading.slice(block.heading.indexOf(block.headingHighlight) + block.headingHighlight.length)}
                  </>
                ) : (
                  block.heading
                )}
              </h2>
            ) : null}
            {block.subheading ? <p className="ks-flip__sub">{block.subheading}</p> : null}
          </header>
        ) : null}
        <FlipTabsClient id={`flip-${block.id ?? 'tabs'}`} label={block.heading || 'Features'} tabs={tabs} />
      </div>
    </section>
  )
}
