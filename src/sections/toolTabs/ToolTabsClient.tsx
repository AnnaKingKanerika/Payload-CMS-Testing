'use client'

import React, { useState } from 'react'

import type { FlipPic } from '../flipTabs/FlipTabsClient'
import { TabList } from '../flipTabs/TabList'
import { SectionButton, type LinkValue } from '../ui'

export type ToolTab = {
  key: string
  label: string
  heading: string | null
  text: string | null
  mobileText: string | null
  button: LinkValue
  image: FlipPic | null
}

/** Tab switching for the Tool Tabs section; all panels are rendered (inactive ones hidden). */
export function ToolTabsClient({ id, tabs }: { id: string; tabs: ToolTab[] }) {
  const [active, setActive] = useState(0)
  return (
    <>
      <TabList active={active} className="ks-tools__pills" id={id} label="Tools" onSelect={setActive} tabs={tabs} />
      {tabs.map((t, i) => (
        <div aria-labelledby={`${id}-tab-${i}`} className="ks-tools__panel" hidden={i !== active} id={`${id}-panel-${i}`} key={t.key} role="tabpanel">
          <div className="ks-tools__text">
            {t.heading ? <h3 className="ks-tools__title">{t.heading}</h3> : null}
            {t.text ? <p className={`ks-tools__copy${t.mobileText ? ' ks-tools__copy--desk' : ''}`}>{t.text}</p> : null}
            {t.mobileText ? <p className="ks-tools__copy ks-tools__copy--mob">{t.mobileText}</p> : null}
          </div>
          {t.image ? (
            <div className="ks-tools__media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt={t.image.alt} decoding="async" height={t.image.height ?? undefined} loading="lazy" src={t.image.src} width={t.image.width ?? undefined} />
            </div>
          ) : null}
          <div className="ks-tools__action">
            <SectionButton fallbackStyle="gradient" link={t.button} />
          </div>
        </div>
      ))}
    </>
  )
}
