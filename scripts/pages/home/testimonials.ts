import { button, headingWithHighlight, imgSrc, media, mediaUrl, settings, text } from '../lib'

/** Pixel value of `img { height }` set for an Elementor image widget in the page CSS. */
const imgHeight = (html: string, id: string | null) =>
  id ? Number(html.match(new RegExp(`elementor-element-${id}\\s+img\\s*\\{[^}]*height:\\s*(\\d+)px`))?.[1] ?? 0) : 0

/** True when the page CSS crops the image widget to a 140 × 140 square. */
const isSquare = (html: string, id: string | null) =>
  Boolean(id && new RegExp(`elementor-element-${id}\\s+img\\s*\\{[^}]*width:\\s*140px;\\s*height:\\s*140px`).test(html))

/**
 * "Hear from Our Elite Clients" (container e929150; templates 130776 = testimonials,
 * 170191 = reviews) → testimonials section.
 */
export function extractTestimonials(section: Element, html: string) {
  const heading = headingWithHighlight(section.querySelector('[data-id="1fb1253"] .elementor-heading-title'))

  // Photo collage (14a4f1c): one column per child container.
  const collage = section.querySelector('[data-id="14a4f1c"]')
  const photoColumns = [...(collage?.querySelectorAll(':scope > .e-con, :scope > .e-con-inner > .e-con') ?? [])]
    .map((col) => {
      const widgets = [...col.querySelectorAll('.elementor-widget-image')]
      return {
        photos: widgets.map((w) => media(w.querySelector('img'))).filter(Boolean),
        square: widgets.length > 0 && widgets.every((w) => isSquare(html, w.getAttribute('data-id'))),
      }
    })
    .filter((c) => c.photos.length)

  // Testimonial carousel (d22d26b): quotes or YouTube videos, with name / role footer.
  const tCar = section.querySelector('[data-id="d22d26b"]')
  const testimonials = [...(tCar?.querySelectorAll('.swiper-slide') ?? [])].map((slide) => {
    const card = slide.querySelector('.h-fit') ?? slide
    const groups = [...card.querySelectorAll(':scope > .e-con, :scope > .e-con-inner > .e-con')]
    const top = groups[0] ?? card
    const footer = groups.at(-1) ?? card
    const video = top.querySelector('.elementor-widget-video')
    const vs = (() => {
      try {
        return JSON.parse(video?.getAttribute('data-cmplz-elementor-settings') ?? '') as Record<string, unknown>
      } catch {
        return settings(video)
      }
    })()
    const names = [...footer.querySelectorAll('.elementor-heading-title')]
    const overlay = (vs.image_overlay as { url?: string } | undefined)?.url
    const posterImg = video?.querySelector('img')
    return {
      name: text(names[0]),
      role: text(names[1]),
      photo: media(footer.querySelector('.elementor-widget-image img'), text(names[0])),
      quote: video ? '' : text(top.querySelector('.elementor-widget-heading .elementor-heading-title')),
      rating: top.querySelectorAll('.elementor-icon-list-item').length || 5,
      videoUrl: video ? String(vs.youtube_url ?? '').replace(/\\\//g, '/') : '',
      videoPoster: video
        ? mediaUrl(overlay || imgSrc(posterImg) || video.getAttribute('data-placeholder-image'), `${text(names[0])} video`)
        : null,
    }
  })
  const ts = settings(tCar)

  // Review-platform carousel (template 170191, carousel 51a3db3).
  const rCar = section.querySelector('[data-id="51a3db3"]')
  const reviews = [...(rCar?.querySelectorAll('.swiper-slide') ?? [])].map((slide) => {
    const logoWidget = slide.querySelector('.elementor-widget-image')
    const logo = logoWidget?.querySelector('img')
    const headings = [...slide.querySelectorAll('.elementor-widget-heading .elementor-heading-title')].map((h) => text(h))
    const score = headings.find((h) => /^\d(\.\d)?\s*\/\s*5$/.test(h))
    const count = headings.find((h) => /reviews?$/i.test(h)) ?? ''
    const quote = headings.find((h) => h !== score && h !== count) ?? ''
    const items = [...slide.querySelectorAll('.elementor-icon-list-text')]
    const bold = items.find((i) => i.querySelector('b'))
    const role = items.find((i) => i !== bold)
    const platform = (logo?.getAttribute('alt') || imgSrc(logo).split('/').pop() || '')
      .replace(/\.[a-z]+$/i, '')
      .replace(/[_-].*$/, '')
      .replace(/\s*logo$/i, '')
    return {
      platform,
      logo: media(logo, platform),
      logoHeight: imgHeight(html, logoWidget?.getAttribute('data-id') ?? null) || 28,
      rating: score ? Number(score.split('/')[0]) : 5,
      count,
      url: slide.querySelector('a.elementor-button')?.getAttribute('href') ?? '',
      quote,
      author: text(bold),
      role: text(role),
    }
  })
  const rs = settings(rCar)

  // The section's own button (after both carousels).
  const buttons = [...section.querySelectorAll(':scope > .e-con-inner > .elementor-widget-button a.elementor-button, :scope > .elementor-widget-button a.elementor-button')]

  const seconds = (s: Record<string, unknown>, fallback: number) => (s.autoplay === 'yes' ? Math.max(1, Math.round(Number(s.autoplay_speed ?? fallback * 1000) / 1000)) : 0)
  return {
    blockType: 'testimonials',
    heading: heading.text,
    headingHighlight: heading.highlight,
    photoColumns,
    testimonials,
    perView: {
      desktop: Number(ts.slides_to_show ?? 3),
      tablet: Number(ts.slides_to_show_tablet ?? 2),
      mobile: Number(ts.slides_to_show_mobile ?? 1),
    },
    autoplay: seconds(ts, 2),
    reviewsHeading: text(section.querySelector('[data-id="f29b000"] .elementor-heading-title')),
    reviews,
    reviewsAutoplay: seconds(rs, 3),
    button: button(buttons.at(-1), 'blue'),
  }
}
