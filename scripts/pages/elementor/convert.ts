/**
 * Elementor page → CMS layout blocks (src/elementor/blocks.ts).
 *
 * Two sources per page, both read-only:
 *  - the page's Elementor data (_elementor_data: the element tree, from the WordPress snapshot), and
 *  - the page's rendered HTML on kanerika.com (exact classes, SVG icons, image sizes, the output of
 *    dynamic widgets), matched to the tree by element id.
 * Text, links, images, numbers and list items become editable fields; widgets whose output is
 * dynamic or plugin-made (post grids, shortcodes, sliders…) keep their rendered HTML ("static").
 * Every file a page uses is imported into Media; links to kanerika.com become relative paths.
 */
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import type { Payload } from 'payload'

import { wpGet } from '../../wp-import/wp'

/** A counter's number with Elementor's thousands separator ("2280", "," → "2,280"). */
const delimited = (n: string, d: string) => (d && /^\d{4,}$/.test(n) ? n.replace(/\B(?=(\d{3})+(?!\d))/g, d) : n)
/** The size WordPress printed on an image (e.g. its "large" size): drawn at it where no CSS sizes the image. */
const printedSize = (img: Element | null | undefined) => {
  const w = Number(img?.getAttribute('width'))
  const h = Number(img?.getAttribute('height'))
  return w && h ? { imgWidth: w, imgHeight: h } : {}
}


export type ElNode = {
  id: string
  elType: 'container' | 'widget' | 'section' | 'column'
  widgetType?: string
  isInner?: boolean
  settings?: Record<string, unknown>
  elements?: ElNode[]
}
type Json = Record<string, unknown>
type LexicalRoot = { root: Json }

const SITE_RE = /^https?:\/\/(www\.)?kanerika\.com/i
const UPLOAD_RE = /https?:(?:\\?\/){2}(?:www\.)?kanerika\.com(?:\\?\/)wp-content(?:\\?\/)uploads(?:\\?\/)[^"'\s)<>,]+?\.(?:png|jpe?g|gif|webp|svg|avif|mp4|webm|pdf|json)/gi
/** Widgets drawn from their editable fields; every other type keeps its rendered HTML. */
const FIELD_WIDGETS = new Set(['heading', 'text-editor', 'image', 'button', 'icon-box', 'image-box', 'icon-list', 'icon', 'counter', 'spacer', 'divider'])
const SHELL_WIDGETS = new Set(['nested-accordion', 'nested-tabs', 'nested-carousel', 'accordion', 'video'])
const PAUSE_MS = 3000

let lastGet = 0
const pause = async () => {
  const wait = lastGet + PAUSE_MS - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastGet = Date.now()
}

/** Inline HTML of a title / label with its source formatting whitespace collapsed (real breaks are <br>). */
const flat = (html: string | null | undefined) => (html ?? '').replace(/\s+/g, ' ').trim()

const objectId = () => [...Array(24)].map(() => Math.floor(Math.random() * 16).toString(16)).join('')
export const lexicalRoot = (children: Json[]): LexicalRoot => ({
  root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children },
})
const block = (blockType: string, fields: Json): Json => ({
  type: 'block',
  version: 2,
  format: '',
  fields: { id: objectId(), blockName: '', blockType, ...fields },
})

/** A page's media: one Media document per file URL (reused by file name), with its public address. */
export type MediaResolver = (url: string, alt?: string) => Promise<{ id: number; url: string } | null>

export type ConvertContext = {
  payload: Payload
  media: MediaResolver
  /** Classes some CSS rule of the page uses (to drop meaningless classes from text). */
  cssClasses: Set<string>
  /** Elementor template id → Reuse Template id (created on first use). */
  template: (tid: number, markup: Element | null) => Promise<number | null>
  warnings: string[]
  stats: Record<string, number>
}

/** Rendered element of an Elementor id. */
const byId = (scope: ParentNode, id: string) => scope.querySelector(`[data-id="${id}"]`)
const classesOf = (el: Element, id: string) =>
  [...el.classList].filter((c) => c !== 'elementor-element' && c !== `elementor-element-${id}` && c !== 'elementor-invisible' && !c.startsWith('cmplz-')).join(' ')

/** Same-site links → paths; uploads → their Media addresses. Works on HTML and escaped JSON. */
export async function localizeHtml(html: string, ctx: ConvertContext): Promise<string> {
  let out = html
    // The site's own fonts are already loaded by the site: drop their WordPress copies in <style>s.
    .replace(/@font-face\s*\{[^}]*font-family:\s*\\?["']?(Space Grotesk|Schibsted Grotesk)\\?["']?[^}]*\}/gi, '')
    // Site-relative uploads (url(/wp-content/…), src="/wp-content/…") are kanerika.com's: localized below.
    .replace(/(url\(\s*\\?["']?|(?:src|href)=\\?["'])\/wp-content\/uploads\//g, '$1https://kanerika.com/wp-content/uploads/')
  const urls = [...new Set(out.match(UPLOAD_RE) ?? [])]
  for (const raw of urls) {
    const url = raw.replace(/\\\//g, '/')
    const m = await ctx.media(url)
    if (!m) continue
    const replacement = raw.includes('\\/') ? m.url.replace(/\//g, '\\/') : m.url
    out = out.split(raw).join(replacement)
  }
  return out
    .replace(/(href=["'])https?:\/\/(www\.)?kanerika\.com(?=\/|["'])/gi, '$1')
    .replace(/(href=["'])(["'])/g, '$1/$2')
    .replace(/\s(srcset|sizes)=["'][^"']*["']/gi, '')
    .replace(/\belementor-invisible\b/g, '')
    // The site's tab scripts ("this.closest('.migrate_tab').querySelectorAll(…).forEach") also run
    // for boxes in the other tabs, where closest() is null and they throw: same result, no errors.
    .replace(/(\.closest\((['"])[^'"]+\2\))(\s*)\.querySelectorAll\(([^)]*)\)(\s*)\.forEach/g, '$1$3?.querySelectorAll($4)$5?.forEach')
}

const relLink = (href: string | null | undefined) => {
  if (!href) return ''
  const h = href.trim()
  if (/\/wp-content\/uploads\//.test(h)) return h
  return h.replace(SITE_RE, '') || '/'
}

/** Text-editor HTML: plain enough for the rich text editor (no formatting would be lost)? */
function simpleTextHtml(html: string, ctx: ConvertContext): string | null {
  const dom = new JSDOM(`<body>${html}</body>`).window.document
  const allowedTags = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'A', 'UL', 'OL', 'LI', 'H2', 'H3', 'H4', 'H5', 'H6', 'SPAN', 'SUP', 'SUB', 'BLOCKQUOTE'])
  let simple = true
  dom.body.querySelectorAll('*').forEach((el: Element) => {
    if (!allowedTags.has(el.tagName)) simple = false
    for (const attr of [...el.attributes]) {
      if (attr.name === 'class') {
        const kept = [...el.classList].filter((c) => ctx.cssClasses.has(c))
        if (kept.length) simple = false
        else el.removeAttribute('class')
      } else if (attr.name === 'href' || (el.tagName === 'A' && (attr.name === 'target' || attr.name === 'rel'))) {
        continue
      } else if (/^(dir|data-|id$|aria-)/.test(attr.name)) {
        el.removeAttribute(attr.name)
      } else simple = false
    }
    if (el.tagName === 'SPAN' && el.attributes.length === 0) el.replaceWith(...el.childNodes)
  })
  return simple ? dom.body.innerHTML : null
}

let editorConfig: Awaited<ReturnType<typeof editorConfigFactory.default>> | null = null

/** One Elementor element (and its children) → layout blocks. */
async function convertNode(node: ElNode, scope: ParentNode, ctx: ConvertContext): Promise<Json[]> {
  const el = byId(scope, node.id)
  if (!el) {
    // Not rendered on kanerika.com (hidden, empty, or a removed widget): nothing to show.
    ctx.stats.skipped = (ctx.stats.skipped ?? 0) + 1
    return []
  }
  if (node.elType === 'container') return [await convertContainer(node, el, ctx)]
  if (node.elType === 'section' || node.elType === 'column') {
    // Old Elementor sections / columns: kept as rendered.
    return [block('elWidget', { widgetType: 'static', elementId: node.id, classes: '', html: await localizeHtml(el.outerHTML, ctx), markup: { type: node.elType, raw: true } })]
  }
  return [await convertWidget(node, el, ctx)]
}

async function children(nodes: ElNode[] | undefined, scope: ParentNode, ctx: ConvertContext): Promise<LexicalRoot> {
  const out: Json[] = []
  for (const n of nodes ?? []) out.push(...(await convertNode(n, scope, ctx)))
  return lexicalRoot(out)
}

async function convertContainer(node: ElNode, el: Element, ctx: ConvertContext): Promise<Json> {
  ctx.stats.containers = (ctx.stats.containers ?? 0) + 1
  const tag = el.tagName.toLowerCase()
  const inner = [...el.children].find((c) => c.classList.contains('e-con-inner'))
  const ds = el.getAttribute('data-settings')
  let dataSettings: string | undefined
  if (ds) {
    try {
      const s = JSON.parse(ds) as Json
      // Entrance animations are left out (content shows at once; no animation script).
      for (const k of Object.keys(s)) if (/animation/.test(k)) delete s[k]
      dataSettings = Object.keys(s).length ? await localizeHtml(JSON.stringify(s), ctx) : undefined
    } catch {
      dataSettings = undefined
    }
  }
  return block('elContainer', {
    elementId: node.id,
    htmlId: el.getAttribute('id') || undefined,
    classes: classesOf(el, node.id),
    tag: ['div', 'section', 'header', 'footer', 'article', 'aside', 'nav', 'a'].includes(tag) ? tag : 'div',
    boxed: Boolean(inner),
    link: tag === 'a' ? relLink(el.getAttribute('href')) : undefined,
    dataSettings,
    content: await children(node.elements, inner ?? el, ctx),
  })
}

const innerOf = (el: Element) => {
  const wc = [...el.children].find((c) => c.classList.contains('elementor-widget-container'))
  return { body: wc ?? el, widgetContainer: Boolean(wc) }
}
const svgIn = (el: Element | null | undefined) => (el?.querySelector('svg') ? el.querySelector('svg')!.outerHTML : el?.querySelector('i') ? el.querySelector('i')!.outerHTML : '')

async function convertWidget(node: ElNode, el: Element, ctx: ConvertContext): Promise<Json> {
  const type = node.widgetType ?? 'unknown'
  ctx.stats[type] = (ctx.stats[type] ?? 0) + 1
  const { body, widgetContainer } = innerOf(el)
  const base: Json = { elementId: node.id, classes: classesOf(el, node.id), htmlId: el.getAttribute('id') || undefined }
  const ds = el.getAttribute('data-settings') || el.getAttribute('data-cmplz-elementor-settings')
  if (ds) {
    try {
      const s = JSON.parse(ds) as Json
      for (const k of Object.keys(s)) if (/animation/.test(k)) delete s[k]
      base.dataSettings = await localizeHtml(JSON.stringify(s), ctx)
    } catch {
      /* keep none */
    }
  }
  const markup: Json = widgetContainer ? { widgetContainer: true } : {}
  const linkOf = (a: Element | null | undefined) => (a ? { url: relLink(a.getAttribute('href')), newTab: a.getAttribute('target') === '_blank' } : {})

  if (type === 'template') {
    const tid = Number(node.settings?.template_id)
    const tplEl = body.querySelector('.elementor-template > [data-elementor-id]') ?? body.querySelector('[data-elementor-id]')
    const reuse = tid ? await ctx.template(tid, tplEl) : null
    if (reuse) return block('elWidget', { widgetType: 'template', ...base, template: reuse, markup: { ...markup, widgetContainer } })
    ctx.warnings.push(`template ${tid} not converted; kept as rendered`)
  }

  if (FIELD_WIDGETS.has(type)) {
    switch (type) {
      case 'heading': {
        const t = body.querySelector('.elementor-heading-title') ?? body.firstElementChild
        // Elementor's "Link" setting wraps the whole title in one link; links written inside the
        // title text (some of it outside any link) stay part of the title's own markup.
        const first = t?.querySelector('a')
        const whole = first && first.textContent?.trim() === t?.textContent?.trim() && t?.querySelectorAll('a').length === 1
        const a = whole ? first : null
        return block('elWidget', {
          widgetType: 'heading',
          ...base,
          title: a ? flat(a.innerHTML) : flat(await localizeHtml(t?.innerHTML ?? '', ctx)),
          titleTag: t?.tagName.toLowerCase(),
          ...linkOf(a),
          markup: { ...markup, titleClass: t?.getAttribute('class') ?? undefined },
        })
      }
      case 'text-editor': {
        const html = await localizeHtml(body.innerHTML.trim(), ctx)
        const simple = simpleTextHtml(html, ctx)
        if (simple !== null) {
          editorConfig ??= await editorConfigFactory.default({ config: ctx.payload.config })
          const lexical = convertHTMLToLexical({ editorConfig, html: simple, JSDOM })
          // Text written straight into the widget, without a paragraph around it (the editor adds
          // one, with its margin): drawn without it, as on kanerika.com.
          const top = new JSDOM(`<body>${simple}</body>`).window.document.body
          const inline = ![...top.children].some((c: Element) => /^(P|UL|OL|H[1-6]|BLOCKQUOTE|DIV)$/.test(c.tagName)) && Boolean(top.textContent?.trim())
          return block('elWidget', { widgetType: 'text-editor', ...base, body: lexical, markup: inline ? { ...markup, inline: true } : markup })
        }
        ctx.stats['text-as-html'] = (ctx.stats['text-as-html'] ?? 0) + 1
        return block('elWidget', { widgetType: 'text-editor', ...base, html, markup })
      }
      case 'image': {
        const img = body.querySelector('img')
        const a = body.querySelector('a')
        const src = img?.getAttribute('data-src') || img?.getAttribute('src') || ''
        const m = src && !src.startsWith('data:') ? await ctx.media(src, img?.getAttribute('alt') ?? '') : null
        if (!m && src) ctx.warnings.push(`image not imported: ${src}`)
        return block('elWidget', {
          widgetType: 'image',
          ...base,
          image: m?.id,
          ...linkOf(a),
          markup: { ...markup, imgClass: img?.getAttribute('class') ?? undefined, eager: img?.getAttribute('fetchpriority') === 'high', caption: body.querySelector('figcaption')?.textContent?.trim() || undefined, ...printedSize(img) },
        })
      }
      case 'button': {
        const a = body.querySelector('a.elementor-button, .elementor-button')
        const icon = body.querySelector('.elementor-button-icon')
        const text = body.querySelector('.elementor-button-text')
        const iconAfter = Boolean(icon && text && text.compareDocumentPosition(icon) & 4)
        // Some buttons (/partners/ "Learn About Our … Partnership") have an EMPTY icon span that the
        // page's CSS draws the arrow on: no SVG to keep, so the span itself is remembered.
        const emptyIcon = Boolean(icon && !icon.querySelector('svg, i, img') && !icon.textContent?.trim())
        return block('elWidget', {
          widgetType: 'button',
          ...base,
          title: flat(text?.innerHTML),
          ...(a?.getAttribute('href') ? linkOf(a) : {}),
          icon: icon ? svgIn(icon) : undefined,
          markup: { ...markup, aClass: a?.getAttribute('class') ?? undefined, iconAfter, aria: a?.getAttribute('aria-label')?.trim() || undefined, emptyIcon: emptyIcon || undefined },
        })
      }
      case 'icon-box':
      case 'image-box': {
        // The icon's class when kanerika.com adds more than "elementor-icon" (its hover animation).
        const iconClassOf = (iconEl: Element | null) => { const c = iconEl?.getAttribute('class')?.trim().replace(/\s+/g, ' '); return c && c !== 'elementor-icon' ? c : undefined }
        const p = type === 'icon-box' ? 'elementor-icon-box' : 'elementor-image-box'
        const titleEl = body.querySelector(`.${p}-title`)
        const titleLink = titleEl?.querySelector('a')
        const iconWrap = body.querySelector(`.${p}-icon .elementor-icon, .${p}-icon`)
        const img = body.querySelector(`.${p}-img img`)
        const imgLink = body.querySelector(`.${p}-img a`)
        const src = img?.getAttribute('data-src') || img?.getAttribute('src') || ''
        const m = src ? await ctx.media(src, img?.getAttribute('alt') ?? '') : null
        const titleInner = (titleLink ?? titleEl)
        return block('elWidget', {
          widgetType: type,
          ...base,
          title: titleInner ? flat((titleInner.querySelector('span:only-child') ?? titleInner).innerHTML) : '',
          titleTag: titleEl?.tagName.toLowerCase(),
          description: flat(body.querySelector(`.${p}-description`)?.innerHTML),
          ...linkOf(titleLink ?? imgLink ?? body.querySelector(`.${p}-icon a`)),
          icon: type === 'icon-box' ? svgIn(iconWrap) || undefined : undefined,
          image: m?.id,
          markup: { ...markup, imgClass: img?.getAttribute('class') ?? undefined, iconLinked: Boolean(body.querySelector(`.${p}-icon a`)), iconAria: body.querySelector(`.${p}-icon a`)?.getAttribute('aria-label')?.trim() || undefined, iconClass: iconClassOf(body.querySelector(`.${p}-icon .elementor-icon`)) },
        })
      }
      case 'icon-list': {
        const ul = body.querySelector('ul')
        const items = [...body.querySelectorAll('li.elementor-icon-list-item')].map((li) => {
          const a = li.querySelector('a')
          return {
            id: objectId(),
            label: flat(li.querySelector('.elementor-icon-list-text')?.innerHTML),
            url: a ? relLink(a.getAttribute('href')) : undefined,
            icon: svgIn(li.querySelector('.elementor-icon-list-icon')) || undefined,
          }
        })
        return block('elWidget', { widgetType: 'icon-list', ...base, items, markup: { ...markup, inline: Boolean(ul?.classList.contains('elementor-inline-items')) } })
      }
      case 'icon': {
        const a = body.querySelector('a.elementor-icon')
        const iconEl = body.querySelector('.elementor-icon')
        // Its class carries the hover animation (e.g. elementor-animation-bounce-in).
        const aClass = iconEl?.getAttribute('class') || undefined
        return block('elWidget', { widgetType: 'icon', ...base, icon: svgIn(iconEl), ...linkOf(a), markup: aClass && aClass !== 'elementor-icon' ? { ...markup, aClass } : markup })
      }
      case 'counter': {
        const title = body.querySelector('.elementor-counter-title')
        const num = body.querySelector('.elementor-counter-number')
        const wrap = body.querySelector('.elementor-counter-number-wrapper')
        return block('elWidget', {
          widgetType: 'counter',
          ...base,
          title: flat(title?.innerHTML),
          titleTag: title?.tagName.toLowerCase(),
          // Elementor writes the space between number and word into the prefix / suffix (" Hours").
          prefix: (body.querySelector('.elementor-counter-number-prefix')?.textContent ?? '').replace(/\s+/g, ' ').trimStart(),
          // The thousands separator (data-delimiter) is part of what visitors see: "2,280".
          number: delimited(num?.getAttribute('data-to-value') ?? num?.textContent?.trim() ?? '', num?.getAttribute('data-delimiter') ?? ''),
          suffix: (body.querySelector('.elementor-counter-number-suffix')?.textContent ?? '').replace(/\s+/g, ' ').trimEnd(),
          markup: { ...markup, titleAfter: Boolean(title && wrap && wrap.compareDocumentPosition(title) & 4) },
        })
      }
      case 'spacer':
        return block('elWidget', { widgetType: 'spacer', ...base, markup })
      case 'divider': {
        const simple = body.querySelectorAll('*').length <= 2
        return block('elWidget', { widgetType: 'divider', ...base, html: simple ? undefined : await localizeHtml(body.innerHTML.trim(), ctx), markup })
      }
    }
  }

  if (SHELL_WIDGETS.has(type)) return convertShell(type, node, body, base, markup, ctx)

  // Everything else (post grids, shortcodes, forms, sliders, breadcrumbs…): as rendered.
  ctx.stats.static = (ctx.stats.static ?? 0) + 1
  const html = await localizeHtml(body.innerHTML.trim(), ctx)
  if (type === 'form') return block('elWidget', { widgetType: 'form', ...base, html, markup: { ...markup, type } })
  if (type === 'html') return block('elWidget', { widgetType: 'html', ...base, html, markup: { ...markup, type } })
  if (type === 'breadcrumbs') return block('elWidget', { widgetType: 'breadcrumbs', ...base, html, markup: { ...markup, type } })
  if (type === 'image-carousel') return block('elWidget', { widgetType: 'image-carousel', ...base, html, markup: { ...markup, type } })
  return block('elWidget', { widgetType: 'static', ...base, html, markup: { ...markup, type } })
}

/**
 * Tabs / accordions / carousels / video: their rendered HTML becomes a shell; titles become
 * <!--kc:title:i--> and each panel's content <!--kc:panel:i-->, with the panel content converted
 * (from the Elementor tree) into editable blocks.
 */
async function convertShell(type: string, node: ElNode, body: Element, base: Json, markup: Json, ctx: ConvertContext): Promise<Json> {
  const shellDom = new JSDOM(`<body>${body.innerHTML}</body>`).window.document
  const items: Json[] = []
  const kids = node.elements ?? []

  if (type === 'nested-accordion' || type === 'nested-tabs') {
    const titleSel = type === 'nested-accordion' ? '.e-n-accordion-item-title-text' : '.e-n-tab-title-text'
    const titles = [...shellDom.querySelectorAll(titleSel)]
    for (let i = 0; i < kids.length; i++) {
      const panel = shellDom.querySelector(`[data-id="${kids[i].id}"]`)
      const live = byId(body, kids[i].id)
      if (!panel || !live) continue
      items.push({
        id: objectId(),
        // The title's own markup (a heading + description, icons…), not just its text.
        label: titles[i] ? await localizeHtml(flat(titles[i].innerHTML), ctx) : '',
        content: await children(kids[i].elements, [...live.children].find((c) => c.classList.contains('e-con-inner')) ?? live, ctx),
      })
      const holder = [...panel.children].find((c) => c.classList.contains('e-con-inner')) ?? panel
      holder.innerHTML = `<!--kc:panel:${items.length - 1}-->`
      if (titles[i]) titles[i].innerHTML = `<!--kc:title:${items.length - 1}-->`
    }
  } else if (type === 'nested-carousel') {
    const slides = [...shellDom.querySelectorAll('.swiper-slide')]
    for (let i = 0; i < kids.length; i++) {
      const live = byId(body, kids[i].id)
      const slide = slides.find((s) => s.querySelector(`[data-id="${kids[i].id}"]`))
      if (!live || !slide) continue
      items.push({ id: objectId(), label: `Slide ${i + 1}`, content: lexicalRoot(await convertNode(kids[i], body, ctx)) })
      slide.innerHTML = `<!--kc:panel:${items.length - 1}-->`
    }
  } else if (type === 'accordion') {
    const accTitles = [...shellDom.querySelectorAll('.elementor-accordion-title, .elementor-tab-title a')]
    for (let i = 0; i < accTitles.length; i++) {
      items.push({ id: objectId(), label: await localizeHtml(flat(accTitles[i].innerHTML), ctx) })
      accTitles[i].innerHTML = `<!--kc:title:${i}-->`
    }
  }
  let shell = await localizeHtml(shellDom.body.innerHTML, ctx)
  const extra: Json = {}
  if (type === 'video') {
    try {
      const s = JSON.parse(String(base.dataSettings ?? '{}')) as { youtube_url?: string }
      extra.url = s.youtube_url
    } catch {
      /* none */
    }
  }
  shell = shell.replace(/<!--kc:title:(\d+)-->/g, '<!--kc:title:$1-->')
  return block('elWidget', { widgetType: type, ...base, ...extra, items, markup: { ...markup, shell } })
}

/** Converts a page's (or template's) whole element tree. `scope`: its rendered HTML. */
export async function convertTree(tree: ElNode[], scope: ParentNode, ctx: ConvertContext): Promise<LexicalRoot> {
  return children(tree, scope, ctx)
}

/** An Elementor library template (read-only, cached). */
export async function elementorTemplate(tid: number): Promise<{ id: number; title: string; data: ElNode[] } | null> {
  const file = path.resolve(`wp-exports/elementor-templates/tpl-${tid}.json`)
  if (!fs.existsSync(file)) {
    await pause()
    const res = await wpGet<{ id: number; title: { raw?: string; rendered?: string }; meta?: { _elementor_data?: string } }>(
      `/wp-json/wp/v2/elementor_library/${tid}?context=edit`,
    ).catch(() => null)
    if (!res) return null
    fs.writeFileSync(file, JSON.stringify(res.body))
  }
  const t = JSON.parse(fs.readFileSync(file, 'utf8')) as { id: number; title: { raw?: string; rendered?: string }; meta?: { _elementor_data?: string | ElNode[] } }
  const raw = t.meta?._elementor_data
  const data = typeof raw === 'string' ? (JSON.parse(raw || '[]') as ElNode[]) : (raw ?? [])
  return { id: t.id, title: t.title.raw || t.title.rendered || `Template ${tid}`, data }
}
