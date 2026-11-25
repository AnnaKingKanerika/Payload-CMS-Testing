import React from 'react'

import type { Webinar } from '@/payload-types'

import { WebinarPage } from './webinar/WebinarPage'

/** Events & Webinars single page (layout and forms in ./webinar). */
export function WebinarTemplate({ webinar }: { webinar: Webinar }) {
  return <WebinarPage webinar={webinar} />
}
