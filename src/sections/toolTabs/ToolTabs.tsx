import React from 'react'

import type { ToolTabsSection, Media as MediaType } from '@/payload-types'

import type { FlipPic } from '../flipTabs/FlipTabsClient'
import { urlOf } from '../ui'
import { ToolTabsClient, type ToolTab } from './ToolTabsClient'
import '../flipTabs/flip-tabs.css'
import './tool-tabs.css'

type MediaValue = number | MediaType | null | undefined

export type { ToolTabsSection }

const pic = (m: MediaValue): FlipPic | null => {
  const src = urlOf(m)
  if (!src || !m || typeof m !== 'object') return null
  return { src, alt: m.alt ?? '', width: m.width ?? null, height: m.height ?? null }
}

/**
 * Tool Tabs (kanerika.com home: Elementor container 29c64c0, nested tabs 5085ed5).
 * Optimised: both tabs are in the HTML, ARIA tabs, one button per tab (live repeats it for
 * mobile), lazy pictures, no Elementor JS.
 */
export function ToolTabs({ block }: { block: ToolTabsSection }) {
  const tabs: ToolTab[] = (block.tabs ?? []).map((t, i) => ({
    key: t.id ?? String(i),
    label: t.label,
    heading: t.heading || null,
    text: t.text || null,
    mobileText: t.mobileText || null,
    button: t.button?.label && t.button.url ? { label: t.button.label, url: t.button.url, newTab: Boolean(t.button.newTab), style: t.button.style || 'gradient' } : null,
    image: pic(t.image),
  }))
  if (!tabs.length) return null
  return (
    <section className="ks-tools">
      <div className="ks-wrap ks-tools__wrap">
        <ToolTabsClient id={`tools-${block.id ?? 'tabs'}`} tabs={tabs} />
      </div>
    </section>
  )
}
