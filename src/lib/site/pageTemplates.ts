/**
 * Page templates (WordPress Page Attributes → Template), with Elementor's template keys.
 * No Payload runtime imports: used by the Pages collection, the list's Bulk Edit and the site.
 *   default                  the theme's page: header, page title and content, footer
 *   elementor_header_footer  "Elementor Full Width": header and footer, no page title, full-width content
 *   elementor_canvas         "Elementor Canvas": the content only, no site header or footer
 */
export type PageTemplateKey = 'default' | 'elementor_header_footer' | 'elementor_canvas'

export const PAGE_TEMPLATES: { label: string; value: PageTemplateKey }[] = [
  { label: 'Default template', value: 'default' },
  { label: 'Full width', value: 'elementor_header_footer' },
  { label: 'Canvas (no header or footer)', value: 'elementor_canvas' },
]

export const isPageTemplate = (v: unknown): v is PageTemplateKey => PAGE_TEMPLATES.some((t) => t.value === v)
