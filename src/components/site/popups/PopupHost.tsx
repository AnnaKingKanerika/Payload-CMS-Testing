import React from 'react'

import { getPayloadClient } from '@/lib/site/data'
import { pathLines } from '@/lib/site/pathMatch'

import { PopupTriggers } from './PopupTriggers'
import type { PopupRule } from './types'

/** Reuse Templates → Popups: only the open rules of the active ones go into the page. */
export async function PopupHost() {
  const payload = await getPayloadClient()
  const found = await payload
    .find({
      collection: 'popups',
      where: { active: { equals: true } },
      select: { slug: true, delay: true, frequency: true, selector: true, exclude: true },
      depth: 0,
      limit: 20,
    })
    .catch(() => null)
  const rules: PopupRule[] = (found?.docs ?? []).map((d) => ({
    slug: d.slug as string,
    delay: typeof d.delay === 'number' ? d.delay : null,
    frequency: (d.frequency as PopupRule['frequency']) || 'session',
    selector: d.selector?.trim() || null,
    exclude: pathLines(d.exclude),
  }))
  return rules.length ? <PopupTriggers rules={rules} /> : null
}
