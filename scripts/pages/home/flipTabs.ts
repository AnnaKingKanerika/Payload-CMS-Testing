import { button, media, mediaUrl, text } from '../lib'

/** Text of an element without the parts matched by `skip` (e.g. the item description spans). */
const ownText = (el: Element | null | undefined, skip: string) => {
  if (!el) return ''
  const copy = el.cloneNode(true) as Element
  copy.querySelectorAll(skip).forEach((n) => n.remove())
  return text(copy)
}

/** Background image of an Elementor element, from the page / combined CSS. */
const backgroundOf = (html: string, id: string) =>
  html.match(new RegExp(`elementor-element-${id}[^{}]*\\{[^}]*background-image:\\s*url\\(["']?([^"')]+)`))?.[1] ?? ''

/**
 * "FLIP: AI-Powered Workflow Automation Platform" (Elementor container ba7e6a9, nested tabs 8ae884b)
 * → flipTabs section. Tabs hold either nested tabs (title + text per item, one picture each) or
 * icon boxes (list_box items) next to one picture box (FLIP logo + animated SVG).
 */
export function extractFlipTabs(section: Element, html: string) {
  const id = section.getAttribute('data-id') ?? ''
  const head = section.querySelector('.e-con')
  const headings = [...(head?.querySelectorAll(':scope > .elementor-widget-heading .elementor-heading-title') ?? [])]
  const top = section.querySelector('.elementor-widget-n-tabs')
  const titles = [...(top?.querySelectorAll(':scope > .e-n-tabs > .e-n-tabs-heading > .e-n-tab-title') ?? [])]
  const panels = [...(top?.querySelectorAll(':scope > .e-n-tabs > .e-n-tabs-content > .e-con') ?? [])]
  const bg = backgroundOf(html, id)

  const tabs = titles.map((t, i) => {
    const panel = panels[i]
    const nested = panel?.querySelector('.elementor-widget-n-tabs')
    const inNested = (el: Element) => Boolean(nested && nested.contains(el))
    const inItems = (el: Element) => Boolean(el.closest('.list_box'))
    const introHeading = [...(panel?.querySelectorAll('.elementor-widget-heading .elementor-heading-title') ?? [])].find((h) => !inNested(h))
    const introText = [...(panel?.querySelectorAll('.elementor-widget-text-editor') ?? [])].find((p) => !inNested(p))
    const buttons = [...(panel?.querySelectorAll('.elementor-widget-button a.elementor-button') ?? [])].filter((a) => !inNested(a))

    let items: { title: string; text: string; mobileText: string; image: ReturnType<typeof media> }[] = []
    let logo: ReturnType<typeof media> = null
    let visualHtml = ''
    if (nested) {
      const itemTitles = [...nested.querySelectorAll(':scope > .e-n-tabs > .e-n-tabs-heading > .e-n-tab-title')]
      const itemPanels = [...nested.querySelectorAll(':scope > .e-n-tabs > .e-n-tabs-content > .e-con')]
      items = itemTitles.map((b, j) => ({
        title: ownText(b.querySelector('.e-n-tab-title-text') ?? b, '.tab_para'),
        text: text(b.querySelector('.tab_para.m-hide')),
        mobileText: text(b.querySelector('.tab_para.d-hide')),
        image: media(itemPanels[j]?.querySelector('img')),
      }))
    } else {
      items = [...(panel?.querySelectorAll('.list_box') ?? [])].map((box) => ({
        title: text(box.querySelector('.elementor-icon-box-title')),
        text: text(box.querySelector('.elementor-icon-box-description .m-hide')) || text(box.querySelector('.elementor-icon-box-description')),
        mobileText: text(box.querySelector('.elementor-icon-box-description .d-hide')),
        image: null,
      }))
      logo = media([...(panel?.querySelectorAll('.elementor-widget-image img') ?? [])].find((img) => !inItems(img)))
      const graphic = [...(panel?.querySelectorAll('.elementor-widget-html') ?? [])].find((w) => w.querySelector('svg'))
      visualHtml = graphic?.querySelector('.elementor-widget-container')?.innerHTML.trim() ?? graphic?.innerHTML.trim() ?? ''
    }
    return {
      label: text(t),
      mobileLabel: ownText(t, '.m-hide'),
      introHeading: text(introHeading),
      introText: text(introText),
      items,
      logo,
      image: null,
      visualHtml,
      button: button(buttons.at(-1), 'blue'),
    }
  })

  return {
    blockType: 'flipTabs',
    heading: text(headings[0]),
    headingHighlight: '',
    subheading: text(headings[1]),
    background: mediaUrl(bg, 'FLIP section background'),
    tabs,
  }
}
