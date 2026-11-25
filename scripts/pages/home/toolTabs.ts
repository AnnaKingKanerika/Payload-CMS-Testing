import { button, media, text } from '../lib'

/**
 * "Assessment / ROI Calculator" (Elementor container 29c64c0, nested tabs 5085ed5) → toolTabs.
 * Live repeats each button for mobile (m-hide / d-hide); the first one is kept.
 */
export function extractToolTabs(section: Element, _html: string) {
  void _html
  const top = section.querySelector('.elementor-widget-n-tabs')
  const titles = [...(top?.querySelectorAll(':scope > .e-n-tabs > .e-n-tabs-heading > .e-n-tab-title') ?? [])]
  const panels = [...(top?.querySelectorAll(':scope > .e-n-tabs > .e-n-tabs-content > .e-con') ?? [])]
  return {
    blockType: 'toolTabs',
    tabs: titles.map((t, i) => {
      const panel = panels[i]
      const copy = panel?.querySelector('.elementor-widget-text-editor')
      const desk = copy?.querySelector('.m-hide')
      const mob = copy?.querySelector('.d-hide')
      return {
        label: text(t),
        heading: text(panel?.querySelector('.elementor-widget-heading .elementor-heading-title')),
        text: desk ? text(desk) : text(copy),
        mobileText: mob ? text(mob) : '',
        button: button(panel?.querySelector('a.elementor-button'), 'gradient'),
        image: media(panel?.querySelector('.elementor-widget-image img')),
      }
    }),
  }
}
