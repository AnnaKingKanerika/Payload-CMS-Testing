import { button, media, mediaUrl, text } from '../lib'

/**
 * Microsoft funding banner (Elementor container 5e45a7f) → ctaBanner section.
 * Heading and text each hold a desktop (.m-hide) and a mobile (.d-hide) version; the section
 * background image is in the page CSS.
 */
export function extractCtaBanner(section: Element, html: string) {
  const id = section.getAttribute('data-id') ?? ''
  const h = section.querySelector('.elementor-widget-heading .elementor-heading-title')
  const t = section.querySelector('.elementor-widget-text-editor')
  const pick = (el: Element | null, cls: string) => (el?.querySelector(`.${cls}`) ? text(el.querySelector(`.${cls}`)) : '')
  // The source has a line break after "Your" that kanerika.com does not show (normal white space): dropped.
  const deskHeading = text(h?.querySelector('.m-hide') ?? h)
  const bg = html.match(new RegExp(`elementor-element-${id}[^{]*\\{[^}]*background-image:\\s*url\\(["']?([^"')]+)`))?.[1]
  return {
    blockType: 'ctaBanner',
    heading: deskHeading,
    mobileHeading: pick(h, 'd-hide'),
    text: pick(t, 'm-hide') || text(t),
    mobileText: pick(t, 'd-hide'),
    button: button(section.querySelector('a.elementor-button'), 'blue'),
    image: media(section.querySelector('.elementor-widget-image img')),
    background: mediaUrl(bg ?? null),
  }
}
