import React from 'react'

import type { Webinar } from '@/payload-types'
import { ElementorContent } from '@/elementor/ElementorContent'

import { WebinarPage } from './webinar/WebinarPage'

/**
 * Events & Webinars single page (layout and forms in ./webinar). A webinar built in Elementor as a
 * landing page of its own (the "in a Day" workshops, FabCon...) shows that layout instead, as Pages do.
 */
export function WebinarTemplate({ webinar }: { webinar: Webinar }) {
  const el = (webinar as { elementor?: { wpId?: number | null; bodyClasses?: string | null; css?: string | null } | null }).elementor
  if (el?.wpId) {
    return (
      <article className="kc-el-page">
        <ElementorContent bodyClasses={el.bodyClasses} content={webinar.content as never} css={el.css} pageTitle={webinar.title} wpId={el.wpId} />
      </article>
    )
  }
  return <WebinarPage webinar={webinar} />
}
