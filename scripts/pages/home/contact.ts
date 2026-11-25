import { media, text } from '../lib'

/** "Let's Transform Your Business" (Elementor template 662, via shortcode) → contactSection. */
export function extractContact(section: Element) {
  const consent = section.querySelector('.elementor-field-type-acceptance label, .elementor-field-option label')
  const submit = section.querySelector('button[type="submit"]')
  return {
    blockType: 'contactSection',
    heading: text(section.querySelector('.elementor-heading-title')),
    image: media(section.querySelector('.elementor-widget-image img')),
    consent: text(consent),
    buttonLabel: text(submit) || 'Submit',
    formName: 'Home page',
  }
}
