import Link from 'next/link'
import React from 'react'

import type { Media as MediaType, PageBannerSection } from '@/payload-types'
import { mediaURL } from '@/components/site/Media'

import './page-banner.css'

/** Breadcrumbs, then the rounded image banner with the h1 and a line of text (see config.ts). */
export function PageBanner({ block }: { block: PageBannerSection }) {
  const desktop = mediaURL(block.image as MediaType, 'large') || mediaURL(block.image as MediaType)
  const mobile = mediaURL(block.imageMobile as MediaType, 'large') || mediaURL(block.imageMobile as MediaType)
  const style = {
    ...(desktop ? { '--pb-img': `url("${desktop}")` } : {}),
    ...(mobile || desktop ? { '--pb-img-m': `url("${mobile || desktop}")` } : {}),
  } as React.CSSProperties
  return (
    <section className="ks-pbanner">
      {block.crumbLabel ? (
        <div className="ks-wrap">
          <nav aria-label="Breadcrumb" className="ks-pbanner__crumbs">
            <Link href="/">Home</Link>
            <svg aria-hidden="true" height="10" viewBox="0 0 8 12" width="7">
              <path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <span aria-current="page">{block.crumbLabel}</span>
          </nav>
        </div>
      ) : null}
      <div className="ks-wrap ks-pbanner__wrap">
        <div className="ks-pbanner__box" style={style}>
          <div className="ks-pbanner__text">
            <h1 className="ks-pbanner__title">{block.title}</h1>
            {block.text ? <p className="ks-pbanner__sub">{block.text}</p> : null}
          </div>
        </div>
      </div>
    </section>
  )
}
