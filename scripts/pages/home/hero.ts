import { button, cssVar, imgSrc, media, mediaUrl, settings, text } from '../lib'

/** Home hero (Elementor nested carousel 44f0213 + stat grid e396475) → heroSlider section. */
export function extractHero(section: Element, html: string) {
  const carousel = section.querySelector('[data-id="44f0213"]')
  const slides = [...(carousel?.querySelectorAll('.swiper-slide > .e-con') ?? [])].map((slide) => {
    const content = slide.querySelector(':scope > .e-con-inner > .e-con, :scope > .e-con')
    const headings = [...(content?.querySelectorAll('.elementor-widget-heading') ?? [])]
    const logo = content?.querySelector('.elementor-widget-image img')
    const video = slide.querySelector('.elementor-widget-video video')
    const poster = [...slide.querySelectorAll(':scope > .e-con-inner > .elementor-widget-image img, :scope > .elementor-widget-image img')].at(-1)
    const width = content ? cssVar(html, content.getAttribute('data-id') ?? '', '--width') : ''
    return {
      logo: logo ? media(logo) : null,
      title: text(headings[0]),
      text: headings[1] ? text(headings[1]) : '',
      narrow: width === '50%',
      button: button(content?.querySelector('a.elementor-button'), 'gradient'),
      video: mediaUrl(video?.getAttribute('src') || (settings(slide.querySelector('.elementor-widget-video')).hosted_url as { url?: string })?.url),
      poster: poster && imgSrc(poster) ? media(poster) : null,
    }
  })
  const stats = [...section.querySelectorAll('[data-id="e396475"] .header_grad_cards')].map((card) => {
    const h = card.querySelectorAll('.elementor-heading-title')
    return { value: text(h[0]), label: text(h[1]) }
  })
  const s = settings(carousel)
  return {
    blockType: 'heroSlider',
    slides,
    stats,
    autoplay: s.autoplay === 'yes' ? Math.round(Number(s.autoplay_speed ?? 5000) / 1000) : 0,
  }
}
