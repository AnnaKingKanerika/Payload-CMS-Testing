import React from 'react'

import type { Checklist } from '@/payload-types'
import { getListingCrumb } from '@/lib/site/data'

import { formatDate } from '../../blocks'
import { mediaURL } from '../../Media'
import { RichText } from '../../RichText'
import { WhitepaperForm } from '../single/WhitepaperForm'
import { Crumbs } from './Crumbs'
import '../single/post-page.css'
import './resource.css'

const Calendar = () => (
  <svg aria-hidden="true" height="18" viewBox="0 0 18 18" width="18">
    <rect fill="none" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.5" width="15" x="1.5" y="2.75" />
    <path d="M1.5 7h15M5.5 1v3.5M12.5 1v3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
  </svg>
)

/** The consent line of kanerika.com's download forms. */
export const CONSENT =
  'I agree to receive marketing messages from Kanerika via automated calls, texts, or emails. This isn’t required for purchase and I can opt out anytime.'

/**
 * Checklist (Elementor single template "Checklist" 156369): breadcrumbs, then 70% / 30% columns.
 * Left: the featured image as a 450px banner, the date, the content. Right (sticky): "Download Your
 * Checklist" and the checklist form; after it is sent the Checklist PDF opens in a new tab.
 */
export async function ChecklistPage({ doc }: { doc: Checklist }) {
  const listing = (await getListingCrumb('checklists')) ?? { label: 'Checklists', href: '/resources/checklists/' }
  const banner = mediaURL(doc.featuredImage, 'large') ?? mediaURL(doc.featuredImage)
  const date = formatDate(doc.publishedAt)

  return (
    <article className="rs rs--checklist">
      <div className="rs-crumbs-row rs-crumbs-row--checklist">
        <div className="rs-wrap">
          <Crumbs items={[listing, { label: doc.title }]} />
        </div>
      </div>

      <div className="rs-wrap rs-cl">
        <div className="rs-cl__main">
          <div aria-label={doc.title} className="rs-cl__banner" role="img" style={banner ? { backgroundImage: `url("${banner}")` } : undefined} />
          <div>
            {date ? (
              <p className="rs-cl__date">
                <Calendar />
                <time dateTime={doc.publishedAt ?? undefined}>{date}</time>
              </p>
            ) : null}
            <RichText className="pp-wp__content rs-cl__content" data={doc.content} />
          </div>
        </div>

        <aside className="rs-cl__side">
          <div className="rs-cl__sticky">
            {/* An h1 on kanerika.com too: the banner image carries the title. */}
            <h1 className="pp-wp__heading">Download Your Checklist</h1>
            <WhitepaperForm
              businessEmailOnly
              collection="checklists"
              consent={CONSENT}
              formName="Checklist Form"
              postId={doc.id}
              submitLabel="Download Now"
              title={doc.title}
            />
          </div>
        </aside>
      </div>
    </article>
  )
}
