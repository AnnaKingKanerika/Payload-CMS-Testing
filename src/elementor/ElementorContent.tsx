import React from 'react'

import { absoluteSchemaUrlsInHtml } from '@/lib/site/schemaCode'
import { absoluteUrl } from '@/lib/site/siteUrl'
import { isPreview } from '@/lib/site/data'

import { BookingCalendar } from '@/blocks/booking/BookingCalendar'
import '@/blocks/blocks.css'
import { GET_STARTED_CONTAINER, GlobalContainer } from '@/sections/RenderSections'

import { formTopicMessage } from '@/lib/forms/formTopic'
import { feedSettings, feedVideos, findFeed } from '@/lib/youtube/server'

import { ELEMENTOR_ASSETS_VERSION } from './assetsVersion'
import { type ElementorFeedData, ElementorFeeds } from './ElementorFeeds'
import { ElementorInteractions } from './ElementorInteractions'
import { idOf, loadElementorLookups } from './lookups'
import { renderElementor } from './render'
import './roi-calculators.css'

type Content = Parameters<typeof renderElementor>[0]

const escHtml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Embeds WordPress's cookie plugin (Complianz) had blocked until consent (src="about:blank", the
 * real address in data-src-cmplz): the site has no cookie banner, so they load as normal embeds.
 */
const unblockEmbeds = (html: string) =>
  html.includes('data-src-cmplz')
    ? html.replace(/<iframe\b[^>]*\bdata-src-cmplz="[^"]*"[^>]*>/g, (tag) => tag.replace(/\ssrc="about:blank"/, '').replace(/\bdata-src-cmplz=/, 'src='))
    : html

/**
 * Smash Balloon feeds kept as WordPress rendered them ([youtube-feed feed=N]): hidden, with a
 * <div data-kc-ytfeed="N"> before each, where ElementorFeeds draws the feed from Tools → YouTube Playlists.
 */
const youtubeFeedPlaceholders = (html: string) =>
  html.includes('sb_youtube')
    ? html.replace(/<div\b([^>]*\bclass="[^"]*\bsb_youtube\b[^"]*"[^>]*)>/g, (tag, attrs: string) => {
        const wp = attrs.match(/data-shortcode-atts="\{&quot;feed&quot;:&quot;(\d+)&quot;/)?.[1]
        return wp ? `<div data-kc-ytfeed="${wp}"></div><div${attrs} hidden data-kc-sb-hidden>` : tag
      })
    : html

/** The WordPress feed numbers of the feeds in a page's HTML. */
const feedNumbers = (html: string) => [...new Set([...html.matchAll(/data-kc-ytfeed="(\d+)"/g)].map((m) => Number(m[1])))]

async function loadFeeds(numbers: number[]): Promise<ElementorFeedData[]> {
  const out: ElementorFeedData[] = []
  for (const wp of numbers) {
    const doc = await findFeed({ by: 'wp', value: wp }).catch(() => null)
    if (!doc) continue
    const { videos, channel } = await feedVideos(doc)
    if (videos.length) out.push({ wp, settings: feedSettings(doc), videos, channel: channel ?? null })
  }
  return out
}

/**
 * Elementor templates drawn with the site's own Reusable Container instead (one component used
 * everywhere, edited in one place): Elementor's "Get Started form" section (#662) is the home page's
 * "Get Started" form with the gradient background (Reusable Containers → get-started-form).
 */
const SHARED_SECTIONS: Record<number, string> = {
  662: GET_STARTED_CONTAINER,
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
  formTopic,
}: {
  pageTitle?: string | null
  /** Pages → Form topic: the forms' "I need help with … solutions." uses it. */
  formTopic?: string | null
  content: Content
  wpId: number
  bodyClasses?: string | null
  css?: string | null
}) {
  const draft = await isPreview()
  const { lookups, templates } = await loadElementorLookups(content, { draft, pageTitle })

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
    // Schema written in HTML blocks gets full addresses (its links were made relative).
    const html = absoluteSchemaUrlsInHtml(youtubeFeedPlaceholders(unblockEmbeds(renderElementor({ ...content, root: { ...content!.root, children: run } } as Content, lookups))), absoluteUrl)
    // The message text WordPress put in the forms (the page's or the Get Started template's) → this page's topic.
    parts.push({ kind: 'html', html: formTopic ? html.replace(/I need help with [^<]{1,120}? (solutions|Migration)\./g, (_m, ending: 'solutions' | 'Migration') => escHtml(formTopicMessage(formTopic, ending))) : html })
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
  const feeds = await loadFeeds(feedNumbers(parts.map((p) => (p.kind === 'html' ? p.html : '')).join('')))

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
      {feeds.length ? (
        <>
          <style dangerouslySetInnerHTML={{ __html: '.kc-el [data-kc-sb-hidden]{display:none!important}' }} />
          <ElementorFeeds feeds={feeds} />
        </>
      ) : null}
      <ElementorInteractions />
    </>
  )
}
