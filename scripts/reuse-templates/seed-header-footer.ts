/**
 * Seeds the Reuse Templates "Kanerika Header" and "Kanerika Footer" from the Elementor header and
 * footer on kanerika.com, keeping their layout: mega menus with tabs and icon cards, the call box,
 * the search panel; the footer's link grid, badges and legal bar.
 *
 *   npm run templates:seed           (add --dry to only print what was found)
 *
 * Reads with plain GETs: the public homepage and the header's Elementor stylesheet (for the menu
 * icons). WordPress is not changed. Writes to the local CMS: the two templates (published, used on
 * all pages) and only the images they use (menu icons, the event card image, footer badges).
 * Running it again updates them instead of duplicating.
 */
import 'dotenv/config'

import config from '@payload-config'
import { JSDOM } from 'jsdom'
import { getPayload, type Payload } from 'payload'

const SOURCE = 'https://kanerika.com/'
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS template import)' }

type Link = { label: string; url: string }
type Card = Link & { description?: string; iconSrc?: string }
type Tab = {
  tabLabel?: string
  tabUrl?: string
  heading?: string
  subheading?: string
  columns: '1' | '2' | '3'
  intro?: { iconSrc?: string; text?: string; buttonLabel?: string; buttonUrl?: string }
  items: Card[]
  links: Link[]
}
type Menu = { label: string; url?: string; tabs: Tab[]; promo?: { title: string; url: string; buttonLabel: string; imageSrc?: string } }

const clean = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').replace(/​/g, '').trim()

/** https://kanerika.com/x/ -> /x/ (site-relative, so it works on any domain). */
const rel = (href: string | null | undefined) => {
  const h = (href ?? '').trim()
  return h.replace(/^https?:\/\/(www\.)?kanerika\.com(?=\/|$)/i, '') || '/'
}

const abs = (src: string) => (src.startsWith('//') ? `https:${src}` : src.startsWith('/') ? `https://kanerika.com${src}` : src)

/** Hidden on the live site (Elementor "hide" class, e.g. the unused Pricing card). */
const isHidden = (el: Element) => Boolean(el.closest('.hide'))

/** Elementor widget id -> icon URL, from the header stylesheet's `.elementor-element-ID svg{background-image:url(...)}` rules. */
function iconMap(css: string) {
  const map = new Map<string, string>()
  for (const m of css.matchAll(/([^{}]+)\{background-image:url\(([^)]+)\)\}/g)) {
    const url = m[2].replace(/["']/g, '')
    for (const id of m[1].matchAll(/elementor-element-([a-z0-9]+) svg/g)) map.set(id[1], url)
  }
  return map
}

function parsePanel(panel: Element, icons: Map<string, string>): Tab {
  const tab: Tab = { columns: '2', items: [], links: [] }

  // Intro row: an icon widget with a tagline and a button (Products > FLIP).
  const iconWidget = Array.from(panel.querySelectorAll('.elementor-widget-icon')).find((w) => !isHidden(w))
  const introBox = iconWidget?.closest('.e-con')?.parentElement?.closest('.e-con') ?? null
  if (iconWidget && introBox) {
    const btn = introBox.querySelector('a.elementor-button')
    tab.intro = {
      iconSrc: icons.get(iconWidget.getAttribute('data-id') ?? ''),
      text: clean(introBox.querySelector('.elementor-heading-title')?.textContent),
      buttonLabel: clean(btn?.textContent) || undefined,
      buttonUrl: btn ? rel(btn.getAttribute('href')) : undefined,
    }
  }

  const headings = Array.from(panel.querySelectorAll('.elementor-widget-heading .elementor-heading-title'))
    .filter((h) => !isHidden(h) && !(introBox && introBox.contains(h)))
    .map((h) => clean(h.textContent))
    .filter(Boolean)
  if (tab.intro) tab.subheading = headings[0]
  else [tab.heading, tab.subheading] = headings

  for (const box of Array.from(panel.querySelectorAll('.elementor-widget-icon-box'))) {
    if (isHidden(box)) continue
    const a = box.querySelector('.elementor-icon-box-title a') ?? box.querySelector('a')
    const label = clean(box.querySelector('.elementor-icon-box-title')?.textContent)
    if (!label || !a) continue
    tab.items.push({
      label,
      url: rel(a.getAttribute('href')),
      description: clean(box.querySelector('.elementor-icon-box-description')?.textContent) || undefined,
      iconSrc: icons.get(box.getAttribute('data-id') ?? ''),
    })
  }

  for (const a of Array.from(panel.querySelectorAll('a.elementor-button'))) {
    if (isHidden(a) || (introBox && introBox.contains(a))) continue
    tab.links.push({ label: clean(a.textContent), url: rel(a.getAttribute('href')) })
  }
  return tab
}

function parseHeader(root: Element, icons: Map<string, string>) {
  const menus: Menu[] = []
  let mobileButtons: Link[] = []

  const items = Array.from(root.querySelectorAll('.website_mega_menu .e-n-menu-item')).filter(
    (li) => !li.parentElement?.closest('.e-n-menu-item'),
  )
  for (const li of items) {
    const label = clean(li.querySelector('.e-n-menu-title-text')?.textContent)
    const content = li.querySelector('.e-n-menu-content')
    if (label === 'Mobile') {
      mobileButtons = Array.from(content?.querySelectorAll('a.elementor-button') ?? []).map((a) => {
        const href = a.getAttribute('href') ?? ''
        return { label: clean(a.textContent), url: href.startsWith('tel:') ? decodeURIComponent(href) : rel(href) }
      })
      continue
    }
    if (!content || !content.querySelector('.elementor-widget-icon-box')) {
      menus.push({ label, url: rel(li.querySelector('.e-n-menu-title a')?.getAttribute('href') ?? '/'), tabs: [] })
      continue
    }

    const menu: Menu = { label, tabs: [] }
    const tabsWidget = content.querySelector('.e-n-tabs')
    if (tabsWidget) {
      const titles = Array.from(tabsWidget.querySelectorAll(':scope > .e-n-tabs-heading > .e-n-tab-title')).map((b) => clean(b.textContent))
      const panels = Array.from(tabsWidget.querySelectorAll(':scope > .e-n-tabs-content > .e-con'))
      panels.forEach((p, i) => {
        const tab = parsePanel(p, icons)
        tab.tabLabel = titles[i]
        if (!tab.items.length) {
          // A tab that only redirects (Resources > Events & Webinars).
          const target = p.innerHTML.match(/location\.href\s*=\s*['"]([^'"]+)['"]/)?.[1]
          if (!target) return
          tab.tabUrl = rel(target)
        }
        menu.tabs.push(tab)
      })
    } else {
      const tab = parsePanel(content, icons)
      tab.columns = '3' // single-panel grid (Industries): three cards per row
      menu.tabs.push(tab)
    }

    const post = content.querySelector('.menu_post')
    if (post) {
      const a = post.querySelector('.elementor-post__title a') ?? post.querySelector('a')
      const img = post.querySelector('img')
      menu.promo = {
        title: clean(post.querySelector('.elementor-post__title')?.textContent),
        url: rel(a?.getAttribute('href')),
        buttonLabel: clean(post.querySelector('.elementor-post__read-more')?.textContent) || 'Register Now',
        imageSrc: (img?.getAttribute('data-lazy-src') || img?.getAttribute('src') || '').replace(/-\d+x\d+(\.\w+)$/, '$1') || undefined,
      }
    }
    menus.push(menu)
  }

  const callBox = root.querySelector('.call_us_button')
  const call = callBox
    ? {
        title: clean(callBox.querySelector('.elementor-icon-box-title')?.textContent),
        display: clean(callBox.querySelector('.elementor-icon-box-description')?.textContent),
        number: decodeURIComponent((callBox.querySelector('a')?.getAttribute('href') ?? '').replace(/^tel:/, '')),
      }
    : null

  const ctaLink = Array.from(root.querySelectorAll('.cta_section a.elementor-button')).find((a) => /contact/i.test(a.textContent ?? ''))
  const quickLinks = Array.from(root.querySelectorAll('.quickLinks .e-n-menu-title')).map((t) => ({
    label: clean(t.textContent),
    url: rel(t.querySelector('a')?.getAttribute('href')),
  }))

  return {
    menus,
    cta: ctaLink ? { label: clean(ctaLink.textContent), url: rel(ctaLink.getAttribute('href')) } : null,
    call,
    search: { placeholder: 'Search...', quickLinks },
    mobileButtons,
  }
}

function parseFooter(root: Element) {
  const platformOf = (cls: string) => {
    const m = cls.match(/elementor-social-icon-([a-z]+)/)?.[1] ?? ''
    return m === 'twitter' || m === 'x' ? 'x' : ['linkedin', 'youtube', 'instagram', 'facebook'].includes(m) ? m : null
  }

  const about = clean(
    Array.from(root.querySelectorAll('.footer-logo-section .elementor-widget-text-editor'))
      .map((t) => t.textContent)
      .find((t) => /kanerika is/i.test(t ?? '')),
  )
  const newsletterHeading = clean(root.querySelector('.foot-news .elementor-widget-text-editor')?.textContent)
  const social = Array.from(root.querySelectorAll('.social-i a'))
    .map((a) => ({ platform: platformOf(a.className), url: a.getAttribute('href') ?? '' }))
    .filter((s): s is { platform: string; url: string } => Boolean(s.platform && s.url))

  const columnOf = (el: Element, inline: boolean) => ({
    title: clean(el.querySelector('.elementor-heading-title')?.textContent),
    inline,
    links: Array.from(el.querySelectorAll('.elementor-icon-list-item a')).map((a) => ({ label: clean(a.textContent), url: rel(a.getAttribute('href')) })),
  })
  const [grid, ...rows] = Array.from(root.querySelectorAll('.footer-link-section'))
  const columns = [
    ...Array.from(grid?.querySelectorAll(':scope > .e-con-inner > .e-con, :scope > .e-con') ?? []).map((c) => columnOf(c, false)),
    ...rows.map((r) => columnOf(r, true)),
  ].filter((c) => c.title && c.links.length)

  // Badges: two groups of four, either side of a divider.
  const badges = Array.from(root.querySelectorAll('.foot-btm .e-grid')).flatMap((g, gi) =>
    Array.from(g.querySelectorAll('a')).flatMap((a) => {
      const img = a.querySelector('img')
      const src = img?.getAttribute('data-lazy-src') || img?.getAttribute('src') || ''
      const label = clean(a.getAttribute('aria-label') || img?.getAttribute('alt') || '')
      return img && src && label ? [{ label, url: a.getAttribute('href') ?? '', src, side: gi === 0 ? 'left' : 'right' }] : []
    }),
  )

  const privacy = root.querySelector('.privacy-section')
  const copyright = clean(privacy?.querySelector('.elementor-widget-text-editor')?.textContent).replace(/\b20\d\d\b/, '{year}')
  const legal = Array.from(privacy?.querySelectorAll('.elementor-icon-list-item a') ?? []).map((a) => ({
    label: clean(a.textContent),
    url: rel(a.getAttribute('href')),
  }))

  return { about, newsletterHeading, social, columns, badges, copyright, legal }
}

/** Uploads an image used by the templates (once; re-runs reuse it). Returns the media id. */
async function uploadImage(payload: Payload, src: string, alt: string): Promise<number | null> {
  const url = abs(src)
  const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
  const existing = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
  if (existing.docs[0]) return existing.docs[0].id
  const res = await fetch(url, { headers: UA })
  if (!res.ok) {
    console.warn(`  image not downloaded (${res.status}): ${url}`)
    return null
  }
  const data = Buffer.from(await res.arrayBuffer())
  const mimetype = res.headers.get('content-type')?.split(';')[0] || (filename.endsWith('.svg') ? 'image/svg+xml' : 'image/png')
  const doc = await payload.create({
    collection: 'media',
    data: { alt, title: alt },
    file: { data, mimetype, name: filename, size: data.length },
    overrideAccess: true,
  })
  return doc.id
}

async function upsertTemplate(payload: Payload, title: string, data: Record<string, unknown>) {
  const { docs } = await payload.find({ collection: 'reuse-templates', where: { title: { equals: title } }, limit: 1, depth: 0, draft: true })
  const body = { title, ...data, isDefault: true, _status: 'published' as const }
  if (docs[0]) return payload.update({ collection: 'reuse-templates', id: docs[0].id, data: body as never, overrideAccess: true })
  return payload.create({ collection: 'reuse-templates', data: body as never, overrideAccess: true })
}

async function main() {
  console.log(`Reading ${SOURCE} (public page, read-only)…`)
  const html = await (await fetch(SOURCE, { headers: UA })).text()
  const doc = new JSDOM(html).window.document
  const headerEl = doc.querySelector('[data-elementor-type="header"]')
  const footerEl = doc.querySelector('[data-elementor-type="footer"]')
  if (!headerEl || !footerEl) throw new Error('Elementor header or footer not found on the homepage.')

  const headerId = headerEl.getAttribute('data-elementor-id')
  const cssUrl = `https://kanerika.com/wp-content/uploads/elementor/css/post-${headerId}.css`
  const css = await (await fetch(cssUrl, { headers: UA })).text()
  const icons = iconMap(css)

  const header = parseHeader(headerEl, icons)
  const footer = parseFooter(footerEl)
  const cards = header.menus.flatMap((m) => m.tabs.flatMap((t) => t.items))
  console.log(
    `Header: ${header.menus.length} menu items, ${header.menus.reduce((n, m) => n + m.tabs.length, 0)} tabs, ${cards.length} cards (${cards.filter((c) => c.iconSrc).length} with icons)`,
  )
  console.log(`Footer: ${footer.columns.length} columns, ${footer.social.length} social links, ${footer.badges.length} badges`)

  if (process.argv.includes('--dry')) {
    for (const m of header.menus) {
      console.log(`\n[${m.label}]${m.url ? ` -> ${m.url}` : ''}${m.promo ? `  event: "${m.promo.title}"` : ''}`)
      for (const t of m.tabs) {
        console.log(
          `  tab "${t.tabLabel ?? '-'}"${t.tabUrl ? ` -> ${t.tabUrl}` : ''}: ${t.heading ?? ''} / ${t.subheading ?? ''}  ${t.items.length} cards x${t.columns}${t.intro ? `  intro: ${t.intro.text} [${t.intro.buttonLabel}]` : ''}${t.links.length ? `  buttons: ${t.links.map((l) => l.label).join(', ')}` : ''}`,
        )
      }
    }
    console.log('\nCTA:', header.cta, '\nCall:', header.call, '\nSearch:', JSON.stringify(header.search), '\nMobile:', JSON.stringify(header.mobileButtons))
    for (const c of footer.columns) console.log(`  [${c.title}${c.inline ? ', row' : ''}] ${c.links.length} links`)
    console.log('Badges:', footer.badges.map((b) => `${b.label} (${b.side})`).join(' | '))
    console.log('Copyright:', footer.copyright, '| Legal:', footer.legal.map((l) => l.label).join(', '))
    return
  }

  const payload = await getPayload({ config })

  // Header: icons and the event image are uploaded once each.
  const menu = []
  for (const m of header.menus) {
    const groups = []
    for (const t of m.tabs) {
      const items = []
      for (const c of t.items) {
        const icon = c.iconSrc ? await uploadImage(payload, c.iconSrc, `${c.label} icon`) : null
        items.push({ label: c.label, url: c.url, description: c.description, icon })
      }
      const intro = t.intro
        ? {
            icon: t.intro.iconSrc ? await uploadImage(payload, t.intro.iconSrc, `${t.tabLabel ?? m.label} logo`) : null,
            text: t.intro.text,
            buttonLabel: t.intro.buttonLabel,
            buttonUrl: t.intro.buttonUrl,
          }
        : { icon: null, text: null, buttonLabel: null, buttonUrl: null }
      groups.push({ tabLabel: t.tabLabel, tabUrl: t.tabUrl, heading: t.heading, subheading: t.subheading, columns: t.columns, intro, items, links: t.links })
    }
    const promo = m.promo
      ? {
          title: m.promo.title,
          url: m.promo.url,
          buttonLabel: m.promo.buttonLabel,
          image: m.promo.imageSrc ? await uploadImage(payload, m.promo.imageSrc, m.promo.title) : null,
        }
      : { title: null, url: null, buttonLabel: null, image: null }
    menu.push({ label: m.label, url: m.url, groups, promo })
  }
  const h = await upsertTemplate(payload, 'Kanerika Header', {
    templateType: 'header',
    header: {
      menu,
      ...(header.cta ? { cta: header.cta } : {}),
      ...(header.call ? { call: header.call } : {}),
      search: header.search,
      mobileButtons: header.mobileButtons,
    },
  })
  console.log(`Saved "Kanerika Header" (#${h.id})`)

  const badges = []
  for (const b of footer.badges) {
    const image = await uploadImage(payload, b.src, b.label)
    if (image) badges.push({ label: b.label, url: b.url, side: b.side, image })
  }
  const f = await upsertTemplate(payload, 'Kanerika Footer', {
    templateType: 'footer',
    footer: {
      about: footer.about,
      // The live form posts to WordPress's newsletter plugin; left empty until a sign-up service is chosen.
      newsletter: { heading: footer.newsletterHeading, placeholder: 'Enter your email address', buttonLabel: 'Subscribe', formAction: '' },
      socialLinks: footer.social,
      columns: footer.columns,
      badges,
      copyright: footer.copyright,
      legalLinks: footer.legal,
    },
  })
  console.log(`Saved "Kanerika Footer" (#${f.id}) with ${badges.length} badges`)
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error('Seed stopped:', e instanceof Error ? e.stack : e)
    process.exit(1)
  },
)
