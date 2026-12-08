import React from 'react'

import type { Archive, ListingTemplate } from '@/lib/site/data'

import { YouTubeFeedServer } from '../../YouTubeFeed/YouTubeFeedServer'
import { ListingHead } from '../ListingPage'
import { VideoTabs } from './VideoTabs'
import '../../YouTubeFeed/youtube-feed.css'
import './video-tabs.css'

/**
 * "Video tabs" listing layout (Elementor archive template 74799, Videos on kanerika.com): the banner
 * ("Video Hub"), then one tab per YouTube feed (Tools → YouTube Playlists). Every feed is drawn on
 * the server; the tabs only show one at a time.
 */
export function VideoTabsListing({ archive, template }: { archive: Archive; template: ListingTemplate }) {
  const tabs = (template.videoTabs?.tabs ?? []).filter((t) => t.label && t.feed)
  return (
    <div className="bl bl--videos">
      <ListingHead archive={archive} banner={template.banner} />
      {!template.banner?.heading ? <h1 className="bl-sr">{archive.term.name}</h1> : null}
      {tabs.length ? (
        <section className="bl-vtabs">
          <div className="container">
            <VideoTabs
              labels={tabs.map((t) => t.label)}
              panels={tabs.map((t) => (
                <YouTubeFeedServer feed={t.feed} key={t.id ?? t.label} />
              ))}
            />
          </div>
        </section>
      ) : null}
    </div>
  )
}
