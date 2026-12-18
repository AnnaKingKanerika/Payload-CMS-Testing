import { convertLexicalToHTML, defaultHTMLConverters, type HTMLConverters } from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { linkRel } from '../lexical/linkRel'
import { PHONE_PATTERN } from '../lib/forms/businessEmail'
import { CONSENT_FIELD, CONSENT_TEXT } from '../lib/forms/consent'

/**
 * Draws the Elementor layout blocks (src/elementor/blocks.ts) as the same HTML Elementor writes on
 * kanerika.com: element ids, classes, widget markup. The page's stored Elementor CSS then styles it
 * exactly as on WordPress. Strings, not React: some widgets are an HTML "shell" copied from
 * kanerika.com with placeholders for their editable titles and panels (tabs, accordion, carousel).
 */

export type MediaInfo = { url: string; alt?: string | null; width?: number | null; height?: number | null }
export type MediaLookup = (value: unknown) => MediaInfo | null
/** A Reuse Template used by a "Template" widget: its layout content and Elementor id. */
export type TemplateInfo = { content: Content; wpId?: number | null }
export type Lookups = {
  media: MediaLookup
  template: (value: unknown) => TemplateInfo | null
  /** The page's title, for templates that show it (Elementor's "Page Title" dynamic tag). */
  pageTitle?: string | null
}

const escHtml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Elementor's "Page Title" dynamic tag in shared templates: the service-page form says "Get Started
 * with {title} Solutions", pre-fills "I need help with {title} solutions." and sends the title in a
 * hidden field. The template was imported with the first page's title in those places; each page
 * shows its own.
 */
function withPageTitle(html: string, title: string) {
  const t = escHtml(title)
  return html
    .replace(/(Get Started with )([^<]{1,120}?)( Solutions)(?=<|$)/g, `$1${t}$3`)
    // Migration pages share one form template titled "Get Started with Alteryx to Databricks
    // Migration"; kanerika.com shows each page's own title there.
    .replace(/(Get Started with )([^<]{1,120}?)( Migration)(?=<|$)/g, `$1${t}$3`)
    .replace(/(I need help with )([^<]{1,120}?)( solutions\.)/g, `$1${t}$3`)
    .replace(/(<input[^>]*name="form_fields\[page_url\]"[^>]*value=")[^"]*(")/g, `$1${t}$2`)
    // The hidden page_title field too (saved with each entry and named in the emails): migration
    // pages sent "Alteryx to Databricks" from every page.
    .replace(/<input\b[^>]*name="form_fields\[page_title\]"[^>]*>/g, (tag) => tag.replace(/\s+value="[^"]*"/, '').replace(/\s*\/?>$/, ` value="${t}">`))
}

type Content = SerializedEditorState | null | undefined
type Markup = Record<string, unknown> & {
  /** Inner HTML copied from kanerika.com with <!--kc:…--> placeholders (shell widgets). */
  shell?: string
  /** Heading / title element class. */
  titleClass?: string
  /** Button <a> class. */
  aClass?: string
  /** Image <img> class (e.g. "attachment-large size-large wp-image-123"). */
  imgClass?: string
  /** Icon after the text (buttons). */
  iconAfter?: boolean
  /** Button with an empty icon span (the page's CSS draws its arrow): the span is written. */
  emptyIcon?: boolean
  /** Icon box / image box: the icon or image is a link too. */
  iconLinked?: boolean
  /** Icon box: the icon's class on kanerika.com, with its hover animation (e.g. "elementor-icon elementor-animation-grow"). */
  iconClass?: string
  /** Icon list laid out inline. */
  inline?: boolean
}
type Item = {
  label?: string | null
  url?: string | null
  icon?: string | null
  image?: unknown
  elementId?: string | null
  classes?: string | null
  content?: Content
}
type Widget = {
  widgetType: string
  elementId?: string | null
  htmlId?: string | null
  classes?: string | null
  title?: string | null
  titleTag?: string | null
  body?: Content
  description?: string | null
  prefix?: string | null
  number?: string | null
  suffix?: string | null
  image?: unknown
  url?: string | null
  newTab?: boolean | null
  icon?: string | null
  template?: unknown
  items?: Item[] | null
  html?: string | null
  markup?: Markup | null
  dataSettings?: string | null
  /** Appearance → Styles: the button / heading style chosen for this widget (a class name). */
  buttonStyle?: string | null
  headingStyle?: string | null
}
type Container = {
  elementId?: string | null
  htmlId?: string | null
  classes?: string | null
  tag?: string | null
  boxed?: boolean | null
  link?: string | null
  dataSettings?: string | null
  content?: Content
}

/** Appearance → Styles: the class of the style chosen on a button or heading widget (src/lib/appearance/css.ts). */
function styleClass(w: Widget): string {
  const slug = (v?: string | null) => (v ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '')
  if (w.widgetType === 'button' && slug(w.buttonStyle)) return `kc-bv-${slug(w.buttonStyle)}`
  if (w.widgetType === 'heading' && slug(w.headingStyle)) return `kc-hv-${slug(w.headingStyle)}`
  return ''
}

/** Elementor's "CSS ID" (blocks.ts htmlId): the target of #links and of the page's scripts. */
function htmlIdAttr(v?: string | null) {
  return v?.trim() ? ` id="${esc(v.trim())}"` : ''
}

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
/**
 * Titles, descriptions, list items: Elementor allows inline HTML in them (a coloured <span>, <br>,
 * <strong>), so they are written as entered, like Elementor does; line breaks typed in the
 * textarea become <br>.
 */
const textHtml = (s: unknown) => String(s ?? '').replace(/\r?\n/g, '<br>')
/** A title's plain text (its inline HTML dropped), for an aria-label. */
const plain = (s: unknown) =>
  String(s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
const cls = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
const target = (newTab?: boolean | null) => (newTab ? ' target="_blank" rel="noopener"' : '')
const SAFE_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'div', 'span'])
const tagOf = (t: string | null | undefined, fallback: string) => (t && SAFE_TAGS.has(t) ? t : fallback)

/**
 * Scripts in the content (HTML widgets: the Zoho jobs list, the site's own small scripts) are made
 * inert here and run once, in order, by ElementorInteractions after the page is shown — like
 * WordPress's Cloudflare Rocket Loader did (its "<hex>-text/javascript" type stopped them running as
 * they were), and also when the page is opened by a link without a full reload. Data scripts
 * (JSON-LD…) are left alone.
 */
export function inertScripts(html: string): string {
  return html.replace(/<script\b([^>]*)>/gi, (tag, attrs: string) => {
    const type = attrs.match(/\stype=["']([^"']*)["']/i)?.[1]?.toLowerCase()
    const runnable = !type || /(^|-)(text|application)\/(java|ecma)script$/.test(type) || type === 'module'
    if (!runnable) return tag
    const rest = attrs.replace(/\s(type|data-cfasync)=["'][^"']*["']/gi, '')
    return `<script type="text/kc-script"${type === 'module' ? ' data-kc-module="1"' : ''}${rest}>`
  })
}

/**
 * WordPress's booking calendar shortcode ([dynamic_calendly_widget]: a skeleton "bookings-container"
 * plus a script asking kanerika.com which calendar to show) wherever it sits — in a tab, a column…:
 * replaced by a mount point for the site's own BookingCalendar (mounted by ElementorInteractions).
 */
export function bookingMounts(html: string): string {
  let out = ''
  let from = 0
  for (;;) {
    const start = html.indexOf('<div id="bookings-container-', from)
    if (start < 0) break
    const mark = html.indexOf('dk_ip_fallback_location', start)
    const end = mark < 0 ? -1 : html.indexOf('</script>', mark)
    if (end < 0) break
    const height = Number(html.slice(start, start + 200).match(/data-height="(\d+)"/)?.[1]) || 700
    out += html.slice(from, start) + `<div class="kb-booking-mount" data-height="${height}"></div>`
    from = end + '</script>'.length
  }
  return out + html.slice(from)
}

/**
 * Elementor's Image Carousel with "lazy load" on: each slide's <img> carries its file in data-src (no
 * src) next to a spinner, and WordPress's Swiper script swapped it in. The site has no such script, so
 * the file goes straight into src (with the browser's own lazy loading) and the spinner is dropped.
 */
export function lazySwiperImages(html: string): string {
  if (!html.includes('swiper-lazy')) return html
  return html
    .replace(/<img\b([^>]*\bclass="[^"]*\bswiper-lazy\b[^"]*"[^>]*)>/gi, (tag, attrs: string) => {
      if (/\ssrc=/i.test(attrs)) return tag
      const out = attrs
        .replace(/\sdata-src=/i, ' src=')
        .replace(/\sdata-srcset=/i, ' srcset=')
        .replace(/\sdata-sizes=/i, ' sizes=')
        .replace(/\bswiper-lazy\b/, '')
      return `<img${out}${/\sloading=/i.test(out) ? '' : ' loading="lazy"'} decoding="async">`
    })
    .replace(/<div class="swiper-lazy-preloader[^"]*"><\/div>/gi, '')
}

/**
 * Content copied from kanerika.com while Cloudflare Rocket Loader was on: it prefixed every inline
 * handler (onclick="…") with "if (!window.__cfRLUnblockHandlers) return false;" and marked the element
 * data-cf-modified-…, and only set that flag after its own script loaded. The site has no Rocket
 * Loader, so the guard is removed and the handlers run as written (the ROI calculators' tabs and buttons).
 */
export function rocketLoaderHandlers(html: string): string {
  if (!html.includes('__cfRLUnblockHandlers')) return html
  return html
    .replace(/if\s*\(\s*!window\.__cfRLUnblockHandlers\s*\)\s*return false;\s*/g, '')
    .replace(/\sdata-cf-modified-[\w-]*=""/g, '')
}

/**
 * kanerika.com's Cloudflare hid e-mail addresses (data-cfemail, /cdn-cgi/l/email-protection) and
 * decoded them in the browser with its own script; the site has neither, so they are decoded here:
 * a mailto: link, with the address as its text.
 */
export function cloudflareEmails(html: string): string {
  if (!/data-cfemail|email-protection/.test(html)) return html
  const decode = (hex: string) => {
    const key = parseInt(hex.slice(0, 2), 16)
    let out = ''
    for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key)
    return escHtml(out)
  }
  const attrs = (s: string) => s.replace(/\sclass="__cf_email__"/, '').replace(/\sdata-cfemail="[0-9a-fA-F]+"/, '')
  return html
    .replace(/<a([^>]*?)\shref="\/cdn-cgi\/l\/email-protection(?:#([0-9a-fA-F]+))?"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre: string, hash: string | undefined, post: string, inner: string) => {
      const onLink = (pre + post).match(/data-cfemail="([0-9a-fA-F]+)"/)?.[1]
      const hex = hash || onLink || inner.match(/data-cfemail="([0-9a-fA-F]+)"/)?.[1]
      if (!hex) return m
      const email = decode(hex)
      const text = onLink ? inner.replace(/\[email(?:&nbsp;|\s|\u00a0)protected\]/, email) : inner
      return `<a${attrs(pre)} href="mailto:${email}"${attrs(post)}>${text}</a>`
    })
    .replace(/<span class="__cf_email__" data-cfemail="([0-9a-fA-F]+)">[^<]*<\/span>/g, (_m, hex: string) => decode(hex))
}

/**
 * ROI calculators: after Calculate (and Edit inputs) the visitor is brought to the top of the
 * calculator, so the results are in view.
 * - AI Strategy / AP Automation scroll to `$("kroi").offsetTop`: that is measured from the nearest
 *   positioned section, not the page, so the page jumped to the hero. They scroll the element into view.
 * - Data Analytics swaps the form for the results without scrolling: the results come into view.
 * The header offset comes from the [id] scroll-margin-top rule of the shared CSS.
 */
export function roiCalculatorScroll(html: string): string {
  if (!/offsetTop|kdaRoiResults/.test(html)) return html
  return html
    .replace(
      /window\.scrollTo\(\s*\{\s*top:\s*\$\(\s*"([\w-]+)"\s*\)\.offsetTop,\s*behavior:\s*"smooth"\s*,?\s*\}\s*\)/g,
      'document.getElementById("$1").scrollIntoView({ behavior: "smooth", block: "start" })',
    )
    .replace(
      /(resultsPanel\.hidden\s*=\s*false;)(?![^;]*scrollIntoView)/,
      '$1 resultsPanel.scrollIntoView({ behavior: "smooth", block: "start" });',
    )
}

/**
 * Service and migration page forms (Elementor "Service Page Form" / "Migration Page Form"): an empty
 * Message box is filled in with "I need help with <page> solutions.", as WordPress pages had it
 * typed in. <page> is the form's hidden page_title field (e.g. "AI Consulting"). A message already
 * set on the page is kept.
 */
export function prefillServiceMessages(html: string): string {
  if (!/name="(?:[^"]*Service Page Form|Migration Page Form)"/.test(html)) return html
  return html.replace(/<form\b[^>]*name="(?:[^"]*Service Page Form|Migration Page Form)"[^>]*>[\s\S]*?<\/form>/g, (form) => {
    const title = form.match(/name="form_fields\[page_title\]"[^>]*value="([^"]+)"/)?.[1]?.trim()
    if (!title) return form
    return form.replace(/(<textarea\b[^>]*name="form_fields\[message\]"[^>]*>)\s*(<\/textarea>)/, `$1I need help with ${title} solutions.$2`)
  })
}

/**
 * The consent box on every Elementor form (owner decision 17 Dec, src/lib/forms/consent.ts): ticked on
 * load and required, so the browser stops the send while it is unticked (FormErrors shows the message
 * under it) and /next/elementor-form refuses an entry without it.
 * - A form with Elementor's acceptance field (kanerika.com's marketing consent line): that box, now
 *   ticked and required, and sent as "consent" (it was sent under its generated id, e.g. field_5f93bf6).
 * - A form without one: the same acceptance field, with the site's consent line, before the button.
 * Safe to run twice.
 */
export function consentBoxes(html: string): string {
  if (!html.includes('elementor-form')) return html
  let n = 0
  return html.replace(/<form\b[^>]*\bclass="[^"]*\belementor-form\b[^"]*"[^>]*>[\s\S]*?<\/form>/g, (form) => {
    const own = form.match(/<input\b[^>]*\bclass="[^"]*\belementor-acceptance-field\b[^"]*"[^>]*>/)?.[0]
    if (own) {
      let tag = own.replace(/\bname="form_fields\[[^\]]*\]"/, `name="form_fields[${CONSENT_FIELD}]"`)
      if (!/\schecked\b/.test(tag)) tag = tag.replace(/\s*\/?>$/, ' checked>')
      if (!/\srequired\b/.test(tag)) tag = tag.replace(/\s*\/?>$/, ' required>')
      return form.replace(own, tag)
    }
    const at = form.search(/<div\b[^>]*\bclass="[^"]*\belementor-field-type-submit\b/)
    if (at < 0) return form
    const formName = (form.match(/^<form\b[^>]*\bname="([^"]*)"/)?.[1] ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const id = `form-field-consent-${formName || 'form'}-${++n}`
    const box =
      `<div class="elementor-field-type-acceptance elementor-field-group elementor-column elementor-field-group-${CONSENT_FIELD} elementor-col-100 kc-consent">` +
      `<div class="elementor-field-subgroup"><span class="elementor-field-option">` +
      `<input type="checkbox" name="form_fields[${CONSENT_FIELD}]" id="${id}" class="elementor-field elementor-size-sm elementor-acceptance-field" checked required>` +
      `<label for="${id}">${escHtml(CONSENT_TEXT)}</label></span></div></div>`
    return form.slice(0, at) + box + form.slice(at)
  })
}

/**
 * Imported Elementor form fields (rendered as stored, labels often hidden):
 * - an autocomplete token from the field's name or type, so browsers can fill name, e-mail, phone,
 *   company, job title and country;
 * - the placeholder as the field's accessible name when no <label for> names it;
 * - phone fields: the site's PHONE_PATTERN (Elementor's "[0-9()#&+*-=.]+" is invalid under the "v" flag
 *   browsers now compile patterns with, so it was ignored) and inputmode="tel" on text-type ones.
 * Field names (what the form posts) are unchanged. Safe to run twice.
 */
const AUTOCOMPLETE: [RegExp, string][] = [
  [/e-?mail/i, 'email'],
  [/phone|mobile|(^|_)tel(_|$)/i, 'tel'],
  [/company|organi[sz]ation/i, 'organization'],
  [/first_?name/i, 'given-name'],
  [/last_?name|surname/i, 'family-name'],
  [/(^|_)name$/i, 'name'],
  [/designation|job_?title/i, 'organization-title'],
  [/country/i, 'country-name'],
]
export function formFields(html: string): string {
  if (!html.includes('form_fields[')) return html
  return html.replace(/<(input|textarea|select)\b([^>]*\bname="form_fields\[([^\]]+)\]"[^>]*)>/g, (m, tag: string, attrs: string, field: string) => {
    if (/\btype="(hidden|checkbox|radio|submit|button)"/.test(attrs)) return m
    const add: string[] = []
    const type = attrs.match(/\btype="([^"]*)"/)?.[1] ?? ''
    let a = attrs
    const ph = a.match(/\bplaceholder="([^"]*)"/)?.[1]?.trim()
    // From the type, else the field's name, else a short placeholder (fields with a generated id:
    // "field_3f2a1b"). Not on a message box.
    const guess = (v: string) => AUTOCOMPLETE.find(([re]) => re.test(v))?.[1]
    const short = ph && ph.split(/\s+/).length <= 4 ? ph.replace(/\W+/g, '_').replace(/^_|_$/g, '') : ''
    const ac = tag === 'textarea' ? undefined : type === 'email' ? 'email' : type === 'tel' ? 'tel' : guess(field) || (short ? guess(short) : undefined)
    if (ac && !/\bautocomplete="/.test(a)) add.push(`autocomplete="${ac}"`)
    if (ac === 'tel' && tag === 'input') {
      if (/\bpattern="/.test(a)) a = a.replace(/\bpattern="[^"]*"/, `pattern="${esc(PHONE_PATTERN)}"`)
      else add.push(`pattern="${esc(PHONE_PATTERN)}"`)
      if (type !== 'tel' && !/\binputmode="/.test(a)) add.push('inputmode="tel"')
    }
    const id = a.match(/\bid="([^"]+)"/)?.[1]
    if (ph && !/\baria-label(ledby)?="/.test(a) && !(id && html.includes(`for="${id}"`))) add.push(`aria-label="${ph}"`)
    return add.length ? `<${tag} ${add.join(' ')}${a}>` : `<${tag}${a}>`
  })
}

export function renderElementor(content: Content, lookups: Lookups): string {
  const media = lookups.media
  if (!content?.root) return ''
  const converters: HTMLConverters = {
    ...defaultHTMLConverters,
    // Empty paragraphs between layout blocks (the editor keeps one) add no space. A paragraph holding
    // only a non-breaking space is a spacer written on purpose (WordPress's "<p>&nbsp;</p>"): kept.
    paragraph: (args) => {
      const children = args.nodesToHTML({ nodes: (args.node as unknown as { children?: never[] }).children ?? [] }).join('')
      if (!children.replace(/[ \t\r\n]/g, '')) return ''
      return (defaultHTMLConverters.paragraph as (a: typeof args) => string)(args)
    },
    // rel="" with the link's nofollow / sponsored / ugc setting (Payload's converter writes only noopener).
    ...Object.fromEntries(
      (['link', 'autolink'] as const).map((k) => [
        k,
        (args: { node: { fields: { newTab?: boolean | null; rel?: unknown } } }) => {
          const html = (defaultHTMLConverters[k] as unknown as (a: typeof args) => string)(args)
          const rel = linkRel(args.node.fields)
          if (!rel) return html
          return /^<a\b[^>]*\srel="/.test(html) ? html.replace(/^(<a\b[^>]*\s)rel="[^"]*"/, `$1rel="${rel}"`) : html.replace(/^<a\b/, `<a rel="${rel}"`)
        },
      ]),
    ),
    blocks: {
      elContainer: ({ node }) => container(node.fields as unknown as Container, media),
      elWidget: ({ node }) => widget(node.fields as unknown as Widget, media),
    },
  }
  return inertScripts(roiCalculatorScroll(cloudflareEmails(rocketLoaderHandlers(formFields(consentBoxes(prefillServiceMessages(lazySwiperImages(bookingMounts(convertLexicalToHTML({ data: content, converters, disableContainer: true, disableIndent: true, disableTextAlign: false }))))))))))

  function nested(c: Content) {
    return renderElementor(c, lookups)
  }

  function container(f: Container, m: MediaLookup): string {
    void m
    const id = f.elementId ?? ''
    const tag = f.tag && /^(div|section|header|footer|article|aside|nav|a)$/.test(f.tag) ? f.tag : 'div'
    const href = tag === 'a' && f.link ? ` href="${esc(f.link)}"` : ''
    const settings = f.dataSettings ? ` data-settings="${esc(f.dataSettings)}"` : ''
    const inner = nested(f.content)
    return `<${tag}${htmlIdAttr(f.htmlId)}${href} class="${esc(cls('elementor-element', id && `elementor-element-${id}`, f.classes))}" data-id="${esc(id)}" data-element_type="container" data-e-type="container"${settings}>${backgroundVideo(f.dataSettings)}${f.boxed ? `<div class="e-con-inner">${inner}</div>` : inner}</${tag}>`
  }

  /**
   * A container whose background is a self-hosted video (Background type "Video"): WordPress prints the
   * video box first in the container and Elementor's script gives the video its file. Here the file is
   * in the markup, filling the box (object-fit: cover from the shared CSS). Without "Play on mobile" it
   * stays hidden on phones, as Elementor does. YouTube/Vimeo links are not played (none on the site).
   */
  function backgroundVideo(dataSettings?: string | null): string {
    if (!dataSettings || !dataSettings.includes('background_video_link')) return ''
    let s: { background_background?: string; background_video_link?: string; background_play_on_mobile?: string }
    try {
      s = JSON.parse(dataSettings)
    } catch {
      return ''
    }
    const src = s.background_background === 'video' ? (s.background_video_link ?? '').trim() : ''
    if (!src || /youtube\.com|youtu\.be|vimeo\.com/i.test(src)) return ''
    const mobile = s.background_play_on_mobile === 'yes' ? '' : ' elementor-hidden-mobile'
    return `<div class="elementor-background-video-container${mobile}" aria-hidden="true"><video class="elementor-background-video-hosted" role="presentation" src="${esc(src)}" autoplay muted playsinline loop preload="metadata" style="width:100%;height:100%"></video></div>`
  }

  function widget(w: Widget, m: MediaLookup): string {
    const id = w.elementId ?? ''
    const type = w.widgetType === 'static' ? String(w.markup?.type ?? 'html') : w.widgetType
    const settings = w.dataSettings ? ` data-settings="${esc(w.dataSettings)}"` : ''
    const open = `<div${htmlIdAttr(w.htmlId)} class="${esc(cls('elementor-element', id && `elementor-element-${id}`, w.classes, styleClass(w)))}" data-id="${esc(id)}" data-element_type="widget" data-e-type="widget"${settings} data-widget_type="${esc(type)}.default">`
    return `${open}${inner(w, m)}</div>`
  }

  function img(value: unknown, m: MediaLookup, imgClass?: string, eager = false, printed?: { w?: unknown; h?: unknown }): string {
    const info = m(value)
    if (!info) return ''
    // The size WordPress printed on the <img> (e.g. its "large" size), when the import kept it: an
    // image no CSS sizes is drawn at its width attribute.
    const pw = Number(printed?.w) || 0
    const ph = Number(printed?.h) || 0
    const [w, h] = pw && ph ? [pw, ph] : [info.width, info.height]
    const size = w && h ? ` width="${w}" height="${h}"` : ''
    return `<img${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${size} src="${esc(info.url)}"${imgClass ? ` class="${esc(imgClass)}"` : ''} alt="${esc(info.alt ?? '')}">`
  }

  /** A shell widget: its copied HTML with titles and panels put back in. */
  function fromShell(w: Widget): string {
    const shell = w.markup?.shell ?? ''
    const items = w.items ?? []
    return shell
      .replace(/<!--kc:title:(\d+)-->/g, (_m, i) => textHtml(items[Number(i)]?.label ?? ''))
      // The panel's own element (an Elementor container with its id, role, aria…) stays in the shell;
      // only what is inside it comes from the editable panel content.
      .replace(/<!--kc:panel:(\d+)-->/g, (_m, i) => nested(items[Number(i)]?.content))
      .replace(/<!--kc:url-->/g, esc(w.url ?? ''))
      .replace(/<!--kc:title-->/g, textHtml(w.title ?? ''))
  }

  function inner(w: Widget, m: MediaLookup): string {
    const mk = w.markup ?? {}
    const link = (html: string, url?: string | null, extra = '') => (url ? `<a href="${esc(url)}"${target(w.newTab)}${extra}>${html}</a>` : html)
    switch (w.widgetType) {
      case 'heading': {
        const tag = tagOf(w.titleTag, 'h2')
        return `<${tag} class="${esc(mk.titleClass ?? 'elementor-heading-title elementor-size-default')}">${link(textHtml(w.title), w.url)}</${tag}>`
      }
      case 'text-editor': {
        if (w.html?.trim()) return w.html
        const out = nested(w.body)
        // The original had no paragraph around its text: the editor's single paragraph is dropped.
        const one = mk.inline ? out.match(/^\s*<p[^>]*>([\s\S]*)<\/p>\s*$/) : null
        return one && !/<\/p>/i.test(one[1]) ? one[1] : out
      }
      case 'image': {
        const image = img(w.image, m, mk.imgClass, Boolean(mk.eager), { w: mk.imgWidth, h: mk.imgHeight })
        const caption = mk.caption ? `<figcaption class="widget-image-caption wp-caption-text">${textHtml(mk.caption)}</figcaption>` : ''
        const body = link(image, w.url)
        return caption ? `<figure class="wp-caption">${body}${caption}</figure>` : body
      }
      case 'button': {
        // An empty icon span (markup.emptyIcon) is kept: the page's CSS draws an arrow on it.
        const icon = w.icon ? `<span class="elementor-button-icon">${w.icon}</span>` : mk.emptyIcon ? '<span class="elementor-button-icon"></span>' : ''
        const text = `<span class="elementor-button-text">${textHtml(w.title)}</span>`
        const content = `<span class="elementor-button-content-wrapper">${mk.iconAfter ? text + icon : icon + text}</span>`
        const aClass = esc(mk.aClass ?? 'elementor-button elementor-button-link elementor-size-sm')
        // A button without a link (WordPress printed href=""): no href, so it does not reload the
        // page. tabindex="-1" keeps it out of the shared reset "a:not([href]):not([tabindex])
        // { color: inherit }", which would otherwise turn its white text dark on the gradient.
        // An icon-only button keeps kanerika.com's aria-label (markup.aria); without one, the browser
        // names it from the card's heading (ElementorInteractions nameIconLinks).
        const aria = typeof mk.aria === 'string' && mk.aria.trim() ? ` aria-label="${esc(mk.aria.trim())}"` : ''
        return w.url
          ? `<a class="${aClass}" href="${esc(w.url)}"${target(w.newTab)}${aria}>${content}</a>`
          : `<a class="${aClass.replace('elementor-button-link', '').trim()}" role="button" tabindex="-1">${content}</a>`
      }
      case 'icon-box':
      case 'image-box': {
        const isIcon = w.widgetType === 'icon-box'
        const p = isIcon ? 'elementor-icon-box' : 'elementor-image-box'
        const tag = tagOf(w.titleTag, 'h3')
        // The icon link's name: kanerika.com's aria-label (markup.iconAria), else the box's title, else its
        // description (boxes whose text sits in the description).
        const iconName = (typeof mk.iconAria === 'string' && mk.iconAria.trim()) || plain(w.title) || plain(w.description).slice(0, 80)
        // The icon's class on kanerika.com, with its hover animation (markup.iconClass), e.g. elementor-animation-grow.
        const iconBoxClass = esc(typeof mk.iconClass === 'string' && mk.iconClass ? mk.iconClass : 'elementor-icon')
        // The icon/image link leaves the Tab order only when the title repeats it; a box without a title
        // (its label sits in a separate widget) keeps its one link reachable by keyboard.
        const skip = w.title ? ' tabindex="-1"' : ''
        const media = isIcon
          ? w.icon
            ? `<div class="${p}-icon">${w.url && mk.iconLinked !== false ? `<a href="${esc(w.url)}"${target(w.newTab)} class="${iconBoxClass}"${skip}${iconName ? ` aria-label="${esc(iconName)}"` : ''}>${w.icon}</a>` : `<span class="${iconBoxClass}">${w.icon}</span>`}</div>`
            : ''
          : w.image
            ? `<figure class="${p}-img">${link(img(w.image, m, mk.imgClass), w.url, skip)}</figure>`
            : ''
        const title = w.title ? `<${tag} class="${p}-title">${w.url ? `<a href="${esc(w.url)}"${target(w.newTab)}>${textHtml(w.title)}</a>` : isIcon ? `<span>${textHtml(w.title)}</span>` : textHtml(w.title)}</${tag}>` : ''
        const desc = w.description ? `<p class="${p}-description">${textHtml(w.description)}</p>` : ''
        return `<div class="${p}-wrapper">${media}<div class="${p}-content">${title}${desc}</div></div>`
      }
      case 'icon-list': {
        const ulClass = cls('elementor-icon-list-items', mk.inline && 'elementor-inline-items')
        const lis = (w.items ?? [])
          .map((it) => {
            const body = `${it.icon ? `<span class="elementor-icon-list-icon">${it.icon}</span>` : ''}<span class="elementor-icon-list-text">${textHtml(it.label)}</span>`
            // A label with its own link keeps only that link (a link in a link breaks the item).
            const url = it.url && !/<a[\s>]/i.test(String(it.label ?? '')) ? it.url : null
            return `<li class="${cls('elementor-icon-list-item', mk.inline && 'elementor-inline-item')}">${url ? `<a href="${esc(url)}">${body}</a>` : body}</li>`
          })
          .join('')
        return `<ul class="${ulClass}">${lis}</ul>`
      }
      case 'icon': {
        // The class kanerika.com gives the icon, with its hover animation (markup.aClass).
        const iconClass = esc(typeof mk.aClass === 'string' && mk.aClass ? mk.aClass : 'elementor-icon')
        return `<div class="elementor-icon-wrapper">${w.url ? `<a class="${iconClass}" href="${esc(w.url)}"${target(w.newTab)}>${w.icon ?? ''}</a>` : `<div class="${iconClass}">${w.icon ?? ''}</div>`}</div>`
      }
      case 'counter': {
        const tag = tagOf(w.titleTag, 'p')
        const title = w.title ? `<${tag} class="elementor-counter-title">${textHtml(w.title)}</${tag}>` : ''
        const n = esc(w.number ?? '')
        const numbers = `<div class="elementor-counter-number-wrapper"><span class="elementor-counter-number-prefix">${esc(w.prefix ?? '')}</span><span class="elementor-counter-number" data-to-value="${n}">${n}</span><span class="elementor-counter-number-suffix">${esc(w.suffix ?? '')}</span></div>`
        return `<div class="elementor-counter">${mk.titleAfter ? numbers + title : title + numbers}</div>`
      }
      case 'spacer':
        return '<div class="elementor-spacer"><div class="elementor-spacer-inner"></div></div>'
      case 'divider':
        return w.html?.trim() ? w.html : '<div class="elementor-divider"><span class="elementor-divider-separator"></span></div>'
      case 'nested-accordion':
      case 'accordion':
      case 'nested-tabs':
      case 'nested-carousel':
      case 'video':
        return fromShell(w)
      case 'template': {
        const t = lookups.template(w.template)
        if (!t) return ''
        const inner = lookups.pageTitle ? withPageTitle(nested(t.content), lookups.pageTitle) : nested(t.content)
        const body = `<div class="elementor-template"><div data-elementor-type="container" data-elementor-id="${esc(t.wpId ?? '')}" class="elementor elementor-${esc(t.wpId ?? '')}" data-elementor-post-type="elementor_library">${inner}</div></div>`
        return mk.widgetContainer === false ? body : `<div class="elementor-widget-container">${body}</div>`
      }
      case 'html':
      case 'static':
      case 'form':
      case 'breadcrumbs': {
        // Yoast's trail is a plain <p id="breadcrumbs">: made a navigation landmark (role on the same
        // element, so the layout and every #breadcrumbs rule stay as they are).
        const html = mk.shell ? fromShell(w) : (w.html ?? '')
        return html.replace(/<p id="breadcrumbs"(?![^>]*\brole=)/, '<p id="breadcrumbs" role="navigation" aria-label="Breadcrumb"')
      }
      case 'image-carousel':
      default:
        return mk.shell ? fromShell(w) : (w.html ?? '')
    }
  }
}
