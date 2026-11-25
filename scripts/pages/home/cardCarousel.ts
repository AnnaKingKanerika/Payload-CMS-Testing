import { button, media, relUrl, settings, text } from '../lib'

export type CardVariant = 'industry' | 'partner' | 'recognition'

/**
 * A heading + card carousel + button section → cardCarousel section. Used for the home page's
 * Industries (3ddccd5, carousel 3ce6dd3), Strategic Partnerships (a5388c5, c09cf27) and
 * Recognitions & Achievements (2e59436, 10a7bc8). Cards per view and autoplay come from the
 * carousel's Elementor settings.
 */
export function extractCardCarousel(section: Element, _html: string, variant: CardVariant) {
  const carousel = section.querySelector('.elementor-widget-n-carousel')
  const s = settings(carousel)
  const cards = [...(carousel?.querySelectorAll('.swiper-slide') ?? [])].map((slide) => {
    const link = slide.querySelector('a[href]')
    return {
      image: media(slide.querySelector('img')),
      title: variant === 'industry' ? text(slide.querySelector('.elementor-widget-heading .elementor-heading-title')) : '',
      text: text(slide.querySelector('.elementor-widget-text-editor')),
      url: variant === 'recognition' ? '' : relUrl(link?.getAttribute('href')),
    }
  })
  // The section's own button (below the carousel), not the card arrows.
  const buttons = [...section.querySelectorAll('a.elementor-button')].filter((a) => !a.closest('.elementor-widget-n-carousel'))
  const num = (v: unknown, d: number) => Number(v) || d
  return {
    blockType: 'cardCarousel',
    variant,
    heading: text(section.querySelector(':scope > .e-con-inner > .elementor-widget-heading, :scope > .elementor-widget-heading')),
    cards: cards.filter((c) => c.image),
    button: button(buttons.at(-1), 'blue'),
    perView: {
      desktop: num(s.slides_to_show, 3),
      tablet: num(s.slides_to_show_tablet, 2),
      mobile: num(s.slides_to_show_mobile, 1),
    },
    autoplay: s.autoplay === 'yes' ? Math.round(num(s.autoplay_speed, 5000) / 1000) : 0,
  }
}
