import { button, imgSrc, mediaUrl, settings, text } from '../lib'

/**
 * "Watch What We've Built" (Elementor container 9cf062d, carousel 1aed61d) → videoCarousel section.
 * Each video widget keeps its YouTube URL and poster ("image overlay") in the cookie plugin's
 * data-cmplz-elementor-settings (or Elementor's data-settings).
 */
export function extractVideoCarousel(section: Element) {
  const carousel = section.querySelector('.elementor-widget-n-carousel')
  const videos = [...section.querySelectorAll('.elementor-widget-video')].map((w) => {
    let s: Record<string, unknown> = {}
    try {
      s = JSON.parse(w.getAttribute('data-cmplz-elementor-settings') || w.getAttribute('data-settings') || '{}')
    } catch {
      s = {}
    }
    const overlay = (s.image_overlay as { url?: string } | undefined)?.url
    const img = w.querySelector('img')
    const title = (img?.getAttribute('alt') ?? '').replace(/^video thumbnail:\s*/i, '')
    // YouTube's own thumbnails (i.ytimg.com/…/maxresdefault.jpg) all share one file name, so they
    // are not copied: the section falls back to YouTube's thumbnail when there is no poster.
    const poster = overlay || imgSrc(img)
    return {
      url: String(s.youtube_url ?? ''),
      title,
      poster: poster && !/ytimg\.com/.test(poster) ? mediaUrl(poster, title) : null,
    }
  })
  const cs = settings(carousel)
  return {
    blockType: 'videoCarousel',
    heading: text(section.querySelector('.elementor-widget-heading .elementor-heading-title')),
    text: text(section.querySelector('.elementor-widget-text-editor')),
    button: button(section.querySelector('a.elementor-button'), 'blue'),
    videos: videos.filter((v) => v.url),
    autoplay: cs.autoplay === 'yes' ? Math.max(1, Math.round(Number(cs.autoplay_speed ?? 5000) / 1000)) : 0,
  }
}
