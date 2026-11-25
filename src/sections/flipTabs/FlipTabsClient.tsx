'use client'

import React, { useState } from 'react'

import { SectionButton, type LinkValue } from '../ui'
import { TabList } from './TabList'

export type FlipPic = { src: string; alt: string; width: number | null; height: number | null }
export type FlipItem = { key: string; title: string; text: string | null; mobileText: string | null; image: FlipPic | null }
export type FlipTab = {
  key: string
  label: string
  mobileLabel: string | null
  introHeading: string | null
  introText: string | null
  items: FlipItem[]
  logo: FlipPic | null
  image: FlipPic | null
  visualHtml: string | null
  button: LinkValue
}

const Pic = ({ pic, className }: { pic: FlipPic; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    alt={pic.alt}
    className={className}
    decoding="async"
    height={pic.height ?? undefined}
    loading="lazy"
    src={pic.src}
    width={pic.width ?? undefined}
  />
)

/** The tab's own picture box (white): small logo + animated graphic or picture. */
function TabVisual({ tab }: { tab: FlipTab }) {
  if (!tab.logo && !tab.image && !tab.visualHtml) return null
  return (
    <div className="ks-flip__frame ks-flip__frame--plain">
      {tab.logo ? <Pic className="ks-flip__logo" pic={tab.logo} /> : null}
      {tab.visualHtml ? (
        <div aria-hidden="true" className="ks-flip__graphic" dangerouslySetInnerHTML={{ __html: tab.visualHtml }} />
      ) : tab.image ? (
        <Pic className="ks-flip__graphic-img" pic={tab.image} />
      ) : null}
    </div>
  )
}

/** An item's picture in the gradient frame. */
const ItemVisual = ({ pic }: { pic: FlipPic }) => (
  <div className="ks-flip__frame ks-flip__frame--grad">
    <Pic pic={pic} />
  </div>
)

function Panel({ tab, id, index, hidden }: { tab: FlipTab; id: string; index: number; hidden: boolean }) {
  const [open, setOpen] = useState(0)
  // Items with their own pictures: desktop shows the active one on the right, mobile inside the
  // open item. Otherwise the tab's picture box stays on the right (below the list on mobile).
  const ownPictures = tab.items.length > 0 && tab.items.every((it) => it.image)
  return (
    <div aria-labelledby={`${id}-tab-${index}`} className="ks-flip__panel" hidden={hidden} id={`${id}-panel-${index}`} role="tabpanel">
      <div className="ks-flip__row">
        <div className="ks-flip__left">
          {tab.introHeading || tab.introText ? (
            <div className="ks-flip__intro">
              {tab.introHeading ? <h3 className="ks-flip__intro-title">{tab.introHeading}</h3> : null}
              {tab.introText ? <p className="ks-flip__intro-text">{tab.introText}</p> : null}
            </div>
          ) : null}
          {tab.items.length ? (
            <ul className="ks-flip__items">
              {tab.items.map((it, j) => {
                const active = j === open
                const bodyId = `${id}-p${index}-item-${j}`
                return (
                  <li className={`ks-flip__item${active ? ' is-active' : ''}`} key={it.key}>
                    <button aria-controls={bodyId} aria-expanded={active} className="ks-flip__item-btn" onClick={() => setOpen(j)} type="button">
                      {it.title}
                    </button>
                    <div className="ks-flip__item-body" id={bodyId}>
                      {it.text ? <p className={`ks-flip__item-text${it.mobileText ? ' ks-flip__item-text--desk' : ''}`}>{it.text}</p> : null}
                      {it.mobileText ? <p className="ks-flip__item-text ks-flip__item-text--mob">{it.mobileText}</p> : null}
                      {ownPictures && it.image ? (
                        <div className="ks-flip__item-visual">
                          <ItemVisual pic={it.image} />
                        </div>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
        <div className={`ks-flip__visual${ownPictures ? ' ks-flip__visual--items' : ''}`}>
          {ownPictures
            ? tab.items.map((it, j) => (
                <div className="ks-flip__visual-slot" hidden={j !== open} key={it.key}>
                  <ItemVisual pic={it.image!} />
                </div>
              ))
            : <TabVisual tab={tab} />}
        </div>
      </div>
      <SectionButton className="ks-flip__btn" fallbackStyle="blue" link={tab.button} />
    </div>
  )
}

/** Tab switching for the Feature Tabs section; all panels are rendered (inactive ones hidden). */
export function FlipTabsClient({ id, label, tabs }: { id: string; label: string; tabs: FlipTab[] }) {
  const [active, setActive] = useState(0)
  return (
    <div className="ks-flip__box">
      <TabList active={active} className="ks-flip__pills" id={id} label={label} onSelect={setActive} tabs={tabs} />
      {tabs.map((t, i) => (
        <Panel hidden={i !== active} id={id} index={i} key={t.key} tab={t} />
      ))}
    </div>
  )
}
