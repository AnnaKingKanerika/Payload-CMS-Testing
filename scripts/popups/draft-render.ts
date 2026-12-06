/**
 * Draws a WordPress popup that was never published (a draft) the way Elementor would: WordPress has
 * no page with its markup and no post-<id>.css for it, so the page converter has nothing to read.
 *
 *  - HTML: Elementor's own markup for the widgets these popups use (containers, heading, image,
 *    text, HTML, shortcode, Lottie, form, slides, nested carousel, nested tabs), as kanerika.com
 *    writes it today (optimized markup: no .elementor-widget-container).
 *  - CSS: for each element, the real Elementor rules of a published popup's element: the same
 *    element (a draft copied from a published popup keeps its element ids; it then gets the
 *    published popup's current look), or one with the same style settings (renamed to this
 *    element); otherwise rules written from its settings. Plus its own custom CSS.
 *
 * Used by import-elementor-popups.ts for drafts. Approximate where a draft has a style no published
 * popup uses; the team checks each draft before switching it on.
 */
import postcss, { type AtRule, type Rule } from 'postcss'

export type ElNode = { id: string; elType: string; widgetType?: string; isInner?: boolean; settings?: Record<string, any>; elements?: ElNode[] }

/** A published popup whose real Elementor CSS can be lent to draft elements styled the same way. */
export type Donor = { postId: number; tree: ElNode[]; css: string }

export type DraftOptions = {
  postId: number
  donors: Donor[]
  /** Rendered HTML of a shortcode (from a published popup that uses it), or null. */
  shortcode: (code: string) => string | null
}

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const attrJson = (o: Record<string, unknown>) => esc(JSON.stringify(o))

// ---------------------------------------------------------------- HTML

const HIDE: [string, string][] = [
  ['hide_desktop', 'desktop'],
  ['hide_widescreen', 'widescreen'],
  ['hide_laptop', 'laptop'],
  ['hide_tablet_extra', 'tablet_extra'],
  ['hide_tablet', 'tablet'],
  ['hide_mobile_extra', 'mobile_extra'],
  ['hide_mobile', 'mobile'],
]
const hiddenClasses = (s: Record<string, any>) => HIDE.filter(([k]) => s[k]).map(([, d]) => `elementor-hidden-${d}`)
const idAttr = (s: Record<string, any>) => (s._element_id ? ` id="${esc(s._element_id)}"` : '')

const ARROW_RIGHT =
  '<svg aria-hidden="true" class="e-font-icon-svg e-fas-arrow-right" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M190.5 66.9l22.2-22.2c9.4-9.4 24.6-9.4 33.9 0L441 239c9.4 9.4 9.4 24.6 0 33.9L246.6 467.3c-9.4 9.4-24.6 9.4-33.9 0l-22.2-22.2c-9.5-9.5-9.3-25 .4-34.3L311.4 296H24c-13.3 0-24-10.7-24-24v-32c0-13.3 10.7-24 24-24h287.4L190.9 101.2c-9.8-9.3-10-24.8-.4-34.3z"></path></svg>'
const CHEVRON_LEFT =
  '<svg aria-hidden="true" class="e-font-icon-svg e-eicon-chevron-left" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg"><path d="M646 125C629 125 613 133 604 142L308 442C296 454 292 471 292 487 292 504 296 521 308 533L604 854C617 867 629 875 646 875 663 875 679 871 692 858 704 846 713 829 713 812 713 796 708 779 692 767L438 487 692 225C700 217 708 204 708 187 708 171 704 154 692 142 675 129 663 125 646 125Z"></path></svg>'
const CHEVRON_RIGHT =
  '<svg aria-hidden="true" class="e-font-icon-svg e-eicon-chevron-right" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg"><path d="M696 533C708 521 713 504 713 487 713 471 708 454 696 446L400 146C388 133 375 125 354 125 338 125 325 129 313 142 300 154 292 171 292 187 292 204 296 221 308 233L563 492 304 771C292 783 288 800 288 817 288 833 296 850 308 863 321 871 338 875 354 875 371 875 388 867 400 854L696 533Z"></path></svg>'

function renderContainer(n: ElNode, top: boolean, o: DraftOptions, extra: { attrs?: string; classes?: string[] } = {}): string {
  const s = n.settings ?? {}
  const boxed = (s.content_width ?? 'boxed') === 'boxed'
  const classes = [
    'elementor-element',
    `elementor-element-${n.id}`,
    ...(extra.classes ?? []),
    ...String(s.css_classes ?? '').split(/\s+/).filter(Boolean),
    ...hiddenClasses(s),
    s.container_type === 'grid' ? 'e-grid' : 'e-flex',
    boxed ? 'e-con-boxed' : 'e-con-full',
    'e-con',
    top ? 'e-parent' : 'e-child',
  ]
  const ds: Record<string, unknown> = {}
  if (s.background_background) ds.background_background = s.background_background
  const tag = s.html_tag && /^[a-z]+$/.test(s.html_tag) ? s.html_tag : 'div'
  const href = tag === 'a' && s.link?.url ? ` href="${esc(s.link.url)}"` : ''
  const inner = (n.elements ?? []).map((c) => renderNode(c, false, o)).join('')
  return (
    `<${tag}${extra.attrs ?? ''} class="${classes.join(' ')}" data-id="${n.id}" data-element_type="container" data-e-type="container"${idAttr(s)}${href}` +
    `${Object.keys(ds).length ? ` data-settings="${attrJson(ds)}"` : ''}>` +
    (boxed ? `<div class="e-con-inner">${inner}</div>` : inner) +
    `</${tag}>`
  )
}

function renderNode(n: ElNode, top: boolean, o: DraftOptions): string {
  if (n.elType === 'container') return renderContainer(n, top, o)
  if (n.elType !== 'widget') return ''
  return renderWidget(n, o)
}

const WIDGET_NAME: Record<string, string> = { 'nested-carousel': 'n-carousel', 'nested-tabs': 'n-tabs' }

function renderWidget(n: ElNode, o: DraftOptions): string {
  const s = n.settings ?? {}
  const type = n.widgetType ?? 'unknown'
  const classes = ['elementor-element', `elementor-element-${n.id}`, ...String(s._css_classes ?? '').split(/\s+/).filter(Boolean), ...hiddenClasses(s)]
  let ds: Record<string, unknown> | null = null
  let body = ''

  switch (type) {
    case 'heading': {
      const tag = /^(h[1-6]|p|div|span)$/.test(s.header_size ?? '') ? s.header_size : 'h2'
      const title = String(s.title ?? '')
      const inner = s.link?.url ? `<a href="${esc(s.link.url)}"${s.link.is_external ? ' target="_blank"' : ''}>${title}</a>` : title
      body = `<${tag} class="elementor-heading-title elementor-size-${s.size || 'default'}">${inner}</${tag}>`
      break
    }
    case 'image': {
      const img = s.image ?? {}
      const size = s.image_size || 'large'
      const tag = `<img src="${esc(img.url)}" class="attachment-${size} size-${size}${img.id ? ` wp-image-${img.id}` : ''}" alt="${esc(img.alt ?? '')}">`
      body = s.link_to === 'custom' && s.link?.url ? `<a href="${esc(s.link.url)}">${tag}</a>` : tag
      break
    }
    case 'text-editor':
      body = String(s.editor ?? '')
      break
    case 'html':
      body = String(s.html ?? '')
      if (s._position) ds = { _position: s._position }
      if (s._position) classes.push(`elementor-${s._position}`)
      break
    case 'shortcode':
      body = `<div class="elementor-shortcode">${o.shortcode(String(s.shortcode ?? '')) ?? esc(s.shortcode)}</div>`
      break
    case 'lottie':
      classes.push(`elementor-align-${s.align || 'center'}`)
      ds = {
        source_json: s.source_json,
        loop: s.loop ?? '',
        renderer: s.renderer ?? 'svg',
        source: s.source ?? 'media_file',
        caption_source: 'none',
        link_to: 'none',
        trigger: s.trigger ?? 'arriving_to_viewport',
        viewport: { unit: '%', size: '', sizes: { start: 0, end: 100 } },
        play_speed: { unit: 'px', size: 1, sizes: [] },
        start_point: { unit: '%', size: 0, sizes: [] },
        end_point: { unit: '%', size: 100, sizes: [] },
        ...(s.lazyload ? { lazyload: s.lazyload } : {}),
      }
      body = '<div class="e-lottie__container"><div class="e-lottie__animation"></div></div>'
      break
    case 'form':
      classes.push(`elementor-button-align-${s.button_align || 'stretch'}`)
      ds = { step_next_label: s.step_next_label ?? 'Next', step_previous_label: s.step_previous_label ?? 'Previous', button_width: s.button_width ?? '100', step_type: 'number_text', step_icon_shape: 'circle' }
      body = renderForm(n, o)
      break
    case 'slides': {
      classes.push('elementor--h-position-center', 'elementor--v-position-middle')
      const nav = s.navigation ?? 'both'
      ds = {
        autoplay_speed: s.autoplay_speed ?? 5000,
        transition: s.transition ?? 'slide',
        navigation: nav,
        autoplay: s.autoplay ?? 'yes',
        pause_on_hover: s.pause_on_hover ?? 'yes',
        pause_on_interaction: s.pause_on_interaction ?? 'yes',
        infinite: s.infinite ?? 'yes',
        transition_speed: s.transition_speed ?? 500,
      }
      const ht = s.slides_title_tag || 'div'
      const dt = s.slides_description_tag || 'div'
      const slides = (s.slides ?? [])
        .map(
          (sl: any) =>
            `<div class="elementor-repeater-item-${sl._id} swiper-slide" role="group" aria-roledescription="slide"><div class="swiper-slide-bg"></div><div class="swiper-slide-inner"><div class="swiper-slide-contents">` +
            (sl.heading ? `<${ht} class="elementor-slide-heading">${sl.heading}</${ht}>` : '') +
            (sl.description ? `<${dt} class="elementor-slide-description">${sl.description}</${dt}>` : '') +
            (sl.button_text ? `<div class="elementor-button elementor-slide-button elementor-size-sm">${sl.button_text}</div>` : '') +
            `</div></div></div>`,
        )
        .join('')
      const arrows = nav === 'both' || nav === 'arrows'
      const dots = nav === 'both' || nav === 'dots'
      body =
        `<div class="elementor-slides-wrapper elementor-main-swiper swiper" role="region" aria-roledescription="carousel" aria-label="${esc(s.slides_name ?? 'Slides')}" dir="ltr" data-animation="${esc(s.content_animation ?? '')}">` +
        `<div class="swiper-wrapper elementor-slides">${slides}</div>` +
        (arrows ? `<div class="elementor-swiper-button elementor-swiper-button-prev" role="button" tabindex="0" aria-label="Previous">${CHEVRON_LEFT}</div><div class="elementor-swiper-button elementor-swiper-button-next" role="button" tabindex="0" aria-label="Next">${CHEVRON_RIGHT}</div>` : '') +
        (dots ? '<div class="swiper-pagination"></div>' : '') +
        `</div>`
      break
    }
    case 'nested-carousel': {
      classes.push('elementor-arrows-position-inside')
      const keys = ['carousel_items', 'slides_to_show', 'slides_to_show_tablet', 'slides_to_show_mobile_extra', 'slides_to_show_mobile', 'slides_to_scroll', 'speed', 'autoplay', 'autoplay_speed', 'pause_on_hover', 'pause_on_interaction', 'arrows', 'pagination', 'infinite', 'image_spacing_custom']
      ds = { slides_to_show: '3', speed: 500, autoplay: 'yes', autoplay_speed: 5000, pause_on_hover: 'yes', pause_on_interaction: 'yes', arrows: 'yes', pagination: 'bullets', infinite: 'yes', image_spacing_custom: { unit: 'px', size: 10, sizes: [] } }
      for (const k of keys) if (s[k] !== undefined) ds[k] = s[k]
      const kids = n.elements ?? []
      const slides = kids
        .map(
          (c, i) =>
            `<div class="swiper-slide" data-slide="${i + 1}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${kids.length}">${renderContainer(c, false, o)}</div>`,
        )
        .join('')
      body =
        `<div class="e-n-carousel swiper" role="region" aria-roledescription="carousel" aria-label="${esc(s.carousel_name ?? 'Carousel')}" dir="ltr"><div class="swiper-wrapper" aria-live="off">${slides}</div>` +
        (ds.arrows ? `<div class="elementor-swiper-button elementor-swiper-button-prev" role="button" tabindex="0" aria-label="Previous">${CHEVRON_LEFT}</div><div class="elementor-swiper-button elementor-swiper-button-next" role="button" tabindex="0" aria-label="Next">${CHEVRON_RIGHT}</div>` : '') +
        `</div>` +
        (ds.pagination ? '<div class="swiper-pagination"></div>' : '')
      break
    }
    case 'nested-tabs': {
      classes.push(`e-n-tabs-${s.breakpoint_selector || 'mobile'}`)
      const num = String(parseInt(n.id, 16)).slice(0, 6)
      const tabs = (s.tabs ?? []) as { tab_title?: string }[]
      const kids = n.elements ?? []
      const titles = kids
        .map(
          (_, i) =>
            `<button id="e-n-tab-title-${num}${i + 1}" data-tab-title-id="e-n-tab-title-${num}${i + 1}" class="e-n-tab-title" aria-selected="${i === 0}" data-tab-index="${i + 1}" role="tab" tabindex="${i === 0 ? 0 : -1}" aria-controls="e-n-tab-content-${num}${i + 1}" style="--n-tabs-title-order: ${i + 1};"><span class="e-n-tab-title-text">${tabs[i]?.tab_title ?? `Tab #${i + 1}`}</span></button>`,
        )
        .join('')
      const panels = kids
        .map((c, i) =>
          renderContainer(c, false, o, {
            attrs: ` id="e-n-tab-content-${num}${i + 1}" role="tabpanel" aria-labelledby="e-n-tab-title-${num}${i + 1}" data-tab-index="${i + 1}" style="--n-tabs-title-order: ${i + 1};"`,
            classes: i === 0 ? ['e-active'] : [],
          }),
        )
        .join('')
      body = `<div class="e-n-tabs" data-widget-number="${num}" aria-label="Tabs. Open items with Enter or Space, close with Escape and navigate using the Arrow keys."><div class="e-n-tabs-heading" role="tablist">${titles}</div><div class="e-n-tabs-content">${panels}</div></div>`
      break
    }
    default:
      body = ''
  }
  const wname = WIDGET_NAME[type] ?? type
  return (
    `<div class="${classes.join(' ')} elementor-widget elementor-widget-${wname}" data-id="${n.id}" data-element_type="widget" data-e-type="widget"${idAttr(s)}` +
    `${ds ? ` data-settings="${attrJson(ds)}"` : ''} data-widget_type="${type}.default">${body}</div>`
  )
}

function renderForm(n: ElNode, o: DraftOptions): string {
  const s = n.settings ?? {}
  const name = esc(s.form_name ?? 'New Form')
  const labels = s.show_labels !== ''
  const size = s.input_size || 'sm'
  const fields = (s.form_fields ?? []).map((f: any) => {
    const type = f.field_type || 'text'
    const cid = esc(f.custom_id || f._id)
    const req = f.required === 'true' || f.required === true
    const width = f.width || '100'
    const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''
    const rq = req ? ' required="required"' : ''
    const nm = `name="form_fields[${cid}]" id="form-field-${cid}"`
    if (type === 'recaptcha' || type === 'recaptcha_v3') return ''
    if (type === 'honeypot')
      return `<div class="elementor-field-type-text"><input size="1" type="text" ${nm} class="elementor-field elementor-size-${size} " style="display:none !important;"></div>`
    const group = `elementor-field-type-${type} elementor-field-group elementor-column elementor-field-group-${cid} elementor-col-${width}${req ? ' elementor-field-required' : ''}${s.mark_required ? ' elementor-mark-required' : ''}`
    const label = labels && f.field_label && type !== 'hidden' ? `<label for="form-field-${cid}" class="elementor-field-label">${esc(f.field_label)}</label>` : ''
    let input = ''
    if (type === 'textarea') input = `<textarea class="elementor-field elementor-field-textual elementor-size-${size}" ${nm} rows="${Number(f.rows) || 4}"${ph}${rq}></textarea>`
    else if (type === 'acceptance')
      input = `<div class="elementor-field-subgroup"><span class="elementor-field-option"><input type="checkbox" ${nm} class="elementor-field elementor-size-${size} elementor-acceptance-field"${f.checked_by_default === 'yes' ? ' checked="checked"' : ''}${rq}> <label for="form-field-${cid}">${f.acceptance_text ?? ''}</label></span></div>`
    else if (type === 'select') {
      const opts = String(f.field_options ?? '')
        .split('\n')
        .filter(Boolean)
        .map((l) => {
          const [lab, val] = l.split('|')
          return `<option value="${esc((val ?? lab).trim())}">${esc(lab.trim())}</option>`
        })
        .join('')
      input = `<div class="elementor-field elementor-select-wrapper remove-before "><select ${nm} class="elementor-field-textual elementor-size-${size}"${rq}>${opts}</select></div>`
    } else if (type === 'hidden') input = `<input size="1" type="hidden" ${nm} class="elementor-field elementor-size-${size} elementor-field-textual" value="${esc(f.field_value ?? '')}">`
    else input = `<input size="1" type="${/^(email|tel|number|url|date|time|password)$/.test(type) ? type : 'text'}" ${nm} class="elementor-field elementor-size-${size} elementor-field-textual"${ph}${rq}>`
    return `<div class="${group}">${label}${input}</div>`
  })
  const icon = s.selected_button_icon?.value === 'fas fa-arrow-right' ? `<span class="elementor-button-icon">${ARROW_RIGHT}</span>` : ''
  return (
    `<form class="elementor-form" method="post" name="${name}" aria-label="${name}"><input type="hidden" name="post_id" value="${o.postId}"><input type="hidden" name="form_id" value="${n.id}">` +
    `<div class="elementor-form-fields-wrapper elementor-labels-above">${fields.join('')}` +
    `<div class="elementor-field-group elementor-column elementor-field-type-submit elementor-col-${s.button_width || '100'} e-form__buttons"><button class="elementor-button elementor-size-${s.button_size || 'sm'}" type="submit"><span class="elementor-button-content-wrapper">${icon}<span class="elementor-button-text">${esc(s.button_text || 'Send')}</span></span></button></div>` +
    `</div></form>`
  )
}

// ---------------------------------------------------------------- CSS

/** Device suffixes with their media queries, in Elementor's output order. */
const DEVICES: [string, string][] = [
  ['', ''],
  ['_widescreen', '@media(min-width:2400px)'],
  ['_laptop', '@media(max-width:1366px)'],
  ['_tablet', '@media(max-width:1024px)'],
  ['_mobile_extra', '@media(max-width:880px)'],
  ['_mobile', '@media(max-width:767px)'],
]
const MEDIA_ORDER = ['', '@media(min-width:768px)', ...DEVICES.slice(1).map(([, m]) => m)]

class Sheet {
  rules = new Map<string, Map<string, string[]>>()
  add(media: string, sel: string, decl: string | string[]) {
    const d = (Array.isArray(decl) ? decl : [decl]).filter(Boolean)
    if (!d.length) return
    if (!this.rules.has(media)) this.rules.set(media, new Map())
    const m = this.rules.get(media)!
    m.set(sel, [...(m.get(sel) ?? []), ...d])
  }
  raw: string[] = []
  toString() {
    const out: string[] = []
    for (const media of MEDIA_ORDER) {
      const m = this.rules.get(media)
      if (!m) continue
      const body = [...m].map(([sel, d]) => `${sel}{${d.join(';')};}`).join('')
      out.push(media ? `${media}{${body}}` : body)
    }
    return out.join('') + this.raw.join('')
  }
}

const isSet = (v: any) => v !== undefined && v !== null && v !== ''
const size = (v: any): string | null => {
  if (!v || typeof v !== 'object') return isSet(v) && typeof v !== 'object' ? String(v) : null
  if (!isSet(v.size)) return null
  return v.unit === 'custom' ? String(v.size) : `${v.size}${v.unit ?? 'px'}`
}
const dims = (v: any): [string, string, string, string] | null => {
  if (!v || typeof v !== 'object') return null
  const parts = [v.top, v.right, v.bottom, v.left]
  if (parts.every((p) => !isSet(p))) return null
  const u = v.unit ?? 'px'
  return parts.map((p) => `${isSet(p) ? p : 0}${u}`) as [string, string, string, string]
}
const color = (s: Record<string, any>, key: string): string | null => {
  const g = s.__globals__?.[key]
  if (typeof g === 'string' && g.startsWith('globals/colors?id=')) return `var( --e-global-color-${g.split('=')[1]} )`
  return isSet(s[key]) ? String(s[key]) : null
}
/** Each device's value of a responsive setting. */
const each = (s: Record<string, any>, key: string, fn: (v: any, media: string, dev: string) => void) => {
  for (const [dev, media] of DEVICES) if (isSet(s[`${key}${dev}`])) fn(s[`${key}${dev}`], media, dev)
}

function typography(sheet: Sheet, s: Record<string, any>, prefix: string, sel: string) {
  const g = s.__globals__?.[`${prefix}_typography`]
  if (typeof g === 'string' && g.startsWith('globals/typography?id=')) {
    const id = g.split('=')[1]
    sheet.add('', sel, ['font-family', 'font-size', 'font-weight', 'line-height'].map((p) => `${p}:var( --e-global-typography-${id}-${p} )`))
    return
  }
  if (s[`${prefix}_typography`] !== 'custom') return
  if (s[`${prefix}_font_family`]) sheet.add('', sel, `font-family:"${s[`${prefix}_font_family`]}", sans-serif`)
  each(s, `${prefix}_font_size`, (v, m) => size(v) && sheet.add(m, sel, `font-size:${size(v)}`))
  if (s[`${prefix}_font_weight`]) sheet.add('', sel, `font-weight:${s[`${prefix}_font_weight`]}`)
  if (s[`${prefix}_text_transform`]) sheet.add('', sel, `text-transform:${s[`${prefix}_text_transform`]}`)
  if (s[`${prefix}_font_style`]) sheet.add('', sel, `font-style:${s[`${prefix}_font_style`]}`)
  if (s[`${prefix}_text_decoration`]) sheet.add('', sel, `text-decoration:${s[`${prefix}_text_decoration`]}`)
  each(s, `${prefix}_line_height`, (v, m) => size(v) && sheet.add(m, sel, `line-height:${size(v)}`))
  each(s, `${prefix}_letter_spacing`, (v, m) => size(v) && sheet.add(m, sel, `letter-spacing:${size(v)}`))
}

function customCss(sheet: Sheet, s: Record<string, any>, P: string) {
  if (typeof s.custom_css === 'string' && s.custom_css.trim()) sheet.raw.push(s.custom_css.replace(/selector/g, P))
}

function containerCss(sheet: Sheet, s: Record<string, any>, P: string) {
  sheet.add('', P, '--display:flex')
  each(s, 'flex_direction', (v, m) => {
    const row = String(v).startsWith('row')
    sheet.add(m, P, [
      `--flex-direction:${v}`,
      row
        ? '--container-widget-width:initial;--container-widget-height:100%;--container-widget-flex-grow:1;--container-widget-align-self:stretch'
        : '--container-widget-width:100%;--container-widget-height:initial;--container-widget-flex-grow:0;--container-widget-align-self:initial',
    ])
  })
  each(s, 'flex_justify_content', (v, m) => sheet.add(m, P, `--justify-content:${v}`))
  each(s, 'flex_align_items', (v, m) => sheet.add(m, P, `--align-items:${v}`))
  each(s, 'flex_wrap', (v, m) => sheet.add(m, P, `--flex-wrap:${v}`))
  each(s, 'flex_gap', (v, m) => {
    if (!v || typeof v !== 'object') return
    const u = v.unit ?? 'px'
    const row = isSet(v.row) ? v.row : v.size
    const col = isSet(v.column) ? v.column : v.size
    if (isSet(row) || isSet(col)) sheet.add(m, P, `--gap:${row ?? 0}${u} ${col ?? 0}${u};--row-gap:${row ?? 0}${u};--column-gap:${col ?? 0}${u}`)
  })
  each(s, 'boxed_width', (v, m) => size(v) && sheet.add(m, P, `--content-width:${size(v)}`))
  each(s, 'width', (v, m, dev) => {
    if (!size(v)) return
    // Elementor writes the desktop width for tablet and up when no mobile width is set.
    sheet.add(dev === '' && !isSet(s.width_mobile) ? '@media(min-width:768px)' : m, P, `--width:${size(v)}`)
  })
  each(s, 'min_height', (v, m) => size(v) && sheet.add(m, P, `--min-height:${size(v)}`))
  each(s, 'padding', (v, m) => {
    const d = dims(v)
    if (d) sheet.add(m, P, `--padding-top:${d[0]};--padding-bottom:${d[2]};--padding-left:${d[3]};--padding-right:${d[1]}`)
  })
  each(s, 'margin', (v, m) => {
    const d = dims(v)
    if (d) sheet.add(m, P, `--margin-top:${d[0]};--margin-bottom:${d[2]};--margin-left:${d[3]};--margin-right:${d[1]}`)
  })
  each(s, 'border_radius', (v, m) => {
    const d = dims(v)
    if (d) sheet.add(m, P, `--border-radius:${d.join(' ')}`)
  })
  if (s.border_border) sheet.add('', P, `border-style:${s.border_border};--border-style:${s.border_border}`)
  each(s, 'border_width', (v, m) => {
    const d = dims(v)
    if (d) sheet.add(m, P, `border-width:${d.join(' ')};--border-top-width:${d[0]};--border-right-width:${d[1]};--border-bottom-width:${d[2]};--border-left-width:${d[3]}`)
  })
  const bc = color(s, 'border_color')
  if (bc) sheet.add('', P, `border-color:${bc};--border-color:${bc}`)
  if (s.overflow) sheet.add('', P, `--overflow:${s.overflow}`)
  if (isSet(s.z_index)) sheet.add('', P, `--z-index:${s.z_index}`)
  background(sheet, s, P, `${P}:not(.elementor-motion-effects-element-type-background), ${P} > .elementor-motion-effects-container > .elementor-motion-effects-layer`)
  if (s.background_overlay_background === 'classic') {
    const OV = [
      `${P}::before`,
      `${P} > .elementor-background-video-container::before`,
      `${P} > .e-con-inner > .elementor-background-video-container::before`,
      `${P} > .elementor-background-slideshow::before`,
      `${P} > .e-con-inner > .elementor-background-slideshow::before`,
      `${P} > .elementor-motion-effects-container > .elementor-motion-effects-layer::before`,
    ].join(', ')
    const oc = color(s, 'background_overlay_color')
    if (oc) sheet.add('', OV, `background-color:${oc};--background-overlay:''`)
    sheet.add('', P, `--overlay-opacity:${s.background_overlay_opacity?.size ?? 0.5}`)
  }
}

function background(sheet: Sheet, s: Record<string, any>, P: string, BG: string, prefix = 'background') {
  const kind = s[`${prefix}_background`]
  if (kind === 'classic') {
    const c = color(s, `${prefix}_color`)
    if (c) sheet.add('', BG, `background-color:${c}`)
    each(s, `${prefix}_image`, (v, m) => v?.url && sheet.add(m, BG, `background-image:url("${v.url}")`))
    each(s, `${prefix}_position`, (v, m) => sheet.add(m, BG, `background-position:${v}`))
    each(s, `${prefix}_repeat`, (v, m) => sheet.add(m, BG, `background-repeat:${v}`))
    each(s, `${prefix}_size`, (v, m, dev) => {
      if (v === 'initial') {
        const w = size(s[`${prefix}_bg_width${dev}`])
        if (w) sheet.add(m, BG, `background-size:${w} auto`)
      } else sheet.add(m, BG, `background-size:${v}`)
    })
  } else if (kind === 'gradient') {
    const a = color(s, `${prefix}_color`) ?? 'transparent'
    const b = color(s, `${prefix}_color_b`) ?? '#f2295b'
    const as = s[`${prefix}_color_stop`]?.size ?? 0
    const bs = s[`${prefix}_color_b_stop`]?.size ?? 100
    const angle = s[`${prefix}_gradient_angle`]?.size ?? 180
    sheet.add('', BG, `background-color:transparent;background-image:linear-gradient(${angle}deg, ${a} ${as}%, ${b} ${bs}%)`)
  }
}

function widgetCss(sheet: Sheet, n: ElNode, P: string) {
  const s = n.settings ?? {}
  // Advanced tab (all widgets).
  each(s, '_margin', (v, m) => {
    const d = dims(v)
    if (d) sheet.add(m, P, `margin:${d[0]} ${d[1]} calc(var(--kit-widget-spacing, 0px) + ${d[2]}) ${d[3]}`)
  })
  each(s, '_padding', (v, m) => {
    const d = dims(v)
    if (d) sheet.add(m, P, `padding:${d.join(' ')}`)
  })
  if (isSet(s._z_index)) sheet.add('', P, `z-index:${s._z_index}`)
  each(s, '_flex_align_self', (v, m) => sheet.add(m, `${P}.elementor-element`, `--align-self:${v}`))
  each(s, '_element_width', (v, m, dev) => {
    if (v === 'initial') {
      const w = size(s[`_element_custom_width${dev}`])
      if (w) sheet.add(m, P, `width:var( --container-widget-width, ${w} );max-width:${w};--container-widget-width:${w};--container-widget-flex-grow:0`)
    } else if (v === 'auto') sheet.add(m, P, 'width:auto;max-width:auto')
    else if (v === 'inherit') sheet.add(m, P, 'width:100%;max-width:100%')
  })
  if (s._border_border) sheet.add('', P, `border-style:${s._border_border}`)
  each(s, '_border_width', (v, m) => dims(v) && sheet.add(m, P, `border-width:${dims(v)!.join(' ')}`))
  const bc = color(s, '_border_color')
  if (bc) sheet.add('', P, `border-color:${bc}`)
  each(s, '_border_radius', (v, m) => dims(v) && sheet.add(m, P, `border-radius:${dims(v)!.join(' ')}`))
  background(sheet, s, P, P, '_background')

  switch (n.widgetType) {
    case 'heading': {
      const T = `${P} .elementor-heading-title`
      each(s, 'align', (v, m) => sheet.add(m, P, `text-align:${v}`))
      typography(sheet, s, 'typography', T)
      const c = color(s, 'title_color')
      if (c) sheet.add('', T, `color:${c}`)
      break
    }
    case 'image':
      each(s, 'align', (v, m) => sheet.add(m, P, `text-align:${v}`))
      each(s, 'width', (v, m) => size(v) && sheet.add(m, `${P} img`, `width:${size(v)}`))
      each(s, 'height', (v, m) => size(v) && sheet.add(m, `${P} img`, `height:${size(v)}`))
      each(s, 'object-fit', (v, m) => sheet.add(m, `${P} img`, `object-fit:${v}`))
      break
    case 'text-editor': {
      each(s, 'align', (v, m) => sheet.add(m, P, `text-align:${v}`))
      typography(sheet, s, 'typography', P)
      const c = color(s, 'text_color')
      if (c) sheet.add('', P, `color:${c}`)
      break
    }
    case 'lottie':
      each(s, 'width', (v, m) => size(v) && sheet.add(m, P, `--lottie-container-width:${size(v)}`))
      break
    case 'slides': {
      if (isSet(s.autoplay_speed)) sheet.add('', `${P} .swiper-slide`, `transition-duration:calc(${s.autoplay_speed}ms*1.2)`)
      each(s, 'slides_height', (v, m) => size(v) && sheet.add(m, `${P} .swiper-slide`, `height:${size(v)}`))
      each(s, 'content_max_width', (v, m) => size(v) && sheet.add(m, `${P} .swiper-slide-contents`, `max-width:${size(v)}`))
      each(s, 'slides_padding', (v, m) => dims(v) && sheet.add(m, `${P} .swiper-slide-inner`, `padding:${dims(v)!.join(' ')}`))
      sheet.add('', `${P} .swiper-slide-inner`, `text-align:${s.slides_text_align || 'center'}`)
      each(s, 'heading_spacing', (v, m) => size(v) && sheet.add(m, `${P} .swiper-slide-inner .elementor-slide-heading:not(:last-child)`, `margin-bottom:${size(v)}`))
      typography(sheet, s, 'heading_typography', `${P} .elementor-slide-heading`)
      typography(sheet, s, 'description_typography', `${P} .elementor-slide-description`)
      const hc = color(s, 'heading_color')
      if (hc) sheet.add('', `${P} .elementor-slide-heading`, `color:${hc}`)
      const dc = color(s, 'description_color')
      if (dc) sheet.add('', `${P} .elementor-slide-description`, `color:${dc}`)
      each(s, 'dots_size', (v, m) => size(v) && sheet.add(m, `${P} .swiper-pagination .swiper-pagination-bullet`, `height:${size(v)};width:${size(v)}`))
      const di = color(s, 'dots_color_inactive')
      if (di) sheet.add('', `${P} .swiper-pagination .swiper-pagination-bullet:not(.swiper-pagination-bullet-active)`, `background-color:${di};opacity:1`)
      const da = color(s, 'dots_color')
      if (da) sheet.add('', `${P} .swiper-pagination .swiper-pagination-bullet`, `background-color:${da}`)
      each(s, 'arrows_size', (v, m) => size(v) && sheet.add(m, `${P} .elementor-swiper-button`, `font-size:${size(v)}`))
      for (const sl of s.slides ?? []) {
        if (sl.background_color) sheet.add('', `${P} .elementor-repeater-item-${sl._id} .swiper-slide-bg`, `background-color:${sl.background_color}`)
        if (sl.background_image?.url) sheet.add('', `${P} .elementor-repeater-item-${sl._id} .swiper-slide-bg`, `background-image:url(${sl.background_image.url})`)
      }
      break
    }
    case 'nested-carousel':
      each(s, 'slides_to_show', (v, m) => sheet.add(m, P, `--e-n-carousel-swiper-slides-to-display:${v}`))
      if (!isSet(s.slides_to_show)) sheet.add('', P, '--e-n-carousel-swiper-slides-to-display:3')
      sheet.add('', P, `--e-n-carousel-swiper-slides-gap:${size(s.image_spacing_custom) ?? '10px'};--e-n-carousel-slide-height:auto;--e-n-carousel-slide-container-height:100%`)
      break
    case 'nested-tabs': {
      each(s, 'tabs_title_space_between', (v, m) => size(v) && sheet.add(m, P, `--n-tabs-title-gap:${size(v)}`))
      each(s, 'tabs_title_spacing', (v, m) => size(v) && sheet.add(m, P, `--n-tabs-gap:${size(v)}`))
      if (s.tabs_title_background_color_background === 'classic') {
        const c = color(s, 'tabs_title_background_color_color')
        if (c) sheet.add('', `${P} > .e-n-tabs > .e-n-tabs-heading > .e-n-tab-title[aria-selected="false"]:not( :hover )`, `background:${c}`)
      }
      const ac = color(s, 'tabs_title_background_color_active_color')
      if (ac) sheet.add('', `${P} > .e-n-tabs > .e-n-tabs-heading > .e-n-tab-title[aria-selected="true"]`, `background:${ac}`)
      if (isSet(s.tabs_title_transition_duration?.size)) sheet.add('', P, `--n-tabs-title-transition:${s.tabs_title_transition_duration.size}s`)
      typography(sheet, s, 'title_typography', `${P} > .e-n-tabs > .e-n-tabs-heading > :is( .e-n-tab-title > .e-n-tab-title-text, .e-n-tab-title )`)
      if (s.tabs_direction === 'inline-start' || s.tabs_direction === 'inline-end')
        sheet.add('', P, `--n-tabs-direction:${s.tabs_direction === 'inline-start' ? 'row' : 'row-reverse'};--n-tabs-heading-direction:column;--n-tabs-heading-width:240px;--n-tabs-title-width:initial`)
      break
    }
    case 'form': {
      each(s, 'column_gap', (v, m) => {
        const g = size(v)
        if (!g) return
        sheet.add(m, `${P} .elementor-field-group`, `padding-right:calc( ${g}/2 );padding-left:calc( ${g}/2 )`)
        sheet.add(m, `${P} .elementor-form-fields-wrapper`, `margin-left:calc( -${g}/2 );margin-right:calc( -${g}/2 )`)
      })
      each(s, 'row_gap', (v, m) => {
        const g = size(v)
        if (!g) return
        sheet.add(m, `${P} .elementor-field-group`, `margin-bottom:${g}`)
        sheet.add(m, `${P} .elementor-form-fields-wrapper`, `margin-bottom:-${g}`)
      })
      typography(sheet, s, 'label_typography', `${P} .elementor-field-group > label, ${P} .elementor-field-subgroup label`)
      typography(sheet, s, 'field_typography', `${P} .elementor-field-group .elementor-field, ${P} .elementor-field-subgroup label`)
      typography(sheet, s, 'html_typography', `${P} .elementor-field-type-html`)
      typography(sheet, s, 'button_typography', `${P} .elementor-button`)
      const lc = color(s, 'label_color')
      if (lc) sheet.add('', `${P} .elementor-field-group > label, ${P} .elementor-field-subgroup label`, `color:${lc}`)
      const tc = color(s, 'field_text_color')
      if (tc) sheet.add('', `${P} .elementor-field-group .elementor-field`, `color:${tc}`)
      const fb = color(s, 'field_background_color')
      if (fb) sheet.add('', `${P} .elementor-field-group .elementor-field:not(.elementor-select-wrapper)`, `background-color:${fb}`)
      const fbc = color(s, 'field_border_color')
      if (fbc) sheet.add('', `${P} .elementor-field-group .elementor-field:not(.elementor-select-wrapper)`, `border-color:${fbc}`)
      each(s, 'field_border_width', (v, m) => dims(v) && sheet.add(m, `${P} .elementor-field-group .elementor-field:not(.elementor-select-wrapper)`, `border-width:${dims(v)!.join(' ')}`))
      each(s, 'field_border_radius', (v, m) => dims(v) && sheet.add(m, `${P} .elementor-field-group .elementor-field:not(.elementor-select-wrapper)`, `border-radius:${dims(v)!.join(' ')}`))
      const BTN = `${P} .e-form__buttons__wrapper__button-next, ${P} .elementor-button[type="submit"]`
      const bb = color(s, 'button_background_color')
      if (bb) sheet.add('', BTN, `background-color:${bb}`)
      const bt = color(s, 'button_text_color')
      if (bt) sheet.add('', BTN, `color:${bt}`)
      const bh = color(s, 'button_background_hover_color')
      if (bh) sheet.add('', `${P} .e-form__buttons__wrapper__button-next:hover, ${P} .elementor-button[type="submit"]:hover`, `background-color:${bh}`)
      each(s, 'button_border_radius', (v, m) => dims(v) && sheet.add(m, `${P} .elementor-button`, `border-radius:${dims(v)!.join(' ')}`))
      each(s, 'button_text_padding', (v, m) => dims(v) && sheet.add(m, `${P} .elementor-button`, `padding:${dims(v)!.join(' ')}`))
      if (s.button_icon_align === 'right' || s.button_icon_align === 'row-reverse' || s.selected_button_icon?.value)
        sheet.add('', `${P} .elementor-button-content-wrapper`, `flex-direction:${s.button_icon_align === 'left' || s.button_icon_align === 'row' ? 'row' : 'row-reverse'}`)
      break
    }
  }
}

// ---------------------------------------------------------------- donors

/** Settings that only hold content (text, images, links, form handling): not part of the look. */
const CONTENT = /^(title|editor|html|shortcode|image|form_name|form_fields|button_text|email_.*|success_message|error_message|server_message|invalid_message|required_field_message|submit_actions|redirect_to|popup_action.*|form_metadata|slides|carousel_items|carousel_name|slides_name|tabs|_title|__dynamic__|link|source_json|custom_css|.*_fields_map|step_.*_label|_element_id)$/
const lookOf = (n: ElNode) =>
  JSON.stringify(
    Object.entries(n.settings ?? {})
      .filter(([k]) => !CONTENT.test(k))
      .sort(([a], [b]) => a.localeCompare(b)),
  )

type DonorEl = { donor: Donor; id: string }
/** Donor elements by element id and by look (type + style settings). */
function donorIndex(donors: Donor[]) {
  const map = new Map<string, DonorEl>()
  for (const donor of donors) {
    const walk = (ns: ElNode[]) =>
      ns.forEach((n) => {
        const type = n.widgetType ?? n.elType
        for (const key of [`id|${type}|${n.id}`, `look|${type}|${lookOf(n)}`]) if (!map.has(key)) map.set(key, { donor, id: n.id })
        walk(n.elements ?? [])
      })
    walk(donor.tree)
  }
  return map
}

/** The donor's rules for one element, renamed to the draft's popup and element. */
function lentRules(d: DonorEl, postId: number, id: string): string {
  const root = postcss.parse(d.donor.css)
  const re = new RegExp(`elementor-element-${d.id}(?![\\w-])`)
  const out: string[] = []
  root.walk((node) => {
    if (node.type !== 'rule') return
    const rule = node as Rule
    if (!re.test(rule.selector)) return
    const parent = rule.parent?.type === 'atrule' ? (rule.parent as AtRule) : null
    const sel = rule.selector.replace(new RegExp(`elementor-element-${d.id}(?![\\w-])`, 'g'), `elementor-element-${id}`).replace(new RegExp(`\\.elementor-${d.donor.postId}(?![\\w-])`, 'g'), `.elementor-${postId}`)
    const body = rule.nodes.map((x) => x.toString()).join(';')
    out.push(parent ? `@${parent.name}${parent.params}{${sel}{${body}}}` : `${sel}{${body}}`)
  })
  return out.join('')
}

// ---------------------------------------------------------------- entry

export function renderDraft(tree: ElNode[], o: DraftOptions): { html: string; css: string; lent: number; written: number } {
  const html = `<div data-elementor-type="popup" data-elementor-id="${o.postId}" class="elementor elementor-${o.postId} elementor-location-popup">${tree.map((n) => renderNode(n, true, o)).join('')}</div>`
  const index = donorIndex(o.donors)
  const sheet = new Sheet()
  const lent: string[] = []
  let written = 0
  const walk = (ns: ElNode[]) =>
    ns.forEach((n) => {
      const P = `.elementor-${o.postId} .elementor-element.elementor-element-${n.id}`
      const type = n.widgetType ?? n.elType
      const match = index.get(`id|${type}|${n.id}`) ?? index.get(`look|${type}|${lookOf(n)}`)
      if (match) {
        lent.push(lentRules(match, o.postId, n.id))
        customCss(sheet, n.settings ?? {}, P)
      } else {
        written++
        if (n.elType === 'container') containerCss(sheet, n.settings ?? {}, P)
        else widgetCss(sheet, n, P)
        customCss(sheet, n.settings ?? {}, P)
      }
      walk(n.elements ?? [])
    })
  walk(tree)
  return { html, css: lent.join('') + sheet.toString(), lent: lent.length, written }
}
