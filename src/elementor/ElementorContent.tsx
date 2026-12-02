import React from 'react'

import { getPayloadClient, isPreview } from '@/lib/site/data'

import { BookingCalendar } from '@/blocks/booking/BookingCalendar'
import '@/blocks/blocks.css'
import { GET_STARTED_CONTAINER, GlobalContainer } from '@/sections/RenderSections'

import { ELEMENTOR_ASSETS_VERSION } from './assetsVersion'
import { ElementorInteractions } from './ElementorInteractions'
import { renderElementor, type MediaInfo, type TemplateInfo } from './render'

type Content = Parameters<typeof renderElementor>[0]
type TemplateDoc = { id: number; _status?: string; templateType?: string; block?: { content?: Content; elementor?: { wpId?: number | null; css?: string | null } | null } | null }

/**
 * Elementor templates drawn with the site's own Reusable Container instead (one component used
 * everywhere, edited in one place): Elementor's "Get Started form" section (#662) is the home page's
 * "Get Started" form with the gradient background (Reusable Containers → get-started-form).
 */
const SHARED_SECTIONS: Record<number, string> = {
  662: GET_STARTED_CONTAINER,
}

const idOf = (v: unknown): number | null =>
  typeof v === 'number' ? v : v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'number' ? (v as { id: number }).id : null

/** Media and Reuse Template ids used anywhere in a layout (any depth). */
function collect(value: unknown, media: Set<number>, templates: Set<number>) {
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) return value.forEach((v) => collect(v, media, templates))
  const o = value as Record<string, unknown>
  if (o.type === 'block' && o.fields && typeof o.fields === 'object') {
    const f = o.fields as Record<string, unknown>
    const image = idOf(f.image)
    if (image) media.add(image)
    const template = idOf(f.template)
    if (template) templates.add(template)
    for (const it of (f.items as { image?: unknown }[] | undefined) ?? []) {
      const i = idOf(it?.image)
      if (i) media.add(i)
    }
  }
  for (const v of Object.values(o)) collect(v, media, templates)
}

/**
 * A page (or Reuse Template) migrated from Elementor: its stored CSS, then its layout drawn with
 * Elementor's markup inside the wrapper WordPress had (body classes → ".kc-el …"), so the CSS
 * applies exactly as on kanerika.com. Templates used by "Template" widgets come with their CSS.
 */
export async function ElementorContent({
  content,
  wpId,
  bodyClasses,
  css,
  pageTitle,
}: {
  pageTitle?: string | null
  content: Content
  wpId: number
  bodyClasses?: string | null
  css?: string | null
}) {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const mediaIds = new Set<number>()
  const templateIds = new Set<number>()
  collect(content, mediaIds, templateIds)

  // Templates (and the templates / media they use in turn).
  const templates = new Map<number, TemplateInfo & { css?: string | null }>()
  let pending = [...templateIds]
  while (pending.length) {
    const { docs } = await payload.find({ collection: 'reuse-templates', where: { id: { in: pending } }, depth: 0, limit: pending.length, draft, overrideAccess: true })
    pending = []
    for (const d of docs as unknown as TemplateDoc[]) {
      if (d.templateType !== 'block' || (!draft && d._status !== 'published')) continue
      templates.set(d.id, { content: d.block?.content, wpId: d.block?.elementor?.wpId, css: d.block?.elementor?.css })
      const more = new Set<number>()
      collect(d.block?.content, mediaIds, more)
      for (const t of more) if (!templates.has(t) && !templateIds.has(t)) (templateIds.add(t), pending.push(t))
    }
  }

  const media = new Map<number, MediaInfo>()
  if (mediaIds.size) {
    const { docs } = await payload.find({ collection: 'media', where: { id: { in: [...mediaIds] } }, depth: 0, limit: mediaIds.size, overrideAccess: true })
    for (const d of docs as unknown as { id: number; url?: string | null; alt?: string | null; width?: number | null; height?: number | null }[]) {
      if (d.url) media.set(d.id, { url: d.url, alt: d.alt, width: d.width, height: d.height })
    }
  }

  const lookups = {
    pageTitle,
    media: (v: unknown) => {
      const id = idOf(v)
      return id ? (media.get(id) ?? null) : null
    },
    template: (v: unknown) => {
      const id = idOf(v)
      return id ? (templates.get(id) ?? null) : null
    },
  }

  // The layout in parts: Elementor sections, and in between the site's shared sections (a
  // top-level section that only calls one of the SHARED_SECTIONS templates).
  type Node = { type?: string; fields?: Record<string, unknown> }
  /** A top-level section holding only the WordPress booking calendar shortcode: its height. */
  const bookingOf = (node: Node): number | null => {
    if (node.type !== 'block' || node.fields?.blockType !== 'elContainer') return null
    const kids = (((node.fields.content as Content)?.root?.children ?? []) as Node[]).filter((k) => k.type === 'block')
    if (kids.length !== 1) return null
    const html = String(kids[0].fields?.html ?? '')
    if (!html.includes('dk_ip_fallback_location')) return null
    return Number(html.match(/data-height="(\d+)"/)?.[1]) || 700
  }
  const sharedSlugOf = (node: Node): string | null => {
    if (node.type !== 'block' || node.fields?.blockType !== 'elContainer') return null
    const kids = (((node.fields.content as Content)?.root?.children ?? []) as Node[]).filter((k) => k.type === 'block')
    if (kids.length !== 1) return null
    const w = kids[0].fields ?? {}
    // Called as a Template widget…
    if (w.widgetType === 'template') {
      const wp = templates.get(idOf(w.template) ?? -1)?.wpId
      return wp ? (SHARED_SECTIONS[wp] ?? null) : null
    }
    // …or through a shortcode ([elementor-template id="662"]), kept as its rendered section.
    if (w.widgetType === 'static' || w.widgetType === 'shortcode' || w.widgetType === 'html') {
      const html = String(w.html ?? '')
      const id = html.match(/data-elementor-type=\\?"section\\?"\s+data-elementor-id=\\?"(\d+)\\?"/)?.[1]
      return id ? (SHARED_SECTIONS[Number(id)] ?? null) : null
    }
    return null
  }
  const parts: ({ kind: 'html'; html: string } | { kind: 'shared'; slug: string } | { kind: 'booking'; height: number })[] = []
  let run: Node[] = []
  const flush = () => {
    if (!run.length) return
    parts.push({ kind: 'html', html: renderElementor({ ...content, root: { ...content!.root, children: run } } as Content, lookups) })
    run = []
  }
  for (const node of ((content?.root?.children ?? []) as Node[])) {
    const slug = sharedSlugOf(node)
    const booking = slug ? null : bookingOf(node)
    if (slug) {
      flush()
      parts.push({ kind: 'shared', slug })
    } else if (booking) {
      // The booking calendar: the site's component (the WordPress script asked WordPress which calendar to show).
      flush()
      parts.push({ kind: 'booking', height: booking })
    } else run.push(node)
  }
  flush()

  const allCss = [css ?? '', ...[...templates.values()].map((t) => t.css ?? '')].join('\n')

  return (
    <>
      {/*
        The original cascade, in three parts (scripts/pages/build-shared-css.ts): CSS WordPress loaded
        before the page's own (shared, cached), the page's own Elementor CSS, then the CSS loaded after
        it (shared, cached). Rendered in place, in this order.
      */}
      <link href={`/elementor/base-pre.css?v=${ELEMENTOR_ASSETS_VERSION}`} rel="stylesheet" />
      <style dangerouslySetInnerHTML={{ __html: allCss }} />
      <link href={`/elementor/base-post.css?v=${ELEMENTOR_ASSETS_VERSION}`} rel="stylesheet" />
      {/*
        A page's "body { height: 100vh }" (the AI agents' upload tool) is harmless on WordPress: the
        page scrolls past the body. Here body rules style the content wrapper, and a fixed height
        would let the content spill over the sections after it (the shared Get Started form). The
        wrapper always takes its content's height.
      */}
      <style dangerouslySetInnerHTML={{ __html: '.kc-el{height:auto!important;min-height:0!important;max-height:none!important}' }} />
      {/* The site-wide voice-to-text button on form message fields (ElementorInteractions). */}
      <link href={`/elementor/voice-input.css?v=${ELEMENTOR_ASSETS_VERSION}`} rel="stylesheet" />
      {parts.map((part, i) =>
        part.kind === 'shared' ? (
          <GlobalContainer key={`shared-${i}`} slug={part.slug} />
        ) : part.kind === 'booking' ? (
          <div className="kc-booking-section" key={`booking-${i}`}>
            <BookingCalendar height={part.height} />
          </div>
        ) : (
          <div className={`kc-el ${bodyClasses ?? ''}`.trim()} key={`el-${i}`}>
            <div className={`elementor elementor-${wpId}`} data-elementor-id={wpId} data-elementor-type="wp-page" dangerouslySetInnerHTML={{ __html: part.html }} />
          </div>
        ),
      )}
      <ElementorInteractions />
    </>
  )
}
