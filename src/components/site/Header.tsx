import React from 'react'

import { getLinker, getSiteTemplates, getUpcomingWebinar } from '@/lib/site/data'
import { docPath } from '@/lib/site/routes'

import './header.css'
import { HeaderNav, type NavMenu } from './HeaderNav'
import { mediaURL } from './Media'

type LinkItem = { label?: string | null; url?: string | null }
type Upload = unknown

type MenuTab = {
  tabLabel?: string | null
  tabUrl?: string | null
  heading?: string | null
  subheading?: string | null
  columns?: '1' | '2' | '3' | null
  intro?: { icon?: Upload; text?: string | null; buttonLabel?: string | null; buttonUrl?: string | null } | null
  items?: (LinkItem & { description?: string | null; icon?: Upload })[] | null
  links?: LinkItem[] | null
}
type MenuItem = {
  label: string
  url?: string | null
  groups?: MenuTab[] | null
  promo?: { title?: string | null; url?: string | null; buttonLabel?: string | null; image?: Upload } | null
}
export type HeaderData = {
  logo?: Upload
  menu?: MenuItem[] | null
  cta?: LinkItem | null
  call?: { title?: string | null; display?: string | null; number?: string | null } | null
  search?: { placeholder?: string | null; quickLinks?: LinkItem[] | null } | null
  mobileButtons?: LinkItem[] | null
}

const links = (list?: LinkItem[] | null) =>
  (list ?? []).filter((l) => l.label && l.url).map((l) => ({ label: l.label!, url: l.url! }))

/**
 * Site header from the Reuse Template marked "Use on all pages" (Reuse Templates > Header).
 * Same layout as the Elementor "Global Header": logo, click-to-open mega menus (tabs on the left,
 * icon cards on the right, an upcoming-event card), search panel, call box and Contact Us.
 * This server part reads the template; HeaderNav adds the clicks.
 */
export async function Header() {
  const [{ header, footer }, webinar, linker] = await Promise.all([getSiteTemplates(), getUpcomingWebinar(), getLinker()])
  // The webinar card (menus with a card set up): the next upcoming webinar (getUpcomingWebinar), else the card filled in by hand.
  const upcoming = webinar
    ? {
        title: webinar.title,
        url: docPath(linker, 'webinars', webinar),
        image: mediaURL(webinar.carousel_image as never, 'medium') ?? mediaURL(webinar.featuredImage as never, 'medium'),
      }
    : null
  const data = (header?.header ?? {}) as HeaderData
  const social = ((footer?.footer as { socialLinks?: { platform: string; url: string }[] } | undefined)?.socialLinks ?? []).map((s) => ({
    platform: s.platform,
    url: s.url,
  }))

  const menu: NavMenu[] = (data.menu ?? []).map((m) => ({
    label: m.label,
    url: m.url || null,
    tabs: (m.groups ?? []).map((t) => ({
      label: t.tabLabel || t.heading || '',
      url: t.tabUrl || null,
      heading: t.heading || null,
      subheading: t.subheading || null,
      columns: t.columns || '2',
      intro:
        t.intro && (t.intro.text || t.intro.buttonLabel)
          ? {
              icon: mediaURL(t.intro.icon as never),
              text: t.intro.text || null,
              button: t.intro.buttonLabel && t.intro.buttonUrl ? { label: t.intro.buttonLabel, url: t.intro.buttonUrl } : null,
            }
          : null,
      cards: (t.items ?? [])
        .filter((c) => c.label && c.url)
        .map((c) => ({ label: c.label!, url: c.url!, description: c.description || null, icon: mediaURL(c.icon as never) })),
      buttons: links(t.links),
    })),
    event: !m.promo?.title
      ? null
      : upcoming
        ? { ...upcoming, button: m.promo.buttonLabel || 'Register Now' }
        : m.promo.url
          ? { title: m.promo.title, url: m.promo.url, button: m.promo.buttonLabel || 'Register Now', image: mediaURL(m.promo.image as never, 'medium') }
          : null,
  }))

  return (
    <HeaderNav
      call={data.call?.number ? { title: data.call.title || 'call/text us now', display: data.call.display || data.call.number, number: data.call.number } : null}
      cta={data.cta?.label && data.cta.url ? { label: data.cta.label, url: data.cta.url } : null}
      logo={mediaURL(data.logo as never) ?? '/brand/kanerika-logo.svg'}
      menu={menu}
      mobileButtons={links(data.mobileButtons)}
      search={{ placeholder: data.search?.placeholder || 'Search...', quickLinks: links(data.search?.quickLinks) }}
      social={social}
    />
  )
}
