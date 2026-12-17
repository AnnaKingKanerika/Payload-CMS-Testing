import React from 'react'

import { getPayloadClient } from '@/lib/site/data'
import { pathLines } from '@/lib/site/pathMatch'
import type { Popup } from '@/payload-types'

import { PopupTriggers } from './PopupTriggers'
import type { PopupRule } from './types'

const num = (on: boolean | null | undefined, n: number | null | undefined) => (on && typeof n === 'number' ? n : undefined)
const list = (on: boolean | null | undefined, l: string[] | null | undefined) => (on && l?.length ? l : undefined)
const yes = (on: boolean | null | undefined) => (on ? (true as const) : undefined)

/** Only the switched-on triggers and rules, so each page carries as little as possible. */
function toRule(d: Popup): PopupRule {
  const scroll = d.on_scroll
  const hide = d.hide_logged_in
  const rule: PopupRule = {
    slug: d.slug as string,
    frequency: d.frequency || 'session',
    selector: d.selector?.trim() || null,
    include: pathLines(d.include),
    exclude: pathLines(d.exclude),
    triggers: {
      load: num(d.on_load?.on, d.on_load?.delay ?? 0),
      scrollDown: num(scroll?.on && scroll.direction !== 'up', scroll?.percent ?? 50),
      scrollUp: yes(scroll?.on && scroll.direction === 'up'),
      scrollTo: (d.on_scroll_to?.on && d.on_scroll_to.selector?.trim()) || undefined,
      clicks: num(d.on_click?.on, d.on_click?.clicks ?? 1),
      inactivity: num(d.on_inactivity?.on, d.on_inactivity?.seconds),
      exit: yes(d.on_exit?.on),
      adblock: yes(d.on_adblock?.on),
    },
    rules: {
      views: num(d.after_views?.on, d.after_views?.views),
      sessions: num(d.after_sessions?.on, d.after_sessions?.sessions),
      upTo: num(d.up_to?.on, d.up_to?.times),
      fromUrl: list(d.from_url?.on, pathLines(d.from_url?.urls)),
      arrivingFrom: list(d.arriving_from?.on, d.arriving_from?.sources),
      hideLoggedIn: hide?.on ? (hide.who === 'custom' ? (hide.roles ?? []) : 'all') : undefined,
      devices: list(d.devices?.on, d.devices?.list),
      browsers: list(d.browsers?.on, d.browsers?.list),
      start: (d.schedule?.on && d.schedule.start) || undefined,
      end: (d.schedule?.on && d.schedule.end) || undefined,
    },
  }
  // Drop the empty keys (they would still be written into every page).
  for (const o of [rule.triggers, rule.rules] as Record<string, unknown>[]) for (const k in o) if (o[k] === undefined) delete o[k]
  return rule
}

/** Reuse Templates → Popups: only the open rules of the active ones go into the page. */
export async function PopupHost() {
  const payload = await getPayloadClient()
  const found = await payload
    .find({
      collection: 'popups',
      where: { active: { equals: true } },
      select: { booking: false, webinar: false, title: false },
      depth: 0,
      limit: 20,
    })
    .catch(() => null)
  const rules = (found?.docs ?? []).map((d) => toRule(d as Popup))
  return rules.length ? <PopupTriggers rules={rules} /> : null
}
