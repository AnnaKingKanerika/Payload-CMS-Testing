'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import React from 'react'

import { Shortcode } from '../Shortcode'

/** Podcast Episodes: the podcast's shortcode to copy into any page or post (after the first save). */
export function PodcastFeedShortcode() {
  const { id } = useDocumentInfo()
  if (!id) return <p className="field-description">Save the podcast to get its shortcode.</p>
  return (
    <Shortcode
      code={`[podcast-feed id=${id}]`}
      help="Paste it into a post or page on a line of its own (or into an Elementor “HTML” widget), or use the “Podcast Episodes” block."
    />
  )
}
