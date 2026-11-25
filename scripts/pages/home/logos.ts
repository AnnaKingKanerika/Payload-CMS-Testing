import { media, settings } from '../lib'

/** Client logo carousel (Elementor template 1367, carousel 8808042) → logoStrip section. */
export function extractLogos(section: Element, html: string) {
  const carousel = section.querySelector('.elementor-widget-n-carousel')
  const s = settings(carousel)
  const logos = [...(carousel?.querySelectorAll('.elementor-widget-image') ?? [])].map((w) => {
    const img = w.querySelector('img')
    const height = parseInt(html.match(new RegExp(`elementor-element-${w.getAttribute('data-id')}\\s+img\\s*\\{[^}]*height:\\s*(\\d+)px`))?.[1] ?? '67', 10)
    const a = w.querySelector('a')
    return { image: media(img), height, url: a?.getAttribute('href') ?? '' }
  })
  return {
    blockType: 'logoStrip',
    logos: logos.filter((l) => l.image),
    perView: {
      desktop: Number(s.slides_to_show ?? 8),
      tablet: Number(s.slides_to_show_tablet ?? 2),
      mobile: Number(s.slides_to_show_mobile ?? 3),
    },
    speed: Math.max(0.5, Number(s.speed ?? 2000) / 1000),
  }
}
