/**
 * Visual / UX / animation / JS audit of one migrated page: reads the page on kanerika.com,
 * test-web.kanerika.com (when it has the page) and the CMS site, at desktop, tablet (1024 / 768) and mobile width, and
 * writes what it measured (every Elementor element by data-id, page checks, widget behaviour,
 * hover states, errors, timings) plus full-page screenshots to
 *   wp-exports/import-log/ux-audit/<slug>/<site>-<viewport>.{json,jpg}
 * Then run ux-audit-diff.cjs on the same folder for the issue list.
 *
 *   node scripts/pages/elementor/ux-audit.cjs <path> [--cms=https://kanerika-test-web.vercel.app] [--only=cms]
 * kanerika.com and test-web are only read (normal page views, one at a time).
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const args = process.argv.slice(2)
const PAGE = args.find((a) => a.startsWith('/'))
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')))
const CMS = (opt.cms || 'https://kanerika-test-web.vercel.app').replace(/\/$/, '')
const SITES = { prod: 'https://kanerika.com', testweb: 'https://test-web.kanerika.com', cms: CMS }
const only = opt.only ? opt.only.split(',') : Object.keys(SITES)
// Tablet sizes are where Elementor's tablet styles apply (up to 1024 px) and its portrait layouts (768 px).
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, tablet: { width: 1024, height: 1366 }, tabletp: { width: 768, height: 1024 }, mobile: { width: 390, height: 844 } }
const TOUCH = new Set(['mobile', 'tablet', 'tabletp'])
const slug = PAGE.replace(/^\/|\/$/g, '').replace(/\//g, '__') || 'home'
const OUT = path.resolve('wp-exports/import-log/ux-audit', slug)

// Timings and layout shifts, recorded from the first paint.
const INIT = () => {
  window.__kc = { lcp: 0, cls: 0 }
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__kc.lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__kc.cls += e.value))).observe({ type: 'layout-shift', buffered: true })
  } catch {}
}

/** Everything measured on the page, in the browser. */
function collect() {
  const main = document.querySelector('main') || document.body
  const num = (v) => Math.round(parseFloat(v) * 10) / 10 || 0
  const base = (u) => {
    if (!u) return ''
    const m = String(u).match(/url\(["']?([^"')]+)/)
    const s = (m ? m[1] : u).split('?')[0].split('/').pop() || ''
    let d = s; try { d = decodeURIComponent(s) } catch {}; if (/^data:/.test(m ? m[1] : u)) return "data-uri"; return d.toLowerCase().replace(/-\d+x\d+(?=\.)/, '').replace(/-scaled(?=\.)/, '').replace(/-e\d{10,}(?=\.)/, '').replace(/\.(webp|png|jpe?g|gif|avif|svg)$/, '').replace(/-\d$/, '')
  }
  const normHref = (h) => {
    if (!h) return ''
    try {
      const u = new URL(h, location.href)
      if (/kanerika\.com$|vercel\.app$|localhost$/.test(u.hostname)) return (u.pathname.replace(/\/?$/, '/') + u.hash).replace(/^\/home\/$/, '/')
      return u.href.replace(/\/$/, '')
    } catch {
      return h
    }
  }
  const visible = (el) => {
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2) return false
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n)
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false
    }
    return true
  }
  const style = (el) => {
    const s = getComputedStyle(el)
    return {
      ff: s.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase(),
      fs: num(s.fontSize), fw: s.fontWeight, lh: s.lineHeight === 'normal' ? 'normal' : num(s.lineHeight), ls: s.letterSpacing === 'normal' ? 0 : num(s.letterSpacing),
      tt: s.textTransform, ta: s.textAlign, c: s.color, bg: s.backgroundColor, bgi: base(s.backgroundImage === 'none' ? '' : s.backgroundImage),
      grad: /gradient/.test(s.backgroundImage) ? s.backgroundImage.slice(0, 120) : '',
      br: s.borderRadius, pad: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(num), bw: num(s.borderTopWidth), bc: s.borderTopColor, bs: s.borderTopStyle,
      sh: s.boxShadow === 'none' ? '' : s.boxShadow.slice(0, 80), op: num(s.opacity), fd: s.flexDirection, gap: s.gap, jc: s.justifyContent, ai: s.alignItems, d: s.display,
      tr: s.transform === 'none' ? '' : s.transform, an: s.animationName === 'none' ? '' : s.animationName, trn: s.transitionDuration,
    }
  }
  const primary = (el, wt) => {
    const q = (sel) => el.querySelector(sel)
    if (wt.startsWith('heading')) return q('.elementor-heading-title') || el
    if (wt.startsWith('button')) return q('.elementor-button') || el
    if (wt.startsWith('text-editor')) return q('p, li, span, h1, h2, h3, h4, h5, h6') || el
    if (wt.startsWith('icon-list')) return q('.elementor-icon-list-text') || el
    if (wt.startsWith('image')) return q('img') || el
    if (wt.startsWith('icon-box') || wt.startsWith('image-box')) return q('.elementor-icon-box-title, .elementor-image-box-title') || el
    if (wt.startsWith('counter')) return q('.elementor-counter-number-wrapper') || el
    return el
  }
  const effBg = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n)
      if (s.backgroundImage !== 'none') return null
      const m = s.backgroundColor.match(/[\d.]+/g)
      if (m && (m[3] === undefined || +m[3] > 0.9)) return m.slice(0, 3).map(Number)
    }
    return [255, 255, 255]
  }
  const lum = (c) => {
    const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (el) => {
    const bg = effBg(el)
    const m = getComputedStyle(el).color.match(/[\d.]+/g)
    if (!bg || !m || (m[3] !== undefined && +m[3] < 0.9)) return null
    const a = lum(m.slice(0, 3).map(Number)), b = lum(bg)
    return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10
  }
  const sy = scrollY
  const els = []
  for (const el of main.querySelectorAll('[data-id]')) {
    if (el.closest('.elementor-location-popup, [data-elementor-type="popup"], header, footer, .kh, .kf')) continue
    const parent = el.parentElement?.closest('[data-id]')
    const r = el.getBoundingClientRect()
    const wt = el.dataset.widget_type || ''
    let settings = {}
    try { settings = JSON.parse(el.dataset.settings || '{}') } catch {}
    const animKeys = Object.keys(settings).filter((k) => /animation$|^motion_fx|sticky$|background_motion/.test(k) && settings[k] && settings[k] !== 'none')
    const p = primary(el, wt)
    const e = {
      id: el.dataset.id, et: el.dataset.element_type || '', wt, parent: parent?.dataset.id || null,
      vis: visible(el), x: Math.round(r.left), y: Math.round(r.top + sy), w: Math.round(r.width), h: Math.round(r.height),
      anim: animKeys.map((k) => `${k}=${settings[k]}`), animated: el.classList.contains('animated'), invisible: el.classList.contains('elementor-invisible'),
      hoverAnim: [...el.querySelectorAll('[class*="elementor-animation-"]')].map((n) => [...n.classList].find((c) => c.startsWith('elementor-animation-'))).slice(0, 2),
      st: style(el === p || !wt ? el : p),
    }
    if (wt) {
      e.text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 400)
      e.ct = e.text ? contrast(p) : null
      e.imgs = [...el.querySelectorAll('img')].slice(0, 6).map((i) => ({ src: base(i.currentSrc || i.src || i.dataset.src), ok: i.complete && i.naturalWidth > 0, bad: i.complete && i.naturalWidth === 0 && !!(i.currentSrc || i.src), nw: i.naturalWidth, rw: Math.round(i.getBoundingClientRect().width), alt: i.getAttribute('alt'), fit: getComputedStyle(i).objectFit }))
      e.links = [...el.querySelectorAll('a[href]')].slice(0, 8).map((a) => normHref(a.getAttribute('href')))
      e.svg = el.querySelectorAll('svg, i[class*="fa-"], .e-font-icon-svg').length
    }
    els.push(e)
  }
  const content = [...main.querySelectorAll('img')].filter((i) => !i.closest('header, footer, .kh, .kf'))
  const tapSmall = [...main.querySelectorAll('a[href], button, input, select, textarea')].filter((a) => {
    if (!visible(a) || a.closest('p, li') ) return false
    const r = a.getBoundingClientRect()
    return r.width < 24 || r.height < 24
  })
  const tinyText = new Set()
  for (const n of main.querySelectorAll('p, span, a, li, h1, h2, h3, h4, h5, h6, div')) {
    if (n.children.length || !n.textContent.trim() || !visible(n)) continue
    if (parseFloat(getComputedStyle(n).fontSize) < 12) tinyText.add(n.textContent.trim().slice(0, 40))
  }
  const fonts = [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/["']/g, '')} ${f.weight}`))].sort()
  const res = performance.getEntriesByType('resource')
  const nav = performance.getEntriesByType('navigation')[0]
  const header = document.querySelector('header')
  return {
    title: document.title, desc: document.querySelector('meta[name="description"]')?.content || '', canonical: document.querySelector('link[rel="canonical"]')?.href || '',
    robots: document.querySelector('meta[name="robots"]')?.content || '', lang: document.documentElement.lang, ogImage: base(document.querySelector('meta[property="og:image"]')?.content),
    h1: [...document.querySelectorAll('h1')].filter(visible).map((h) => h.textContent.replace(/\s+/g, ' ').trim().slice(0, 100)),
    headings: [...main.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map((h) => h.tagName).join(''),
    schema: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { const j = JSON.parse(s.textContent); return [].concat(j['@graph'] || j).map((x) => x['@type']).join(',') } catch { return 'invalid' } }),
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    wideEls: [...main.querySelectorAll('[data-id]')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 2 && visible(e) && !e.closest('.swiper, .elementor-widget-n-carousel, .e-n-carousel')).slice(0, 8).map((e) => e.dataset.id),
    height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, ...[...main.querySelectorAll('[data-id]')].map((e) => e.getBoundingClientRect().bottom + sy)), contentTop: Math.round(main.getBoundingClientRect().top + sy),
    broken: content.filter((i) => i.complete && i.naturalWidth === 0 && (i.currentSrc || i.src)).map((i) => (i.currentSrc || i.src).slice(0, 160)),
    noAlt: content.filter((i) => !i.hasAttribute('alt') && visible(i)).length,
    noLazy: content.filter((i) => i.getBoundingClientRect().top + sy > 1500 && i.loading !== 'lazy' && !i.dataset.src).length,
    oversized: content.filter((i) => i.naturalWidth > 0 && i.naturalWidth > i.getBoundingClientRect().width * devicePixelRatio * 2.5 && i.getBoundingClientRect().width > 50).map((i) => `${base(i.currentSrc || i.src)} ${i.naturalWidth}px for ${Math.round(i.getBoundingClientRect().width)}px`).slice(0, 10),
    emptyLinks: [...main.querySelectorAll('a')].filter((a) => visible(a) && (!a.getAttribute('href') || a.getAttribute('href') === '#')).map((a) => a.textContent.trim().slice(0, 40)).slice(0, 10),
    noName: [...main.querySelectorAll('a[href], button')].filter((a) => visible(a) && !a.textContent.trim() && !a.getAttribute('aria-label') && !a.querySelector('img[alt]:not([alt=""])') && !a.title).length,
    tapSmall: tapSmall.length, tapSmallList: tapSmall.slice(0, 8).map((a) => (a.textContent.trim() || a.getAttribute('aria-label') || a.tagName).slice(0, 30)),
    tinyText: [...tinyText].slice(0, 12), tinyCount: tinyText.size,
    stuckInvisible: [...main.querySelectorAll('.elementor-invisible')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.dataset.id),
    fonts,
    perf: { lcp: Math.round(window.__kc?.lcp || 0), cls: Math.round((window.__kc?.cls || 0) * 1000) / 1000, dcl: Math.round(nav?.domContentLoadedEventEnd || 0), load: Math.round(nav?.loadEventEnd || 0), requests: res.length, kb: Math.round(res.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024) + Math.round((nav?.transferSize || 0) / 1024), js: res.filter((r) => r.initiatorType === 'script').length },
    header: header ? { h: Math.round(header.getBoundingClientRect().height), pos: getComputedStyle(header).position } : null,
    els,
  }
}

/** Widget behaviour: carousels move, tabs switch, accordions open, counters count, videos play. */
async function interactions(pg) {
  const out = {}
  const ids = (sel) => pg.$$eval(sel, (ns) => ns.filter((n) => !n.closest('header, footer, .kh, .kf, [data-elementor-type="popup"]')).map((n) => n.closest('[data-id]')?.dataset.id).filter(Boolean))
  for (const id of [...new Set(await ids('.swiper, .e-n-carousel, .elementor-image-carousel-wrapper'))].slice(0, 8)) {
    const w = `[data-id="${id}"]`
    const r = { slides: await pg.$$eval(`${w} .swiper-slide`, (s) => s.length), init: (await pg.$$(`${w} .swiper-initialized, ${w}.swiper-initialized`)).length > 0 }
    const next = await pg.$(`${w} .elementor-swiper-button-next, ${w} .swiper-button-next, ${w} [class*="next"]`)
    const tf = () => pg.$eval(`${w} .swiper-wrapper`, (x) => x.style.transform + getComputedStyle(x).transform).catch(() => '')
    const before = await tf()
    if (next && (await next.isVisible())) {
      await next.scrollIntoViewIfNeeded().catch(() => {})
      await next.click({ timeout: 3000 }).catch(() => {})
      await pg.waitForTimeout(900)
      r.arrowMoves = before !== (await tf())
    } else {
      await pg.$eval(w, (x) => x.scrollIntoView({ block: 'center' })).catch(() => {})
      await pg.waitForTimeout(5500)
      r.autoMoves = before !== (await tf())
    }
    r.dots = (await pg.$$(`${w} .swiper-pagination-bullet`)).length
    out[`carousel:${id}`] = r
  }
  for (const id of [...new Set(await ids('.e-n-tabs, .elementor-tabs'))].slice(0, 6)) {
    const w = `[data-id="${id}"]`
    const titles = await pg.$$(`${w} .e-n-tab-title, ${w} .elementor-tab-desktop-title`)
    const r = { tabs: titles.length }
    const t = titles[1]
    if (t && (await t.isVisible())) {
      await t.scrollIntoViewIfNeeded().catch(() => {})
      await t.click({ timeout: 3000 }).catch(() => {})
      await pg.waitForTimeout(500)
      r.switches = (await t.getAttribute('aria-selected')) === 'true' || /active/.test((await t.getAttribute('class')) || '')
      r.panelShown = await pg.$$eval(`${w} [role="tabpanel"], ${w} .elementor-tab-content`, (ps) => ps.filter((p) => p.getBoundingClientRect().height > 0).length)
    }
    out[`tabs:${id}`] = r
  }
  for (const id of [...new Set(await ids('.e-n-accordion, .elementor-accordion, .elementor-toggle'))].slice(0, 6)) {
    const w = `[data-id="${id}"]`
    const title = await pg.$(`${w} summary, ${w} .elementor-tab-title`)
    const r = { items: (await pg.$$(`${w} summary, ${w} .elementor-tab-title`)).length }
    if (title && (await title.isVisible())) {
      const h0 = await pg.$eval(w, (x) => x.getBoundingClientRect().height)
      await title.scrollIntoViewIfNeeded().catch(() => {})
      await title.click({ timeout: 3000 }).catch(() => {})
      await pg.waitForTimeout(700)
      r.heightChange = Math.round((await pg.$eval(w, (x) => x.getBoundingClientRect().height)) - h0)
    }
    out[`accordion:${id}`] = r
  }
  for (const c of await pg.$$eval('.elementor-counter-number', (ns) => ns.map((n) => ({ id: n.closest('[data-id]')?.dataset.id, to: n.dataset.toValue, shown: n.textContent.trim() })))) out[`counter:${c.id}`] = c
  for (const id of [...new Set(await ids('.elementor-widget-video'))].slice(0, 4)) {
    const w = `[data-id="${id}"]`
    const r = { overlay: (await pg.$$(`${w} .elementor-custom-embed-image-overlay`)).length > 0, player: (await pg.$$(`${w} iframe, ${w} video`)).length > 0 }
    const ov = await pg.$(`${w} .elementor-custom-embed-image-overlay, ${w} .elementor-custom-embed-play`)
    if (ov && (await ov.isVisible())) {
      await ov.scrollIntoViewIfNeeded().catch(() => {})
      await ov.click({ timeout: 3000 }).catch(() => {})
      await pg.waitForTimeout(1500)
      r.playerAfterClick = (await pg.$$(`${w} iframe, ${w} video, .elementor-lightbox iframe, .elementor-lightbox video, dialog iframe`)).length > 0
      await pg.keyboard.press('Escape').catch(() => {})
    }
    out[`video:${id}`] = r
  }
  out.forms = await pg.$$eval('main form', (fs) => fs.filter((f) => !f.closest('header, footer, .kh, .kf')).map((f) => ({ id: f.closest('[data-id]')?.dataset.id, fields: f.querySelectorAll('input:not([type=hidden]), select, textarea').length, required: f.querySelectorAll('[required], [aria-required="true"]').length, labels: f.querySelectorAll('label').length, placeholders: f.querySelectorAll('[placeholder]').length, submit: (f.querySelector('[type=submit], button')?.textContent || '').trim().slice(0, 40) })))
  return out
}

/** Hover: how each visible button / link-box / card changes on hover. */
async function hovers(pg) {
  const targets = await pg.$$eval('main .elementor-button, main .elementor-widget-icon-box, main .elementor-widget-image-box, main .elementor-widget-call-to-action, main a.e-con, main .e-con[data-settings*="link"]', (ns) =>
    ns.filter((n) => !n.closest('header, footer, .kh, .kf')).map((n) => n.closest('[data-id]')?.dataset.id).filter(Boolean),
  )
  const out = {}
  const pick = (id) => `[data-id="${id}"] .elementor-button, [data-id="${id}"] .elementor-icon-box-wrapper, [data-id="${id}"] .elementor-image-box-wrapper, [data-id="${id}"] .elementor-cta, [data-id="${id}"]`
  for (const id of [...new Set(targets)].slice(0, 25)) {
    const h = await pg.$(pick(id))
    if (!h || !(await h.isVisible().catch(() => false))) continue
    const snap = () => h.evaluate((n) => { const all = [n, ...n.querySelectorAll('*')].slice(0, 12); return all.map((x) => { const s = getComputedStyle(x); return [s.backgroundColor, s.color, s.transform, s.boxShadow, s.borderColor, s.backgroundImage.slice(0, 60), s.opacity].join('|') }).join('#') })
    await h.scrollIntoViewIfNeeded().catch(() => {})
    await pg.mouse.move(5, 5)
    await pg.waitForTimeout(150)
    const a = await snap().catch(() => '')
    await h.hover({ timeout: 2000 }).catch(() => {})
    await pg.waitForTimeout(700)
    const b = await snap().catch(() => '')
    out[id] = { changes: a !== b, after: b.split('#')[0] }
  }
  await pg.mouse.move(5, 5)
  return out
}

/** Full page as a visitor sees it: one screen at a time, stitched (one-shot full-page captures come out blank on some WordPress pages). */
/**
 * Keyboard: Tab through the page (up to 60 stops). For each stop, the Elementor element it is in,
 * whether focus can be seen (outline, ring or a style change) and whether it is on screen; focus
 * stuck on one element (a trap) ends the walk.
 */
async function focusWalk(pg) {
  await pg.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur?.() })
  const stops = []
  let same = 0, last = null
  for (let n = 0; n < 60; n++) {
    await pg.keyboard.press('Tab')
    const s = await pg.evaluate(() => {
      const a = document.activeElement
      if (!a || a === document.body) return null
      const cs = getComputedStyle(a)
      const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none')
      const r = a.getBoundingClientRect()
      const host = a.closest('[data-id]')
      return { id: host?.dataset.id || '', tag: a.tagName.toLowerCase(), text: (a.getAttribute('aria-label') || a.textContent || a.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 40), visible: !!ring, onScreen: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden', key: (host?.dataset.id || '') + '|' + a.tagName + '|' + Math.round(r.x) + ',' + Math.round(r.y + scrollY) }
    })
    if (!s) break
    if (s.key === last) { if (++same >= 3) { stops.push({ ...s, trap: true }); break } } else same = 0
    last = s.key
    stops.push(s)
  }
  return stops
}

async function stitch(pg, file, height) {
  const sharp = require('sharp')
  const { width, height: vh } = pg.viewportSize()
  const total = Math.min(height, 40000)
  const tiles = []
  for (let y = 0; y < total; y += vh) {
    const at = await pg.evaluate((y) => { document.body.classList.remove('dialog-prevent-scroll'); document.querySelectorAll('.elementor-popup-modal').forEach((m) => m.remove()); window.scrollTo({ top: y, behavior: 'instant' }); return Math.round(scrollY) }, y)
    await pg.waitForTimeout(350)
    if (y > 0) await pg.evaluate(() => { for (const n of document.querySelectorAll('body *')) { const p = getComputedStyle(n).position; if ((p === 'fixed' || p === 'sticky') && !n.dataset.kcHid) { n.dataset.kcHid = n.style.visibility || '-'; n.style.setProperty('visibility', 'hidden', 'important') } } }).catch(() => {})
    tiles.push({ input: await pg.screenshot({ type: 'png' }), top: at, left: 0 })
    if (at + vh >= total) break
  }
  await pg.evaluate(() => document.querySelectorAll('[data-kc-hid]').forEach((n) => { n.style.visibility = n.dataset.kcHid === '-' ? '' : n.dataset.kcHid; delete n.dataset.kcHid })).catch(() => {})
  await pg.evaluate(() => window.scrollTo(0, 0))
  const H = Math.max(...tiles.map((t) => t.top + vh))
  await sharp({ create: { width, height: H, channels: 3, background: '#fff' }, limitInputPixels: false }).composite(tiles.reverse()).jpeg({ quality: 70 }).toFile(file)
}

async function visit(browser, site, vpName) {
  const ctx = await browser.newContext({ viewport: VIEWPORTS[vpName], deviceScaleFactor: 1, userAgent: vpName === 'mobile' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined, isMobile: vpName === 'mobile', hasTouch: TOUCH.has(vpName) })
  await ctx.addInitScript(INIT)
  const pg = await ctx.newPage()
  const errors = [], failed = []
  pg.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
  pg.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)))
  pg.on('response', (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url().slice(0, 160)}`))
  pg.on('requestfailed', (r) => !/googletagmanager|google-analytics|doubleclick|hubspot|hs-|clarity|linkedin|facebook|zoominfo|hotjar/.test(r.url()) && failed.push(`failed ${r.url().slice(0, 160)}`))
  const t0 = Date.now()
  const resp = await pg.goto(SITES[site] + PAGE, { waitUntil: 'domcontentloaded', timeout: 180000 })
  const status = resp?.status() ?? 0
  const finalUrl = pg.url()
  // kanerika.com runs its scripts only after a visitor interacts: act like one.
  await pg.mouse.move(200, 200).catch(() => {})
  await pg.mouse.move(400, 300).catch(() => {})
  await pg.waitForTimeout(3000)
  await pg.addStyleTag({ content: '.cmplz-cookiebanner,#cmplz-cookiebanner-container,.cmplz-soft-cookiewall,#hubspot-messages-iframe-container,.kc-adminbar,.elementor-popup-modal,.dialog-widget.elementor-popup-modal,[id^="elementor-popup-modal"],#chatbot-widget,dialog.kc-pop,[class*="chatbot"],iframe[title*="chat" i]{display:none!important}html,body{overflow-y:visible!important;height:auto!important;scroll-behavior:auto!important}*{scroll-behavior:auto!important}body.dialog-prevent-scroll{overflow:visible!important}' }).catch(() => {})
  await pg.evaluate(() => { document.querySelectorAll('.elementor-popup-modal, .dialog-lightbox-widget').forEach((m) => m.remove()); document.querySelectorAll('dialog[open]').forEach((d) => d.close()) }).catch(() => {})
  // Scroll through slowly: lazy images load, entrance animations run, counters count.
  await pg.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 350) {
      document.body.classList.remove('dialog-prevent-scroll')
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 160))
    }
  })
  await pg.waitForTimeout(2500)
  const stickyHeader = await pg.evaluate(() => { const h = document.querySelector('header'); if (!h) return null; const r = h.getBoundingClientRect(); return r.bottom > 0 && r.top >= -2 })
  await pg.evaluate(() => window.scrollTo(0, 0))
  await pg.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await pg.waitForTimeout(1500)
  const data = await pg.evaluate(collect)
  data.status = status
  data.finalUrl = finalUrl
  data.loadMs = Date.now() - t0
  data.stickyHeader = stickyHeader
  // Freeze movement for the screenshot (carousels mid-slide, marquee) so sides line up.
  await pg.addStyleTag({ content: '*,*::before,*::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important}' }).catch(() => {})
  await stitch(pg, path.join(OUT, `${site}-${vpName}.jpg`), data.height).catch((e) => errors.push('screenshot: ' + e.message.slice(0, 80)))
  await pg.addStyleTag({ content: '*,*::before,*::after{animation-play-state:running!important;transition:revert!important}' }).catch(() => {})
  await pg.evaluate(() => { document.querySelectorAll('.elementor-popup-modal').forEach((m) => m.remove()); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); document.body.classList.remove('dialog-prevent-scroll') }).catch(() => {})
  data.hover = vpName === 'desktop' ? await hovers(pg).catch((e) => ({ error: e.message.slice(0, 100) })) : {}
  data.focus = vpName === 'desktop' ? await focusWalk(pg).catch((e) => ({ error: e.message.slice(0, 100) })) : []
  data.widgets = await interactions(pg).catch((e) => ({ error: e.message.slice(0, 100) }))
  data.errors = [...new Set(errors)].slice(0, 30)
  data.failed = [...new Set(failed)].filter((f) => !/favicon|\/cdn-cgi\/|google|hubspot|hsforms|clarity|zoominfo|linkedin|facebook/.test(f)).slice(0, 30)
  await ctx.close()
  return data
}

;(async () => {
  if (!PAGE) throw new Error('give the page path, e.g. /about-us/')
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome' })
  for (const site of only) {
    for (const vp of Object.keys(VIEWPORTS)) {
      const t = Date.now()
      try {
        let d
        try { d = await visit(browser, site, vp) } catch (e) { console.log(`${site} ${vp}: retry after ${e.message.slice(0, 60)}`); d = await visit(browser, site, vp) }
        d.site = site
        d.base = SITES[site]
        d.viewport = vp
        fs.writeFileSync(path.join(OUT, `${site}-${vp}.json`), JSON.stringify(d))
        console.log(`${site} ${vp}: ${d.status} ${d.els.length} elements, ${d.errors.length} errors, ${Math.round((Date.now() - t) / 1000)}s`)
      } catch (e) {
        fs.writeFileSync(path.join(OUT, `${site}-${vp}.json`), JSON.stringify({ site, viewport: vp, error: e.message.slice(0, 300) }))
        console.log(`${site} ${vp}: ERROR ${e.message.slice(0, 200)}`)
      }
    }
  }
  await browser.close()
})().catch((e) => {
  console.error('ERR', e.message)
  process.exit(1)
})
