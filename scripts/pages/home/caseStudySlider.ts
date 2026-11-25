import { button, headingWithHighlight, media, mediaUrl, settings, text } from '../lib'

/**
 * "Customer Success Stories Across Industries" (container 0cc54af: heading 08dec5d, template 130769
 * with carousel 5df408c) → caseStudySlider section. The band's background image comes from the
 * page CSS (Elementor background of 0cc54af), so `html` must include the stylesheet.
 */
export function extractCaseStudySlider(section: Element, html: string) {
  const id = section.getAttribute('data-id') ?? '0cc54af'
  const bg = html.match(new RegExp(`elementor-element-${id}[^{]*\\{[^}]*background-image:\\s*url\\(["']?([^"')]+)`))?.[1]
  const carousel = section.querySelector('.elementor-widget-n-carousel')
  const s = settings(carousel)
  const slides = [...(carousel?.querySelectorAll('.swiper-slide') ?? [])].map((slide) => {
    const h = headingWithHighlight(slide.querySelector('.elementor-widget-heading .elementor-heading-title'))
    const links = [...slide.querySelectorAll('a.elementor-button')]
    return {
      title: h.text,
      titleHighlight: h.highlight,
      text: text(slide.querySelector('.elementor-widget-text-editor')),
      primaryButton: button(links[0], 'orange'),
      secondaryButton: button(links[1], 'outline'),
      image: media(slide.querySelector('.case_studies_img img, .elementor-widget-image img')),
      stats: [...slide.querySelectorAll('.elementor-widget-counter')].map((c) => {
        const num = c.querySelector('.elementor-counter-number')
        return {
          value: num?.getAttribute('data-to-value') || text(num),
          suffix: text(c.querySelector('.elementor-counter-number-suffix')),
          label: text(c.querySelector('.elementor-counter-title')),
        }
      }),
    }
  })
  return {
    blockType: 'caseStudySlider',
    heading: text(section.querySelector(':scope > .e-con-inner > .elementor-widget-heading, :scope > .elementor-widget-heading')),
    background: mediaUrl(bg, 'Customer success stories background'),
    slides,
    autoplay: s.autoplay === 'yes' ? Math.round(Number(s.autoplay_speed ?? 5000) / 1000) : 0,
  }
}
