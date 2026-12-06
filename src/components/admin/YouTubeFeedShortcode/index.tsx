'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React from 'react'

import { Shortcode } from '../Shortcode'

/** YouTube Feeds: the feed's shortcode to copy into any page or post (after the first save). */
export function YouTubeFeedShortcode() {
  const { id } = useDocumentInfo()
  const wpFeed = useFormFields(([fields]) => fields.wpFeedId?.value as number | undefined)
  if (!id) return <p className="field-description">Save the feed to get its shortcode.</p>
  return (
    <Shortcode
      code={`[youtube-feed id=${id}]`}
      help={`Paste it into a post or page on a line of its own, or use the “YouTube Feed” block.${wpFeed ? ` WordPress’s [youtube-feed feed=${wpFeed}] shows this feed too.` : ''}`}
    />
  )
}
