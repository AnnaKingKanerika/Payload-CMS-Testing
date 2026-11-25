import fs from 'node:fs'
import path from 'node:path'

import { button, headingWithHighlight, media, mediaUrl, text } from '../lib'

/**
 * Icon-box icons are uploaded SVGs that Elementor prints inline, without their file address.
 * The address is in the page's Elementor data in the WordPress snapshot (wp-exports/cache,
 * written by the dry run): looked up there by the widget's data-id. Read once, as plain text.
 */
let snapshot: string | null | undefined
function iconUrl(widgetId: string): string | null {
  if (snapshot === undefined) {
    const file = path.resolve('wp-exports/cache/content-pages.json')
    snapshot = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null
  }
  if (!snapshot || !widgetId) return null
  // Elementor data is a JSON string inside the snapshot, so quotes and slashes are escaped.
  const at = snapshot.indexOf(`\\"id\\":\\"${widgetId}\\"`)
  if (at < 0) return null
  // e.g. selected_icon\":{\"value\":{\"id\":130714,\"url\":\"https:\/\/kanerika.com\/…svg\"
  const m = snapshot.slice(at, at + 1500).match(/selected_icon.*?url\\":\\"(.*?)\\"/)
  return m ? m[1].replace(/\\/g, '') : null
}

/** "Production-Ready AI Agents" (Elementor container 00c2eb0) → stackedCards section. */
export function extractStackedCards(section: Element) {
  const headings = [...section.querySelectorAll('.elementor-widget-heading')].filter((w) => w.querySelector('h2'))
  const desk = headings.find((w) => w.classList.contains('m-hide')) ?? headings[0]
  const mob = headings.find((w) => w.classList.contains('d-hide'))
  const d = headingWithHighlight(desk?.querySelector('h2'))
  const m = headingWithHighlight(mob?.querySelector('h2'))
  const sub = section.querySelector('.elementor-widget-text-editor')

  const cards = [...section.querySelectorAll('.elementor-widget-icon-box')].map((box) => {
    // The card is the container holding both the icon box and the image.
    let card: Element | null = box.parentElement
    while (card && card !== section && !card.querySelector('.elementor-widget-image')) card = card.parentElement
    const para = card?.querySelector('.elementor-widget-heading p')
    const long = para?.querySelector('.m-hide')
    const short = para?.querySelector('.d-hide')
    return {
      icon: mediaUrl(iconUrl(box.getAttribute('data-id') ?? '')),
      title: text(box.querySelector('.elementor-icon-box-title')),
      text: text(long ?? para),
      shortText: short ? text(short) : '',
      image: media(card?.querySelector('.elementor-widget-image img')),
    }
  })

  return {
    blockType: 'stackedCards',
    heading: d.text,
    headingHighlight: d.highlight,
    mobileHeading: m.text,
    mobileHeadingHighlight: m.highlight,
    subheading: text(sub),
    cards,
    button: button(section.querySelector(':scope > .e-con-inner > .elementor-widget-button a.elementor-button, a.elementor-button'), 'blue'),
  }
}
