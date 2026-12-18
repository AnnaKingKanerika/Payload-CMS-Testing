'use client'

import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'

import { BookingCalendar } from '@/blocks/booking/BookingCalendar'
import { voiceInput } from '@/elementor/voiceInput'
import { formHeaders } from '@/lib/forms/recaptchaClient'
import { addConsentBoxes, addTraps, guardAjaxPosts, trapFilled } from '@/lib/forms/ajaxGuard'

/** What keyboard focus can land on (used to keep carousel copies out of the Tab order). */
const FOCUSABLE = 'a[href], button, input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])'

/**
 * What Elementor's JavaScript did on kanerika.com, for the migrated layouts, in a few KB instead of
 * jQuery + Elementor + Swiper: tabs, accordions, carousels (same slides per view, gap, autoplay,
 * arrows and dots as the widget's settings), sticky containers, click-to-load YouTube videos and form submits
 * (saved in Payload Form → Submissions under the form's name).
 */
export function ElementorInteractions() {
  useEffect(() => {
    // Every Elementor part of the page (a page is split around the site's shared sections).
    const roots = [...document.querySelectorAll<HTMLElement>('.kc-el')]
    if (!roots.length) return
    const cleanups = roots.map((root) => enhanceElementor(root))
    // Spam checks for the migrated calculators' posts, before their scripts run (src/lib/forms/ajaxGuard.ts).
    roots.forEach((root) => {
      addTraps(root)
      addConsentBoxes(root)
    })
    guardAjaxPosts()
    // Scripts run in page order, part after part.
    void (async () => {
      for (const root of roots) await runScripts(root)
    })()
    return () => cleanups.forEach((c) => c())
  }, [])
  return null
}

/**
 * Elementor's widgets inside one part of a page (or a popup's content): tabs, accordions, carousels,
 * videos, forms, the booking calendar. Returns what undoes it.
 */
export function enhanceElementor(root: HTMLElement): () => void {
  const cleanups: (() => void)[] = []
  root.querySelectorAll<HTMLElement>('.elementor-widget-n-tabs').forEach((w) => cleanups.push(tabs(w)))
  root.querySelectorAll<HTMLElement>('.elementor-widget-tabs').forEach((w) => cleanups.push(classicTabs(w)))
  root.querySelectorAll<HTMLElement>('.elementor-widget-n-accordion').forEach((w) => cleanups.push(nestedAccordion(w)))
  root.querySelectorAll<HTMLElement>('.elementor-widget-accordion, .elementor-widget-toggle').forEach((w) => cleanups.push(classicAccordion(w)))
  root.querySelectorAll<HTMLElement>('.accordion-section.local_pages').forEach((s) => cleanups.push(faqPages(s)))
  // Before the carousels, so their loop copies copy the names.
  nameIconLinks(root)
  root.querySelectorAll<HTMLElement>('.elementor-widget-n-carousel, .elementor-widget-image-carousel, .elementor-widget-testimonial-carousel').forEach((w) => cleanups.push(carousel(w)))
  cleanups.push(deferredVideos(root))
  root.querySelectorAll<HTMLElement>('.elementor-widget-video').forEach((w) => cleanups.push(video(w)))
  cleanups.push(lightboxLinks(root))
  root.querySelectorAll<HTMLElement>('.elementor-widget-lottie').forEach((w) => cleanups.push(lottie(w)))
  root.querySelectorAll<HTMLFormElement>('form.elementor-form').forEach((f) => cleanups.push(form(f)))
  root.querySelectorAll<HTMLTextAreaElement>('form.elementor-form textarea').forEach((t) => cleanups.push(voiceInput(t)))
  root.querySelectorAll<HTMLElement>('[data-settings*="sticky"]').forEach((el) => cleanups.push(sticky(el)))
  // Marquees from the page's own CSS (an animation named "…marquee…", whatever the element's class)
  // stand still for visitors who ask for less motion; styles.css covers those with a "marquee" class.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.getAnimations({ subtree: true }).forEach((a) => {
      if (a instanceof CSSAnimation && /marquee/i.test(a.animationName)) a.pause()
    })
  }
  // The booking calendar shortcode (render.ts bookingMounts): the site's BookingCalendar, wherever it sits.
  root.querySelectorAll<HTMLElement>('.kb-booking-mount').forEach((m) => {
    const el = m as HTMLElement & { _kcRoot?: ReturnType<typeof createRoot> }
    if (!el._kcRoot) {
      el._kcRoot = createRoot(el)
      el._kcRoot.render(<BookingCalendar height={Number(el.dataset.height) || 700} />)
    }
    // Unmounted once the page is left (not on React's development re-run of this effect).
    cleanups.push(() =>
      setTimeout(() => {
        if (!el.isConnected && el._kcRoot) (el._kcRoot.unmount(), (el._kcRoot = undefined))
      }),
    )
  })
  return () => cleanups.forEach((c) => c())
}

/**
 * Links with nothing to read (arrow buttons, icon-only links on cards): named after the nearest heading
 * around them, else the last part of their address, so screen readers say where they go. A name the
 * page already gives (text, aria-label, an image's alt, a title) is kept.
 */
function nameIconLinks(root: HTMLElement) {
  root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
    if (a.textContent?.trim() || a.getAttribute('aria-label')?.trim() || a.hasAttribute('aria-labelledby') || a.title?.trim()) return
    if (a.querySelector('img[alt]:not([alt=""]), [aria-label]:not([aria-label=""]), svg title')) return
    const href = a.getAttribute('href') ?? ''
    if (!href || href.startsWith('#') || href.includes('elementor-action')) return
    let title = ''
    for (let el = a.parentElement; el && !title && el !== root.parentElement; el = el.parentElement) {
      title = el.querySelector('h1, h2, h3, h4, h5, h6')?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    }
    let fromPath = a.pathname.replace(/\/$/, '').split('/').pop() ?? ''
    try {
      fromPath = decodeURIComponent(fromPath)
    } catch {}
    fromPath = fromPath.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_]+/g, ' ').trim()
    const name = title || (fromPath ? fromPath[0].toUpperCase() + fromPath.slice(1) : '')
    if (name) a.setAttribute('aria-label', name.slice(0, 80))
  })
}

const settingsOf = (el: HTMLElement): Record<string, unknown> => {
  try {
    return JSON.parse(el.dataset.settings || el.getAttribute('data-cmplz-elementor-settings') || '{}')
  } catch {
    return {}
  }
}

/** kanerika.com's Elementor breakpoints (max widths), smallest first; wider than all is "desktop". */
const DEVICES: [string, number][] = [
  ['mobile', 767],
  ['tablet', 1024],
  ['tablet_extra', 1200],
  ['laptop', 1366],
]
const deviceOf = (width: number) => DEVICES.find(([, max]) => width <= max)?.[0] ?? 'desktop'
/** A device's value inherits from the next wider device's, as in Elementor (mobile ← tablet ← … ← desktop). */
const CASCADE = ['desktop', 'laptop', 'tablet_extra', 'tablet', 'mobile']

/**
 * Elementor pins a sticky element with position: fixed / absolute. An element whose height is a
 * percentage (About Us timeline "20": `.history-sliders{height:100%}`) then grows to its whole column
 * and never visibly moves: it stays beside the years box, which scrolls on its own. CSS sticky keeps
 * it at its text's height and lets it slide away, so such an element is left in place.
 */
function naturalHeight(el: HTMLElement) {
  const before = el.style.position
  el.style.position = 'absolute'
  const h = el.getBoundingClientRect().height
  el.style.position = before
  return h
}
function fillsParent(el: HTMLElement) {
  const parent = el.parentElement
  if (!parent) return false
  const ph = parent.getBoundingClientRect().height
  return ph > 0 && naturalHeight(el) >= ph - 1
}

/**
 * A sticky column in a row is stretched to the row's height, so CSS sticky has no room to move
 * (AI Strategy ROI Calculator: the heading beside the step cards scrolled away). Elementor's pinned
 * copy has its text's height, so the column keeps that height here too.
 */
function unstretch(el: HTMLElement) {
  const parent = el.parentElement
  if (!parent || !/flex/.test(getComputedStyle(parent).display)) return
  if (el.getBoundingClientRect().height > naturalHeight(el) + 1) el.style.alignSelf = 'flex-start'
}

/**
 * Elementor Pro's "Sticky" (Motion Effects) on a container or widget: it stays pinned at its offset
 * while its parent scrolls past (e.g. a section's heading column beside a list of step cards, or the
 * step cards stacking on mobile). Done with CSS position: sticky, on the devices it is set for.
 */
function sticky(el: HTMLElement) {
  const s = settingsOf(el)
  const side = s.sticky
  if (side !== 'top' && side !== 'bottom') return () => {}
  const on = Array.isArray(s.sticky_on) ? (s.sticky_on as string[]) : ['desktop', 'laptop', 'tablet_extra', 'tablet', 'mobile']
  const offsetFor = (device: string) => {
    let value = 0
    for (const d of CASCADE) {
      const v = s[d === 'desktop' ? 'sticky_offset' : `sticky_offset_${d}`]
      if (v !== undefined && v !== null && v !== '') value = num(v, value)
      if (d === device) break
    }
    return value
  }
  const apply = () => {
    const device = deviceOf(window.innerWidth)
    el.style.alignSelf = ''
    if (on.includes(device) && !fillsParent(el)) {
      el.style.position = 'sticky'
      el.style[side] = `${offsetFor(device)}px`
      unstretch(el)
    } else {
      el.style.position = ''
      el.style[side] = ''
    }
  }
  apply()
  window.addEventListener('resize', apply)
  return () => {
    window.removeEventListener('resize', apply)
    el.style.position = ''
    el.style[side] = ''
    el.style.alignSelf = ''
  }
}

/**
 * The content's own scripts (made inert by src/elementor/render.ts): each runs once, in page order;
 * an external one (src) is waited for before the next, so inline code using it finds it loaded.
 */
export async function runScripts(root: Element) {
  const scripts = [...root.querySelectorAll<HTMLScriptElement>('script[type="text/kc-script"]')].filter((s) => !s.dataset.kcRan)
  if (!scripts.length) return
  // Claimed at once: a second call (React runs effects twice in development) must not run any of them early.
  scripts.forEach((s) => (s.dataset.kcRan = '1'))
  // Those events are long past: a script waiting for them gets called right away (Rocket Loader replayed them too).
  const late = (target: Document | Window, events: string[]) => {
    const original = target.addEventListener.bind(target)
    target.addEventListener = ((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
      if (events.includes(type)) {
        const fn = typeof listener === 'function' ? listener : () => listener.handleEvent(new Event(type))
        return void setTimeout(() => (fn as (e: Event) => void).call(target, new Event(type)), 0)
      }
      return original(type, listener, options)
    }) as typeof target.addEventListener
    return () => (target.addEventListener = original)
  }
  const restore = [late(document, ['DOMContentLoaded']), late(window, ['DOMContentLoaded', 'load'])]
  try {
    await runEach(scripts)
  } finally {
    restore.forEach((r) => r())
  }
}

async function runEach(scripts: HTMLScriptElement[]) {
  for (const old of scripts) {
    const s = document.createElement('script')
    for (const a of [...old.attributes]) if (!['type', 'data-kc-ran', 'data-kc-module'].includes(a.name)) s.setAttribute(a.name, a.value)
    if (old.dataset.kcModule) s.type = 'module'
    if (old.src) {
      s.async = false
      await new Promise<void>((done) => {
        s.onload = s.onerror = () => done()
        old.replaceWith(s)
      })
    } else {
      s.text = old.text
      try {
        old.replaceWith(s)
      } catch {
        /* a broken site script must not stop the others */
      }
    }
  }
}

/**
 * Lazy images inside a panel that was hidden (tabs, accordions) are not always fetched when the panel
 * appears: load them now.
 */
function loadImages(el: Element) {
  el.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
    img.loading = 'eager'
    // Re-set the address so a browser that skipped it fetches it.
    if (!img.complete || img.naturalWidth === 0) img.src = img.src
  })
}

function tabs(w: HTMLElement) {
  // Only this widget's own titles and panels (a panel can hold another tabs widget).
  const own = <T extends HTMLElement>(el: T) => el.closest('.elementor-widget-n-tabs') === w
  const titles = [...w.querySelectorAll<HTMLElement>('.e-n-tabs-heading > .e-n-tab-title')].filter(own)
  const panels = [...w.querySelectorAll<HTMLElement>('.e-n-tabs-content > [role="tabpanel"], .e-n-tabs-content > .e-con')].filter(own)
  // Elementor's CSS shows the first panel until its script marks the tabs as running ("e-activated").
  const box = [...w.querySelectorAll<HTMLElement>('.e-n-tabs')].find(own)
  box?.classList.add('e-activated')
  const show = (i: number) => {
    titles.forEach((t, j) => {
      t.setAttribute('aria-selected', String(i === j))
      t.tabIndex = i === j ? 0 : -1
    })
    panels.forEach((p, j) => p.classList.toggle('e-active', i === j))
    if (panels[i]) loadImages(panels[i])
  }
  const start = Math.max(0, titles.findIndex((t) => t.getAttribute('aria-selected') === 'true'))
  show(start)
  // Elementor's "Horizontal Scroll" (per device): when the titles overflow their row, Elementor's script
  // aligns them to the start, so the row scrolls from the first title. A centred row that overflows
  // cuts titles off on the left, where they can never be scrolled to (/csr/ on phones).
  const s = settingsOf(w)
  const heading = [...w.querySelectorAll<HTMLElement>('.e-n-tabs-heading')].find(own)
  const align = () => {
    if (!heading) return
    const device = deviceOf(window.innerWidth)
    let scroll = 'disable'
    for (const d of CASCADE) {
      const v = s[d === 'desktop' ? 'horizontal_scroll' : `horizontal_scroll_${d}`]
      if (typeof v === 'string' && v) scroll = v
      if (d === device) break
    }
    heading.style.removeProperty('--n-tabs-heading-justify-content')
    const wide = [...heading.children].reduce((sum, c) => sum + c.getBoundingClientRect().width, 0) > heading.clientWidth
    if (scroll === 'enable' && wide) {
      heading.style.setProperty('--n-tabs-heading-justify-content', 'start')
      heading.scrollLeft = 0
    }
  }
  align()
  window.addEventListener('resize', align)
  // On each title, as Elementor binds them: a site script that switches tabs itself (About Us leader
  // quotes, every 4 s) clicks the title with an event that does not bubble.
  const handlers = titles.map((t, i) => {
    const on = () => show(i)
    t.addEventListener('click', on)
    return on
  })
  // Keyboard, as Elementor's own tabs script: only the selected title is in the Tab order (tabIndex 0,
  // the others -1), so the arrow keys, Home and End move between titles; Enter and Space select one
  // (the titles are buttons, so that is a click).
  const onKey = (e: KeyboardEvent) => {
    const i = titles.indexOf(e.currentTarget as HTMLElement)
    const last = titles.length - 1
    const next = i === last ? 0 : i + 1
    const prev = i === 0 ? last : i - 1
    const n = ({ ArrowRight: next, ArrowDown: next, ArrowLeft: prev, ArrowUp: prev, Home: 0, End: last } as Record<string, number>)[e.key]
    if (n === undefined) return
    e.preventDefault()
    titles[n].focus()
  }
  titles.forEach((t) => t.addEventListener('keydown', onKey))
  return () => {
    window.removeEventListener('resize', align)
    titles.forEach((t, i) => {
      t.removeEventListener('click', handlers[i])
      t.removeEventListener('keydown', onKey)
    })
  }
}

/**
 * Elementor's classic Tabs widget ("tabs"): one title per tab in the desktop row and again above each
 * panel for phones, both with the same data-tab. Elementor's CSS hides every panel and the saved HTML
 * marks them hidden, so without this only the titles show (/product/klarity360-automated-data-validation/).
 */
function classicTabs(w: HTMLElement) {
  // Only this widget's own titles and panels (a panel can hold another tabs widget).
  const own = <T extends HTMLElement>(el: T) => el.closest('.elementor-widget-tabs') === w
  const titles = [...w.querySelectorAll<HTMLElement>('.elementor-tab-title[data-tab]')].filter(own)
  const panels = [...w.querySelectorAll<HTMLElement>('.elementor-tab-content[data-tab]')].filter(own)
  const keys = [...new Set(titles.map((t) => t.dataset.tab!))]
  if (!keys.length) return () => {}
  const show = (key: string) => {
    titles.forEach((t) => {
      const on = t.dataset.tab === key
      t.classList.toggle('elementor-active', on)
      t.setAttribute('aria-selected', String(on))
      t.setAttribute('aria-expanded', String(on))
      t.tabIndex = on ? 0 : -1
    })
    panels.forEach((p) => {
      const on = p.dataset.tab === key
      p.classList.toggle('elementor-active', on)
      p.hidden = !on
      // Elementor's CSS hides every panel; its script shows the active one with an inline display.
      p.style.display = on ? 'block' : ''
      if (on) loadImages(p)
    })
  }
  show(keys[0])
  const onClick = (e: Event) => {
    const title = (e.target as HTMLElement).closest<HTMLElement>('.elementor-tab-title[data-tab]')
    if (title && own(title)) show(title.dataset.tab!)
  }
  w.addEventListener('click', onClick)
  // Keyboard, as Elementor's own tabs script: only the selected title is in the Tab order, the arrow keys,
  // Home and End move between the titles of the same row (desktop or phone), Enter and Space select one
  // (the titles are divs, not buttons).
  const onKey = (e: KeyboardEvent) => {
    const title = e.target as HTMLElement
    if (!title.matches?.('.elementor-tab-title[data-tab]') || !own(title)) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      show(title.dataset.tab!)
      return
    }
    const row = titles.filter((t) => t.parentElement === title.parentElement)
    const i = row.indexOf(title)
    const last = row.length - 1
    const next = i === last ? 0 : i + 1
    const prev = i === 0 ? last : i - 1
    const n = ({ ArrowRight: next, ArrowDown: next, ArrowLeft: prev, ArrowUp: prev, Home: 0, End: last } as Record<string, number>)[e.key]
    if (n === undefined) return
    e.preventDefault()
    row[n].focus()
  }
  w.addEventListener('keydown', onKey)
  return () => {
    w.removeEventListener('click', onClick)
    w.removeEventListener('keydown', onKey)
  }
}

function nestedAccordion(w: HTMLElement) {
  const s = settingsOf(w)
  const items = [...w.querySelectorAll<HTMLDetailsElement>(':scope details.e-n-accordion-item')]
  const onToggle = (e: Event) => {
    const d = e.target as HTMLDetailsElement
    d.querySelector('summary')?.setAttribute('aria-expanded', String(d.open))
    if (d.open) loadImages(d)
    if (d.open && s.max_items_expended !== 'multiple') items.forEach((o) => o !== d && (o.open = false))
  }
  items.forEach((d) => d.addEventListener('toggle', onToggle))
  // Keyboard: Elementor prints tabindex="-1" on every question but the first and moves focus with its
  // own script. Here every question is in the Tab order (the WAI-ARIA accordion pattern; a paginated
  // FAQ hides the first one), and the arrow keys, Home and End move between the visible questions.
  const titles = items.map((d) => d.querySelector<HTMLElement>(':scope > summary')).filter((t): t is HTMLElement => Boolean(t))
  titles.forEach((t) => (t.tabIndex = 0))
  const onKey = (e: KeyboardEvent) => {
    const shown = titles.filter((t) => t.getClientRects().length > 0)
    const i = shown.indexOf(e.currentTarget as HTMLElement)
    if (i < 0) return
    const last = shown.length - 1
    const n = ({ ArrowDown: i === last ? 0 : i + 1, ArrowUp: i === 0 ? last : i - 1, Home: 0, End: last } as Record<string, number>)[e.key]
    if (n === undefined) return
    e.preventDefault()
    shown[n].focus()
  }
  titles.forEach((t) => t.addEventListener('keydown', onKey))
  return () => {
    items.forEach((d) => d.removeEventListener('toggle', onToggle))
    titles.forEach((t) => t.removeEventListener('keydown', onKey))
  }
}

/**
 * FAQ sections in pages (".accordion-section.local_pages" around a ".loadMore-accordion"), as
 * kanerika.com's Custom Code snippet does: 10 questions a page with Previous / numbers / Next
 * (fewer numbers on phones), every answer closed, and the category buttons (".faq-btn" in a
 * ".category_buttons" before it) filtering questions by their title. Button styles: the site's
 * Additional CSS (.accordion-pagination, .accordion-page-btn).
 */
function faqPages(section: HTMLElement) {
  const PER_PAGE = 10
  const accordion = section.querySelector<HTMLElement>('.loadMore-accordion')
  const all = [...(accordion?.querySelectorAll<HTMLDetailsElement>('.e-n-accordion .e-n-accordion-item') ?? [])]
  if (!accordion || !all.length) return () => {}
  let shown = all
  let current = 1
  const bar = document.createElement('div')
  bar.className = 'accordion-pagination'
  bar.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:20px 10px'
  const button = (text: string) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'accordion-page-btn'
    b.textContent = text
    return b
  }
  const prev = button('Previous')
  const next = button('Next')
  const numbers = document.createElement('div')
  numbers.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;justify-content:center'
  bar.append(prev, numbers, next)
  accordion.after(bar)

  const pages = () => Math.ceil(shown.length / PER_PAGE)
  const mobile = () => window.innerWidth <= 768
  const number = (n: number) => {
    const b = button(String(n))
    if (n === current) b.classList.add('active')
    b.addEventListener('click', () => show(n, true))
    numbers.append(b)
  }
  const dots = () => {
    const s = document.createElement('span')
    s.textContent = '...'
    s.style.cssText = 'padding:8px 12px;color:#04264d'
    numbers.append(s)
  }
  const update = () => {
    const total = pages()
    bar.style.display = total <= 1 ? 'none' : 'flex'
    if (total <= 1) return
    numbers.replaceChildren()
    if (mobile()) {
      number(current)
      if (current < total) (dots(), number(total))
    } else {
      let from = Math.max(1, current - 2)
      let to = Math.min(total, current + 2)
      if (current <= 3) to = Math.min(5, total)
      if (current >= total - 2) from = Math.max(1, total - 4)
      if (from > 1) (number(1), from > 2 && dots())
      for (let i = from; i <= to; i++) number(i)
      if (to < total) (to < total - 1 && dots(), number(total))
    }
    prev.disabled = current === 1
    next.disabled = current === total
    prev.textContent = mobile() ? 'Prev' : 'Previous'
  }
  const show = (n: number, scroll: boolean) => {
    current = n
    const start = (n - 1) * PER_PAGE
    all.forEach((d) => ((d.style.display = 'none'), (d.open = false)))
    shown.slice(start, start + PER_PAGE).forEach((d) => (d.style.display = 'block'))
    update()
    if (scroll) window.scrollTo({ top: accordion.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' })
  }
  const onPrev = () => current > 1 && show(current - 1, true)
  const onNext = () => current < pages() && show(current + 1, true)
  prev.addEventListener('click', onPrev)
  next.addEventListener('click', onNext)

  // Category buttons: the nearest ".category_buttons" before the accordion.
  let filters = accordion.previousElementSibling
  while (filters && !filters.classList.contains('category_buttons')) filters = filters.previousElementSibling
  const filterButtons = [...(filters?.querySelectorAll<HTMLElement>('.faq-btn') ?? [])]
  const onFilter = (e: Event) => {
    const b = e.currentTarget as HTMLElement
    filterButtons.forEach((o) => o.classList.toggle('active', o === b))
    const text = b.querySelector('.elementor-button-text')?.textContent?.trim()
    if (!text) return
    shown = text === 'All' ? all : all.filter((d) => d.querySelector('.e-n-accordion-item-title-text')?.textContent?.includes(text))
    show(1, false)
  }
  filterButtons.forEach((b) => b.addEventListener('click', onFilter))
  window.addEventListener('resize', update)
  show(1, false)
  return () => {
    window.removeEventListener('resize', update)
    filterButtons.forEach((b) => b.removeEventListener('click', onFilter))
    bar.remove()
    all.forEach((d) => (d.style.display = ''))
  }
}

function classicAccordion(w: HTMLElement) {
  const isToggle = w.classList.contains('elementor-widget-toggle')
  const onClick = (e: Event) => {
    const title = (e.target as HTMLElement).closest('.elementor-tab-title') as HTMLElement | null
    if (!title || !w.contains(title)) return
    const content = title.nextElementSibling as HTMLElement | null
    const open = !title.classList.contains('elementor-active')
    if (!isToggle) {
      w.querySelectorAll<HTMLElement>('.elementor-tab-title').forEach((t) => {
        t.classList.remove('elementor-active')
        t.setAttribute('aria-expanded', 'false')
        const c = t.nextElementSibling as HTMLElement | null
        if (c) (c.classList.remove('elementor-active'), (c.style.display = 'none'))
      })
    }
    title.classList.toggle('elementor-active', open)
    title.setAttribute('aria-expanded', String(open))
    if (content) (content.classList.toggle('elementor-active', open), (content.style.display = open ? 'block' : 'none'))
    if (content && open) loadImages(content)
  }
  // Elementor's title is a role="button" <div> holding a focusable <a> (no href): Enter / Space open it
  // from the keyboard too, as a button would.
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const title = (e.target as HTMLElement).closest('.elementor-tab-title') as HTMLElement | null
    if (!title || !w.contains(title)) return
    e.preventDefault()
    title.click()
  }
  w.addEventListener('click', onClick)
  w.addEventListener('keydown', onKey)
  return () => {
    w.removeEventListener('click', onClick)
    w.removeEventListener('keydown', onKey)
  }
}

const num = (v: unknown, fallback: number) => {
  const n = Number(typeof v === 'object' && v ? (v as { size?: unknown }).size : v)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

/** Swiper replacement: translate the wrapper by whole slides; same settings as the widget. */
function carousel(w: HTMLElement) {
  const s = settingsOf(w)
  const box = w.querySelector<HTMLElement>('.swiper, .elementor-swiper, .swiper-container')
  const track = box?.querySelector<HTMLElement>('.swiper-wrapper')
  if (!box || !track) return () => {}
  const slides = [...track.children] as HTMLElement[]
  if (!slides.length) return () => {}
  // Elementor gives Swiper min-width breakpoints at 767 and 1024 px, so a carousel switches one pixel
  // before the CSS does: at exactly 1024 px it shows the desktop count (4 cards on the AI Strategy
  // ROI Calculator's industries), at 767 px the tablet one.
  // kanerika.com also has the Tablet Landscape (≤1199) and Laptop (≤1365) breakpoints: a count set
  // for them applies there, and each falls back to the next wider device's count.
  // Elementor's own default when the count was never changed (so not saved): 1 testimonial per view
  // (Testimonial Carousel), 3 slides for the other carousels.
  const defaultCount = w.classList.contains('elementor-widget-testimonial-carousel') ? 1 : 3
  const perView = () => {
    const width = window.innerWidth
    const desktop = num(s.slides_to_show ?? s.slides_per_view, defaultCount)
    const laptop = num(s.slides_to_show_laptop ?? s.slides_per_view_laptop, desktop)
    const tabletExtra = num(s.slides_to_show_tablet_extra ?? s.slides_per_view_tablet_extra, laptop)
    if (width < 767) return num(s.slides_to_show_mobile ?? s.slides_per_view_mobile, 1)
    if (width < 1024) return num(s.slides_to_show_tablet ?? s.slides_per_view_tablet, tabletExtra)
    if (width < 1200) return tabletExtra
    if (width < 1366) return laptop
    return desktop
  }
  const gapOf = () => {
    const width = window.innerWidth
    const g =
      width < 767
        ? s.image_spacing_custom_mobile
        : width < 1024
          ? s.image_spacing_custom_tablet
          : width < 1200
            ? (s.image_spacing_custom_tablet_extra ?? s.image_spacing_custom_laptop ?? s.image_spacing_custom)
            : width < 1366
              ? (s.image_spacing_custom_laptop ?? s.image_spacing_custom)
              : s.image_spacing_custom
    return num(g, s.image_spacing_custom ? num(s.image_spacing_custom, 10) : 10)
  }
  const step = num(s.slides_to_scroll, 1)
  const speed = num(s.speed, 500)
  // "Infinite loop" (Loop on the Testimonial Carousel) is on by default in Elementor, and a default is not
  // saved: a carousel without the setting loops, as on kanerika.com. Without this an autoplaying carousel
  // ran to its last slides and stopped there (Financial Forecasting agent: cards 4-6 frozen).
  const loop = (s.infinite ?? s.loop ?? 'yes') === 'yes'
  const autoplay = s.autoplay === 'yes'
  const continuous = autoplay && Number(s.autoplay_speed) === 0
  let index = 0
  let timer: ReturnType<typeof setInterval> | null = null
  box.classList.add('swiper-initialized', 'swiper-horizontal')
  track.style.display = 'flex'
  track.style.transitionTimingFunction = continuous ? 'linear' : 'ease'

  // Looping (as Swiper's loop): the slides are followed by copies of themselves, so the carousel
  // always moves the same way; past the last slide it continues into the copies, then jumps
  // (unseen) back to the matching original.
  const count = slides.length
  const looping = () => loop && count > perView()
  const copies = loop
    ? slides.map((sl) => {
        const c = sl.cloneNode(true) as HTMLElement
        c.classList.add('swiper-slide-duplicate')
        c.setAttribute('aria-hidden', 'true')
        c.removeAttribute('id')
        c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'))
        track.appendChild(c)
        return c
      })
    : []
  const all = [...slides, ...copies]
  let jump: ReturnType<typeof setTimeout> | null = null
  // In the copies: back to the matching original once the move under way ends (in ms).
  const jumpBack = (ms: number) => {
    const back = index - count
    jump = setTimeout(() => {
      index = back
      place(index, 0)
      jump = null
      mark()
    }, ms)
  }
  // Continuous tickers: the move under way, so a pause can stop the strip where it is and "play"
  // finishes that move at the same speed. rest = ms of a stopped move still to go.
  let moveStart = 0
  let moveMs = 0
  let rest: number | null = null

  // Pagination as the widget's setting: bullets, or "1 / 5" (fraction); classes as Swiper sets them.
  const dots = w.querySelector<HTMLElement>('.swiper-pagination')
  const fraction = s.pagination === 'fraction'
  if (dots) dots.classList.add('swiper-pagination-horizontal', fraction ? 'swiper-pagination-fraction' : 'swiper-pagination-bullets', ...(fraction ? [] : ['swiper-pagination-clickable']))
  const pageCount = () => (looping() ? Math.ceil(count / step) : Math.max(1, Math.ceil((count - perView()) / step) + 1))
  const page = () => Math.round((((index % count) + count) % count) / step)
  const showPage = () => {
    if (!dots) return
    if (fraction) {
      dots.innerHTML = `<span class="swiper-pagination-current">${page() + 1}</span> / <span class="swiper-pagination-total">${pageCount()}</span>`
      return
    }
    dots.querySelectorAll('.swiper-pagination-bullet').forEach((b, j) => b.classList.toggle('swiper-pagination-bullet-active', j === page()))
  }
  const layout = () => {
    const n = perView()
    const gap = gapOf()
    const width = (box.clientWidth - gap * (n - 1)) / n
    all.forEach((sl) => {
      sl.style.width = `${width}px`
      sl.style.marginRight = `${gap}px`
      sl.style.flexShrink = '0'
    })
    copies.forEach((c) => (c.style.display = looping() ? '' : 'none'))
    if (dots && !fraction) {
      dots.innerHTML = Array.from({ length: pageCount() }, (_, i) => `<span class="swiper-pagination-bullet" role="button" tabindex="0" aria-label="Go to slide ${i + 1}"></span>`).join('')
    }
    go(((index % count) + count) % count, false)
  }
  const max = () => Math.max(0, count - perView())
  const place = (position: number, ms: number) => {
    const offset = position * (all[0].getBoundingClientRect().width + gapOf())
    track!.style.transitionDuration = `${ms}ms`
    track!.style.transform = `translate3d(${-offset}px,0,0)`
    moveStart = performance.now()
    moveMs = ms
  }
  function go(i: number, animate = true) {
    const ms = animate ? (continuous ? speed * step : speed) : 0
    rest = null
    if (jump) {
      // A move starting before the jump back was made: make it now (same picture), then move on.
      clearTimeout(jump)
      jump = null
      if (looping() && index >= count) {
        index -= count
        i -= count
        place(index, 0)
        void track!.offsetWidth
      }
    }
    if (looping()) {
      if (i < 0) {
        // Back past the first slide: from the copies' start (same picture), unseen.
        place(count, 0)
        void track!.offsetWidth
        i += count
      }
      index = i
      place(index, ms)
      if (index >= count) jumpBack(ms)
    } else {
      const last = max()
      index = i > last ? (loop ? 0 : last) : i < 0 ? (loop ? last : 0) : i
      place(index, ms)
    }
    all.forEach((sl, j) => sl.classList.toggle('swiper-slide-active', j === index))
    mark()
    showPage()
    // As Swiper: a carousel that does not loop disables its arrows at the ends.
    if (!loop) {
      const ends: [string, boolean][] = [
        ['.elementor-swiper-button-prev, .swiper-button-prev', index <= 0],
        ['.elementor-swiper-button-next, .swiper-button-next', index >= max()],
      ]
      for (const [sel, off] of ends) {
        w.querySelectorAll<HTMLElement>(sel).forEach((b) => {
          b.classList.toggle('swiper-button-disabled', off)
          b.setAttribute('aria-disabled', String(off))
        })
      }
    }
  }
  // Slides out of view (and the loop's copies) leave the Tab order and the accessibility tree, as
  // Swiper's a11y module does, so keyboard focus never lands on a hidden card. Only where the carousel
  // clips its slides: a design that lets neighbouring slides show stays clickable.
  function mark() {
    if (!['hidden', 'clip'].includes(getComputedStyle(box!).overflowX)) {
      // Neighbouring slides show: the copies stay clickable but, being aria-hidden, leave the Tab order.
      copies.forEach((c) => {
        c.setAttribute('aria-hidden', 'true')
        c.querySelectorAll<HTMLElement>(FOCUSABLE).forEach((e) => {
          if (!e.hasAttribute('data-kc-notab')) e.setAttribute('data-kc-notab', e.getAttribute('tabindex') ?? '')
          e.tabIndex = -1
        })
      })
      // Slides that the move leaves wholly outside the window (not the neighbours that peek in) go inert,
      // so Tab does not take keyboard focus to a card nobody can see. Placed from the target index, as the
      // move may still be under way.
      const left = box!.getBoundingClientRect().left
      const width = slides[0].getBoundingClientRect().width
      const pitch = width + gapOf()
      slides.forEach((sl, j) => {
        const x = left + (j - index) * pitch
        sl.inert = x + width <= 0 || x >= window.innerWidth
      })
      return
    }
    // Clipped (again): copies go back to the inert logic below with their own tabindex.
    copies.forEach((c) =>
      c.querySelectorAll<HTMLElement>('[data-kc-notab]').forEach((e) => {
        const t = e.getAttribute('data-kc-notab')
        if (t) e.setAttribute('tabindex', t)
        else e.removeAttribute('tabindex')
        e.removeAttribute('data-kc-notab')
      }),
    )
    const n = perView()
    all.forEach((sl, j) => {
      const off = !(j >= index && j < index + n)
      sl.inert = off
      if (sl.classList.contains('swiper-slide-duplicate')) sl.toggleAttribute('aria-hidden', off)
    })
  }
  const next = () => go(index + step)
  const prev = () => go(index - step)
  const onClick = (e: Event) => {
    const t = e.target as HTMLElement
    if (t.closest('.elementor-swiper-button-next, .swiper-button-next')) next()
    else if (t.closest('.elementor-swiper-button-prev, .swiper-button-prev')) prev()
    else {
      const bullet = t.closest('.swiper-pagination-bullet')
      if (bullet && dots) go([...dots.children].indexOf(bullet) * step)
    }
  }
  w.addEventListener('click', onClick)
  // Dots and arrows are role="button": Enter and Space work as a click.
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const t = (e.target as HTMLElement).closest('.swiper-pagination-bullet, .elementor-swiper-button-next, .swiper-button-next, .elementor-swiper-button-prev, .swiper-button-prev')
    if (!t || t.tagName === 'BUTTON' || t.tagName === 'A') return
    e.preventDefault()
    onClick({ target: t } as unknown as Event)
  }
  w.addEventListener('keydown', onKey)
  // Touch: a horizontal swipe moves one step, as Swiper does on kanerika.com (vertical swipes still
  // scroll the page). Not on continuous tickers, which only scroll by themselves.
  let sx = 0
  let sy = 0
  const onTouchStart = (e: TouchEvent) => {
    sx = e.touches[0].clientX
    sy = e.touches[0].clientY
  }
  const onTouchEnd = (e: TouchEvent) => {
    const t = e.changedTouches[0]
    const dx = t.clientX - sx
    const dy = t.clientY - sy
    if (continuous || Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if (dx < 0) next()
    else prev()
    stop()
    start()
  }
  box.addEventListener('touchstart', onTouchStart, { passive: true })
  box.addEventListener('touchend', onTouchEnd, { passive: true })
  // No automatic movement for visitors whose system asks for reduced motion, nor while keyboard focus
  // is inside the carousel (as hover pauses it for the mouse).
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  let focused = false
  let userPaused = false
  let started = false
  const start = () => {
    if (!autoplay || timer || max() === 0 || reduce.matches || focused || userPaused) return
    const every = continuous ? speed * step : num(s.autoplay_speed, 5000)
    if (rest !== null) {
      // A stopped ticker: finish the move from where it stopped, then go on as before.
      const left = rest
      rest = null
      place(index, left)
      if (looping() && index >= count) jumpBack(left)
      timer = setTimeout(() => {
        timer = setInterval(next, every)
        next()
      }, left)
      return
    }
    timer = setInterval(next, every)
    // A ticker stopped between two moves goes on at once (not after a whole step's pause).
    if (continuous && started) next()
  }
  // A ticker stops where it is (not at the end of its current move, up to speed × step ms later).
  const freeze = () => {
    if (!continuous || rest !== null) return
    const left = moveMs - (performance.now() - moveStart)
    if (left <= 0) return
    const x = new DOMMatrixReadOnly(getComputedStyle(track!).transform).m41
    track!.style.transitionDuration = '0ms'
    track!.style.transform = `translate3d(${x}px,0,0)`
    if (jump) clearTimeout(jump)
    jump = null
    rest = left
  }
  const stop = () => {
    if (timer) {
      // The first wait after a resume is a timeout, later ones an interval.
      clearTimeout(timer)
      clearInterval(timer)
    }
    timer = null
    freeze()
  }
  const onReduce = () => (reduce.matches ? stop() : start())
  reduce.addEventListener('change', onReduce)
  const onFocusIn = (e: FocusEvent) => {
    if (!(e.target as HTMLElement).matches?.(':focus-visible')) return
    focused = true
    stop()
  }
  const onFocusOut = (e: FocusEvent) => {
    if (w.contains(e.relatedTarget as Node | null)) return
    focused = false
    start()
  }
  w.addEventListener('focusin', onFocusIn)
  w.addEventListener('focusout', onFocusOut)
  // Continuous tickers (logo strips) have no arrows or dots, so they always pause under the mouse. They,
  // and every other autoplaying carousel, get a small pause / play button: moving content that runs
  // longer than 5 s needs a way to stop it for keyboard and touch visitors too (WCAG 2.2.2).
  if (s.pause_on_hover === 'yes' || continuous) {
    w.addEventListener('mouseenter', stop)
    w.addEventListener('mouseleave', start)
  }
  let pauseButton: HTMLButtonElement | null = null
  const showPaused = () => {
    pauseButton?.setAttribute('aria-pressed', String(userPaused))
    const what = continuous ? 'the scrolling logos' : 'the carousel'
    pauseButton?.setAttribute('aria-label', userPaused ? `Play ${what}` : `Pause ${what}`)
  }
  const setPaused = (paused: boolean) => {
    userPaused = paused
    showPaused()
    if (paused) stop()
    else {
      // An explicit "play" runs even while the button itself has keyboard focus.
      focused = false
      start()
    }
  }
  const onPauseClick = (e: Event) => {
    e.stopPropagation()
    setPaused(!userPaused)
  }
  // Carousels that turn by themselves every few seconds get the same button (WCAG 2.2.2): hover and
  // keyboard focus already pause them, a touch visitor had no way to stop them.
  if (autoplay && max() > 0) {
    pauseButton = document.createElement('button')
    pauseButton.type = 'button'
    pauseButton.className = 'kc-ticker-pause'
    pauseButton.addEventListener('click', onPauseClick)
    w.classList.add('kc-ticker')
    if (!continuous) w.classList.add('kc-autoplay')
    w.appendChild(pauseButton)
    showPaused()
  }
  layout()
  start()
  started = true
  window.addEventListener('resize', layout)
  return () => {
    stop()
    if (jump) clearTimeout(jump)
    copies.forEach((c) => c.remove())
    slides.forEach((sl) => (sl.inert = false))
    window.removeEventListener('resize', layout)
    reduce.removeEventListener('change', onReduce)
    w.removeEventListener('click', onClick)
    w.removeEventListener('keydown', onKey)
    box.removeEventListener('touchstart', onTouchStart)
    box.removeEventListener('touchend', onTouchEnd)
    w.removeEventListener('focusin', onFocusIn)
    w.removeEventListener('focusout', onFocusOut)
    w.removeEventListener('mouseenter', stop)
    w.removeEventListener('mouseleave', start)
    pauseButton?.removeEventListener('click', onPauseClick)
    pauseButton?.remove()
    w.classList.remove('kc-ticker', 'kc-autoplay')
  }
}

/** YouTube id of a URL. */
/**
 * Elementor's Lottie widget: the animation file (Media), played when it comes into view (or on hover /
 * click, as set), looped, at the widget's speed and between its start and end points. The player
 * (lottie-web, SVG only) is loaded only on pages that have one.
 */
function lottie(w: HTMLElement) {
  const s = settingsOf(w) as Record<string, any>
  const url = String((s.source === 'external_url' ? s.source_external_url?.url : s.source_json?.url) || s.source_json?.url || '')
  const box = w.querySelector<HTMLElement>('.e-lottie__animation')
  if (!url || !box) return () => {}
  let anim: { play(): void; pause(): void; stop(): void; destroy(): void; setSpeed(n: number): void; setDirection(d: 1 | -1): void; playSegments(seg: [number, number], force: boolean): void; totalFrames: number; addEventListener(ev: string, fn: () => void): void } | null = null
  let gone = false
  const offs: (() => void)[] = []
  const trigger = String(s.trigger || 'arriving_to_viewport')
  const loop = s.loop === 'yes'
  const start = Number(s.start_point?.size ?? 0)
  const end = Number(s.end_point?.size ?? 100)
  const play = () => {
    if (!anim) return
    if (start > 0 || end < 100) anim.playSegments([Math.round((anim.totalFrames * start) / 100), Math.round((anim.totalFrames * end) / 100)], true)
    else anim.play()
  }
  void import('lottie-web/build/player/lottie_light').then(({ default: player }) => {
    if (gone) return
    box.innerHTML = ''
    anim = player.loadAnimation({ container: box, renderer: 'svg', loop, autoplay: false, path: url }) as unknown as typeof anim
    if (!anim) return
    anim.setSpeed(Number(s.play_speed?.size) || 1)
    if (s.reverse === 'yes') anim.setDirection(-1)
    anim.addEventListener('DOMLoaded', () => {
      if (trigger === 'on_hover') {
        const on = () => play()
        const off = () => anim?.pause()
        w.addEventListener('mouseenter', on)
        w.addEventListener('mouseleave', off)
        offs.push(() => (w.removeEventListener('mouseenter', on), w.removeEventListener('mouseleave', off)))
      } else if (trigger === 'on_click') {
        const on = () => play()
        w.addEventListener('click', on)
        offs.push(() => w.removeEventListener('click', on))
      } else if (trigger === 'arriving_to_viewport' && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : anim?.pause()))
        io.observe(w)
        offs.push(() => io.disconnect())
      } else play()
    })
  })
  return () => {
    gone = true
    offs.forEach((o) => o())
    anim?.destroy()
    anim = null
  }
}

const youtubeId = (url: string) => url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? null

function video(w: HTMLElement) {
  const hosted = w.querySelector<HTMLVideoElement>('video.elementor-video')
  if (hosted) return loopingVideo(w, hosted)
  const s = settingsOf(w)
  const url = String(s.youtube_url ?? '')
  const id = youtubeId(url)
  const overlay = w.querySelector<HTMLElement>('.elementor-custom-embed-image-overlay')
  const holder = w.querySelector<HTMLElement>('.elementor-video')
  if (!id || !holder) return () => {}
  const play = () => {
    holder.innerHTML = `<iframe class="elementor-video-iframe" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" title="YouTube video" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${s.mute === 'yes' ? '&mute=1' : ''}" style="width:100%;height:100%;border:0"></iframe>`
    // The holder takes the wrapper's (16:9) height, as Elementor's own player did by replacing it.
    holder.style.height = '100%'
    if (overlay) overlay.remove()
  }
  if (!overlay) {
    play()
    return () => {}
  }
  overlay.addEventListener('click', play)
  const onKey = (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && play()
  overlay.addEventListener('keydown', onKey)
  return () => {
    overlay.removeEventListener('click', play)
    overlay.removeEventListener('keydown', onKey)
  }
}

/**
 * Autoplay videos below the first one (responsive.ts deferVideos: data-kc-autoplay, preload="none")
 * load and start only when they come near the screen, so a page no longer downloads every video it has
 * at once. Visitors who ask for reduced motion get them still (as loopingVideo does). A video with a
 * pause button (loopingVideo) is started by that button's logic, through the "kc-seen" event.
 */
function deferredVideos(root: HTMLElement) {
  const videos = [...root.querySelectorAll<HTMLVideoElement>('video[data-kc-autoplay]')]
  if (!videos.length) return () => {}
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const start = (v: HTMLVideoElement) => {
    if (v.dataset.kcSeen) return
    v.dataset.kcSeen = '1'
    v.preload = 'auto'
    if (v.closest('.kc-ticker')) v.dispatchEvent(new Event('kc-seen'))
    else if (!reduce.matches) void v.play().catch(() => {})
  }
  if (!('IntersectionObserver' in window)) {
    videos.forEach(start)
    return () => {}
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        io.unobserve(e.target)
        start(e.target as HTMLVideoElement)
      }
    },
    { rootMargin: '300px 0px' },
  )
  videos.forEach((v) => io.observe(v))
  return () => io.disconnect()
}

/**
 * A hosted video that plays on its own in a loop with no controls (a moving picture on a card): it gets
 * the carousels' small pause / play button, and stands still for visitors who ask for reduced motion
 * (WCAG 2.2.2: moving content longer than 5 s needs a way to stop it).
 */
function loopingVideo(w: HTMLElement, v: HTMLVideoElement) {
  // data-kc-autoplay: an autoplay video further down the page, started by deferredVideos.
  const deferred = v.hasAttribute('data-kc-autoplay')
  if ((!v.autoplay && !deferred) || !v.loop || v.controls) return () => {}
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  let userPaused = reduce.matches
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'kc-ticker-pause'
  const show = () => {
    button.setAttribute('aria-pressed', String(userPaused))
    button.setAttribute('aria-label', userPaused ? 'Play the video' : 'Pause the video')
  }
  const apply = () => {
    show()
    if (userPaused) v.pause()
    else if (!deferred || v.dataset.kcSeen) void v.play().catch(() => {})
  }
  const onClick = (e: Event) => {
    e.stopPropagation()
    userPaused = !userPaused
    apply()
  }
  const onReduce = () => {
    userPaused = reduce.matches
    apply()
  }
  button.addEventListener('click', onClick)
  reduce.addEventListener('change', onReduce)
  v.addEventListener('kc-seen', apply)
  w.classList.add('kc-ticker')
  w.appendChild(button)
  apply()
  return () => {
    button.removeEventListener('click', onClick)
    reduce.removeEventListener('change', onReduce)
    v.removeEventListener('kc-seen', apply)
    button.remove()
    w.classList.remove('kc-ticker')
  }
}

/**
 * Elementor's "lightbox" link action (href "#elementor-action:action=lightbox&settings=<base64 JSON>"),
 * e.g. a "Watch Now" button: kanerika.com opened the video or image in a dark overlay. Here the same
 * in a <dialog> (Esc, the close button or a click outside closes it and stops the video).
 */
function lightboxLinks(root: HTMLElement) {
  const settingsOfHref = (href: string): Record<string, unknown> | null => {
    const raw = decodeURIComponent(href.slice(href.indexOf('#') + 1))
    const m = raw.match(/^elementor-action:action=lightbox&settings=(.+)$/)
    if (!m) return null
    try {
      return JSON.parse(atob(m[1]))
    } catch {
      return null
    }
  }
  const links = [...root.querySelectorAll<HTMLAnchorElement>('a[href*="elementor-action"]')].filter((a) => settingsOfHref(a.getAttribute('href') || ''))
  if (!links.length) return () => {}
  let dialog: HTMLDialogElement | null = null
  const close = () => dialog?.close()
  const open = (e: Event) => {
    const a = e.currentTarget as HTMLAnchorElement
    const s = settingsOfHref(a.getAttribute('href') || '')!
    const id = s.type === 'video' ? youtubeId(String(s.url ?? '')) : null
    const img = s.type === 'image' ? String(s.url ?? '') : ''
    if (!id && !img) return
    e.preventDefault()
    if (!dialog) {
      dialog = document.createElement('dialog')
      dialog.className = 'kc-lightbox'
      dialog.setAttribute('aria-label', id ? 'Video' : 'Image')
      dialog.addEventListener('close', () => {
        dialog!.querySelector('.kc-lightbox__body')!.innerHTML = ''
      })
      // A click on the dark backdrop (the dialog itself, outside its content) closes it.
      dialog.addEventListener('click', (ev) => ev.target === dialog && close())
      dialog.innerHTML = '<button type="button" class="kc-lightbox__close" aria-label="Close">×</button><div class="kc-lightbox__body"></div>'
      dialog.querySelector('.kc-lightbox__close')!.addEventListener('click', close)
      document.body.appendChild(dialog)
    }
    const body = dialog.querySelector<HTMLElement>('.kc-lightbox__body')!
    body.innerHTML = id
      ? `<iframe allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" title="YouTube video" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0"></iframe>`
      : `<img alt="" src="${img.replace(/"/g, '&quot;')}">`
    body.classList.toggle('kc-lightbox__body--video', !!id)
    dialog.showModal()
  }
  links.forEach((a) => {
    a.setAttribute('role', 'button')
    a.setAttribute('aria-haspopup', 'dialog')
    a.addEventListener('click', open)
  })
  return () => {
    links.forEach((a) => a.removeEventListener('click', open))
    dialog?.remove()
  }
}

/** Elementor form → /next/elementor-form (saved under the form's name in Payload Form). */
function form(f: HTMLFormElement) {
  const onSubmit = async (e: Event) => {
    e.preventDefault()
    const button = f.querySelector<HTMLButtonElement>('button[type="submit"]')
    f.querySelectorAll('.elementor-message').forEach((m) => m.remove())
    const data: Record<string, string> = {}
    new FormData(f).forEach((v, k) => {
      const m = k.match(/^form_fields\[(.+)\]$/)
      if (m && typeof v === 'string') data[m[1]] = data[m[1]] ? `${data[m[1]]}, ${v}` : v
    })
    // A trap filled in (the form's Honeypot field, or ours): the route answers but saves nothing.
    if (trapFilled(f)) data.honeypot = '1'
    const name = f.getAttribute('name') || f.querySelector<HTMLInputElement>('input[name="form_name"]')?.value || 'Website form'
    button?.setAttribute('disabled', '')
    try {
      const res = await fetch('/next/elementor-form', {
        method: 'POST',
        headers: await formHeaders('elementor_form'),
        body: JSON.stringify({ form: name, fields: data, page: document.title, pageUrl: location.href }),
      })
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; redirect?: string; message?: string }
      if (out.redirect) return void (location.href = out.redirect)
      const msg = document.createElement('div')
      msg.className = `elementor-message ${out.ok ? 'elementor-message-success elementor-message-svg' : 'elementor-message-danger'}`
      msg.setAttribute('role', 'alert')
      msg.textContent = out.ok ? out.message || f.dataset.successMessage || 'Thank you! We will get back to you shortly.' : out.error || 'Something went wrong. Please try again.'
      f.appendChild(msg)
      if (out.ok) {
        f.reset()
        // "Form sent" event, for any script that wants to react to it.
        document.dispatchEvent(new CustomEvent('kc:form-sent', { detail: { form: name, element: f } }))
      }
    } finally {
      button?.removeAttribute('disabled')
    }
  }
  f.addEventListener('submit', onSubmit)
  return () => f.removeEventListener('submit', onSubmit)
}
