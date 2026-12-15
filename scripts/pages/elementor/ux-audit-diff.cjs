/**
 * Issue list from what ux-audit.cjs measured for one page: the CMS page vs the reference, element by
 * element (Elementor data-id). The reference for an element is test-web.kanerika.com when test-web has
 * the page and the element, else kanerika.com; an element only test-web has is left out (kanerika.com
 * dropped it). Same issue on desktop and mobile = one issue.
 * Scope: visual, UI/UX, animation and JavaScript only. --content adds the text, link, alt-text and
 * SEO checks (SEO always against kanerika.com).
 * Writes <dir>/issues.json and side-by-side crops <dir>/crops/<n>.jpg (reference | CMS).
 *
 *   node scripts/pages/elementor/ux-audit-diff.cjs <path> [--crops=40] [--content]
 */
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const args = process.argv.slice(2)
const PAGE = args.find((a) => a.startsWith('/'))
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')))
const slug = PAGE.replace(/^\/|\/$/g, '').replace(/\//g, '__') || 'home'
const DIR = path.resolve('wp-exports/import-log/ux-audit', slug)
const read = (f) => (fs.existsSync(path.join(DIR, f)) ? JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) : null)
const NAME = { prod: 'kanerika.com', testweb: 'test-web' }
const SEV = { High: 0, Medium: 1, Low: 2 }
// Content and SEO checks, left out unless --content is given.
const CONTENT = 'content' in opt
// Entrance (fade-in) animations are left out of the site on purpose, so their absence is not an issue.
const NO_ENTRANCE = /^(Entrance animation missing|Different entrance animation)/
const isContentCheck = (cat, msg) => cat === 'SEO' || /^Text (missing|differs)|^Link (target differs|missing)|alt (text|attribute)/.test(msg)

const rgb = (c) => (String(c).match(/[\d.]+/g) || []).map(Number)
const cdist = (a, b) => {
  const x = rgb(a), y = rgb(b)
  const ax = x[3] ?? 1, ay = y[3] ?? 1
  if (ax < 0.05 && ay < 0.05) return 0
  return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) + Math.abs(ax - ay) * 255
}
const hex = (c) => {
  const [r, g, b, a] = rgb(c)
  if (a !== undefined && a < 0.05) return 'transparent'
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('') + (a !== undefined && a < 1 ? ` (${Math.round(a * 100)}%)` : '')
}
const norm = (t) => (t || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ').replace(/\s([,.;:!?])/g, '$1').trim()
const short = (t, n = 60) => (t && t.length > n ? t.slice(0, n) + '…' : t || '')
const label = (e) => {
  const kind = e.wt ? e.wt.split('.')[0] : e.et || 'element'
  return e.text ? `${kind} “${short(e.text, 50)}”` : `${kind} #${e.id}`
}

function load(vp) {
  const s = { prod: read(`prod-${vp}.json`), testweb: read(`testweb-${vp}.json`), cms: read(`cms-${vp}.json`) }
  for (const k of Object.keys(s)) if (s[k]?.error || !s[k]?.els) s[k] = s[k]?.error ? s[k] : null
  return s
}

function diffViewport(vp, issues) {
  const S = load(vp)
  const add = (sev, cat, msg, extra = {}) => { if ((CONTENT || !isContentCheck(cat, msg)) && !NO_ENTRANCE.test(msg)) issues.push({ sev, cat, msg, vp, ...extra }) }
  const C = S.cms
  if (!C || C.error) return add('High', 'Page', `CMS page could not be read (${C?.error || 'no data'})`)
  const P = S.prod?.els ? S.prod : null
  const twPage = S.testweb?.els && S.testweb.status === 200 && new URL(S.testweb.finalUrl).pathname.replace(/\/?$/, '/') === PAGE ? S.testweb : null
  const byId = (d) => new Map((d?.els || []).map((e) => [e.id, e]))
  const cm = byId(C), pm = byId(P), tm = byId(twPage)
  // Top-level section of each element.
  const topOf = (m) => (e) => { let t = e; while (t.parent && m.get(t.parent)) t = m.get(t.parent); return t }
  const ctop = topOf(cm)
  const reported = new Set() // ids whose subtree is already covered by an issue

  const CAR = /carousel|slides|loop-carousel|media-carousel/
  const inCar = (m, e) => { for (let p = e.parent; p; p = m.get(p)?.parent) if (CAR.test(m.get(p)?.wt || '')) return true; return CAR.test(e.wt || '') }
  // On both → test-web's look; only on kanerika.com → kanerika.com; only on test-web → left out.
  const ref = (id) => (tm.has(id) && (pm.has(id) || !P) ? ['testweb', tm.get(id), tm, twPage] : pm.has(id) ? ['prod', pm.get(id), pm, P] : null)

  // Page-level, against kanerika.com for SEO and the visual reference for the rest.
  const R = twPage || P
  const rn = twPage ? 'testweb' : 'prod'
  if (C.status !== 200) add('High', 'Page', `CMS returns HTTP ${C.status}`)
  if (P) {
    if (vp === 'desktop') {
      if (norm(C.title) !== norm(P.title)) add('Medium', 'SEO', `Page title differs from kanerika.com`, { exp: P.title, got: C.title, ref: 'prod' })
      if (norm(C.desc) !== norm(P.desc)) add('Medium', 'SEO', `Meta description differs from kanerika.com`, { exp: short(P.desc, 160), got: short(C.desc, 160) || '(none)', ref: 'prod' })
      const cp = (u) => { try { return new URL(u).pathname.replace(/\/?$/, '/') } catch { return u } }
      if (cp(C.canonical) !== cp(P.canonical)) add('Medium', 'SEO', `Canonical path differs`, { exp: cp(P.canonical), got: cp(C.canonical) || '(none)', ref: 'prod' })
      if (/noindex/.test(P.robots) && !/noindex/.test(C.robots)) add('High', 'SEO', `Robots meta differs (index/noindex)`, { exp: P.robots, got: C.robots, ref: 'prod' })
      if (C.ogImage !== P.ogImage) add('Low', 'SEO', `Social share image (og:image) differs`, { exp: P.ogImage || '(none)', got: C.ogImage || '(none)', ref: 'prod' })
      const ps = P.schema.join(';'), cs = C.schema.join(';')
      if (ps !== cs) add('Low', 'SEO', `Structured data (JSON-LD) types differ`, { exp: ps || '(none)', got: cs || '(none)', ref: 'prod' })
      if (C.h1.length !== 1) add('Medium', 'SEO', `${C.h1.length} visible H1 headings on the page (should be exactly 1)`, { got: C.h1.join(' | ') })
      else if (P.h1.length && norm(C.h1[0]) !== norm(P.h1[0])) add('Medium', 'SEO', `H1 text differs from kanerika.com`, { exp: P.h1[0], got: C.h1[0], ref: 'prod' })
      if (P.headings !== C.headings) add('Low', 'SEO', `Heading outline (H1–H6 order) differs from kanerika.com`, { exp: short(P.headings, 120), got: short(C.headings, 120), ref: 'prod' })
      if (C.lang !== P.lang) add('Low', 'SEO', `html lang differs`, { exp: P.lang, got: C.lang, ref: 'prod' })
    }
  }
  if (R) {
    const hgt = (d) => Math.max(d.height, ...d.els.filter((e) => e.vis).map((e) => e.y + e.h))
    const rh0 = hgt(R), ch0 = hgt(C), hd = ch0 - rh0
    if (Math.abs(hd) > Math.max(150, rh0 * 0.04)) add('Medium', 'Layout', `Page is ${Math.abs(hd)}px ${hd > 0 ? 'taller' : 'shorter'} than ${NAME[rn]} (${rh0} → ${ch0}px)`, { ref: rn })
    if (R.header && C.header && Math.abs(R.header.h - C.header.h) > 6) add('Low', 'Header', `Header height ${C.header.h}px vs ${R.header.h}px`, { ref: rn })
    if (R.stickyHeader && !C.stickyHeader) add('Medium', 'Header', `Header does not stay visible on scroll (sticky on ${NAME[rn]})`, { ref: rn })
    const used = new Set(R.els.map((e) => e.st.ff))
    const lostFonts = R.fonts.filter((f) => used.has(f.split(' ')[0].toLowerCase()) && !C.fonts.includes(f) && !/eicons|font ?awesome|fa-|swiper|dashicons/i.test(f))
    if (lostFonts.length) add('Medium', 'Typography', `Fonts loaded on ${NAME[rn]} but not on CMS: ${lostFonts.slice(0, 6).join(', ')}`, { ref: rn })
    if (C.tapSmall > R.tapSmall && vp === 'mobile') add('Low', 'UX', `${C.tapSmall} tap targets smaller than 24px (reference ${R.tapSmall})`, { got: C.tapSmallList.join(' · ') })
    if (C.tinyCount > R.tinyCount) add('Low', 'Typography', `${C.tinyCount} text items under 12px (reference ${R.tinyCount})`, { got: C.tinyText.slice(0, 6).join(' · ') })
    if (C.perf.lcp > 2500 && C.perf.lcp > R.perf.lcp * 1.2) add(C.perf.lcp > 4000 ? 'High' : 'Medium', 'Performance', `Largest Contentful Paint ${(C.perf.lcp / 1000).toFixed(1)}s (reference ${(R.perf.lcp / 1000).toFixed(1)}s)`, { ref: rn })
    if (C.perf.cls > 0.1 && C.perf.cls > R.perf.cls) add('Medium', 'Performance', `Layout shift (CLS) ${C.perf.cls} (reference ${R.perf.cls}); content jumps while loading`, { ref: rn })
    if (C.perf.kb > R.perf.kb * 1.3 && C.perf.kb - R.perf.kb > 500) add('Low', 'Performance', `Page weight ${C.perf.kb} KB vs ${R.perf.kb} KB`, { ref: rn })
  }
  // Keyboard (desktop): focus that cannot be seen, focus stuck on one element, or far fewer stops.
  if (R && vp === 'desktop' && Array.isArray(C.focus) && Array.isArray(R.focus) && C.focus.length) {
    const label = (f) => `${f.tag}${f.text ? ` "${f.text}"` : ''}${f.id ? ` (${f.id})` : ''}`
    const rSeen = new Set(R.focus.filter((f) => f.visible).map((f) => f.id + f.tag + f.text))
    const hidden = C.focus.filter((f) => !f.visible && f.onScreen && rSeen.has(f.id + f.tag + f.text))
    if (hidden.length) add('Medium', 'Accessibility', `${hidden.length} element(s) show no focus ring when reached with Tab (visible on ${NAME[rn]})`, { got: hidden.slice(0, 8).map(label).join(' · '), ref: rn })
    const off = C.focus.filter((f) => !f.onScreen)
    const rOff = R.focus.filter((f) => !f.onScreen).length
    if (off.length > rOff) add('Low', 'Accessibility', `${off.length} Tab stop(s) on hidden elements (reference ${rOff}): focus disappears`, { got: off.slice(0, 8).map(label).join(' · '), ref: rn })
    const trap = C.focus.find((f) => f.trap)
    if (trap && !R.focus.some((f) => f.trap)) add('High', 'Accessibility', `Keyboard focus gets stuck (Tab does not move on)`, { got: label(trap), ref: rn })
    if (C.focus.length < 60 && R.focus.length >= C.focus.length + 10) add('Low', 'Accessibility', `Only ${C.focus.length} Tab stops vs ${R.focus.length} on ${NAME[rn]}: some controls cannot be reached by keyboard`, { ref: rn })
  }
  if (C.overflowX > 1) add('High', 'Layout', `Page scrolls sideways: ${C.overflowX}px wider than the screen`, { got: C.wideEls.length ? `widest elements: ${C.wideEls.join(', ')}` : '' })
  for (const b of C.broken) add('High', 'Image', `Broken image`, { got: b })
  if (C.noAlt) add('Low', 'Accessibility', `${C.noAlt} content images without an alt attribute`)
  if (C.noName) add('Low', 'Accessibility', `${C.noName} links/buttons with no text or label (screen readers announce nothing)`)
  for (const t of C.emptyLinks) add('Medium', 'Link', `Link goes nowhere (href empty or "#")`, { got: t || '(no text)' })
  if (C.stuckInvisible.length) add('High', 'Animation', `${C.stuckInvisible.length} elements stay invisible (entrance animation never ran)`, { got: C.stuckInvisible.join(', ') })
  for (const e of C.errors.filter((e) => !/hubspot|hsforms|gtag|google|clarity|zoominfo|linkedin|facebook|Failed to load resource/i.test(e))) add('High', 'JavaScript', `JS error on the page`, { got: e })
  for (const f of C.failed) add(/^5|failed/.test(f) ? 'High' : 'Medium', 'Network', `Request failed`, { got: f })
  if (C.oversized.length) add('Low', 'Performance', `${C.oversized.length} images much larger than shown`, { got: C.oversized.slice(0, 4).join(' · ') })

  // Element by element.
  const isDesc = (e, m) => { for (let p = e.parent; p; p = m.get(p)?.parent) if (reported.has(p)) return true; return false }
  for (const [id, c0] of [...pm, ...tm]) {
    const r = ref(id)
    if (!r || r[1] !== c0) continue // handle each id once, with its reference
    const [rk, e, rm, rd] = r
    const c = cm.get(id)
    const where = { id, el: label(e), ref: rk }
    const pe = rk === 'testweb' ? pm.get(id) : null // kanerika.com's newer content for the same element
    const sameAsProd = (f) => pe && c && f(pe) === f(c)
    const box = (x, d) => (x ? { x: x.x, y: x.y, w: x.w, h: x.h, site: d } : null)
    // A hidden element has no box: show where it should be (its nearest visible ancestor).
    const shown = (x, m) => { let n = x; while (n && !n.vis) n = m.get(n.parent); return n }
    const rects = { rr: box(shown(e, rm), rk), cr: box(c ? shown(c, cm) : null, 'cms') }
    if (isDesc(e, rm)) { reported.add(id); continue }
    if (!e.vis && !c?.vis) continue
    if (!c && pe && !pe.vis) { reported.add(id); continue } // kanerika.com hides it now too
    if (!c && /^form/.test(e.wt)) continue // Elementor forms are replaced by Form Builder forms: compared under Form
    if (!c) {
      if (e.vis && e.h > 4) { add(e.wt || !e.parent ? 'High' : 'Medium', 'Content', `${e.parent ? 'Element' : 'Section'} missing on CMS`, { ...where, ...rects }); reported.add(id) }
      continue
    }
    const carNow = inCar(rm, e) || inCar(cm, c)
    if (e.vis !== c.vis && carNow) continue // slides off screen / rotating
    if (e.vis !== c.vis) {
      if (!sameAsProd((x) => x.vis)) {
        if (e.vis) add('High', 'Content', `Visible on ${NAME[rk]} but hidden on CMS`, { ...where, ...rects })
        else if (c.h > 10) add('Medium', 'Content', `Shown on CMS but hidden on ${NAME[rk]}`, { ...where, ...rects })
      }
      reported.add(id)
      continue
    }
    const car = inCar(rm, e) || inCar(cm, c)
    const topLevel = !e.parent || !rm.get(e.parent)
    const dw = c.w - e.w, dh = c.h - e.h
    if (topLevel) {
      if (Math.abs(dh) > Math.max(24, e.h * 0.06)) add(Math.abs(dh) > e.h * 0.25 ? 'Medium' : 'Low', 'Layout', `Section height ${c.h}px vs ${e.h}px (${dh > 0 ? '+' : ''}${dh})`, { ...where, ...rects })
    } else if (e.wt && !car) {
      const bigW = Math.abs(dw) > Math.max(12, e.w * 0.06), bigH = Math.abs(dh) > Math.max(12, e.h * 0.1)
      if (bigW || bigH) add(Math.abs(dw) > e.w * 0.3 || Math.abs(dh) > e.h * 0.5 ? 'Medium' : 'Low', 'Layout', `Size ${c.w}×${c.h} vs ${e.w}×${e.h}`, { ...where, ...rects })
      const rt = rm.get(topOf(rm)(e).id), ct = ctop(c)
      if (rt && ct) {
        const dx = (c.x - ct.x) - (e.x - rt.x)
        if (Math.abs(dx) > 16 && !bigW) add('Low', 'Layout', `Shifted ${Math.abs(dx)}px ${dx > 0 ? 'right' : 'left'} inside its section`, { ...where, ...rects })
      }
    } else if (!car && Math.abs(dw) > Math.max(12, e.w * 0.06)) add('Low', 'Layout', `Column/box width ${c.w}px vs ${e.w}px`, { ...where, ...rects })

    const squash = (t) => norm(t).replace(/[\s\u00a0]/g, '')
    const wrapper = /^template|carousel|slides/.test(e.wt)
    if (e.wt && !wrapper && squash(e.text) !== squash(c.text) && !sameAsProd((x) => squash(x.text))) {
      if (!c.text) add('High', 'Content', `Text missing`, { ...where, exp: short(e.text, 160), ...rects })
      else add('Medium', 'Content', `Text differs`, { ...where, exp: short(e.text, 160), got: short(c.text, 160), ...rects })
    }
    // Styles.
    const a = e.st, b = c.st, ds = []
    if (e.wt && e.text) {
      if (a.ff !== b.ff) ds.push(`font ${b.ff} vs ${a.ff}`)
      if (Math.abs(a.fs - b.fs) >= 1) ds.push(`size ${b.fs}px vs ${a.fs}px`)
      if (a.fw !== b.fw) ds.push(`weight ${b.fw} vs ${a.fw}`)
      if (typeof a.lh === 'number' && typeof b.lh === 'number' ? Math.abs(a.lh - b.lh) > 2 : a.lh !== b.lh) ds.push(`line-height ${b.lh} vs ${a.lh}`)
      if (Math.abs(a.ls - b.ls) > 0.3) ds.push(`letter-spacing ${b.ls} vs ${a.ls}`)
      if (a.tt !== b.tt) ds.push(`text-transform ${b.tt} vs ${a.tt}`)
      if (a.ta !== b.ta && !/start|left/.test(a.ta + b.ta.replace(/start|left/, ''))) ds.push(`align ${b.ta} vs ${a.ta}`)
      if (cdist(a.c, b.c) > 30) ds.push(`colour ${hex(b.c)} vs ${hex(a.c)}`)
    }
    if (ds.length) add(ds.some((d) => /^(font|size|colour)/.test(d)) ? 'Medium' : 'Low', 'Typography', ds.join('; '), { ...where, ...rects })
    const bx = []
    if (cdist(a.bg, b.bg) > 30) bx.push(`background ${hex(b.bg)} vs ${hex(a.bg)}`)
    if (a.bgi !== b.bgi && (a.bgi || b.bgi)) bx.push(`background image ${b.bgi || 'none'} vs ${a.bgi || 'none'}`)
    if (!!a.grad !== !!b.grad) bx.push(`gradient ${b.grad ? 'present' : 'missing'}`)
    if (a.br !== b.br) bx.push(`corner radius ${b.br} vs ${a.br}`)
    const pd = a.pad.map((v, i) => Math.abs(v - b.pad[i]))
    if (Math.max(...pd) > 4) bx.push(`padding ${b.pad.join('/')} vs ${a.pad.join('/')}`)
    if (Math.abs(a.bw - b.bw) > 0.5 || (a.bw > 0 && cdist(a.bc, b.bc) > 30)) bx.push(`border ${b.bw}px ${hex(b.bc)} vs ${a.bw}px ${hex(a.bc)}`)
    if (!!a.sh !== !!b.sh) bx.push(`shadow ${b.sh ? 'added' : 'missing'}`)
    if (Math.abs(a.op - b.op) > 0.1) bx.push(`opacity ${b.op} vs ${a.op}`)
    if (!e.wt) {
      if (a.fd !== b.fd && a.d === 'flex' && b.d === 'flex') bx.push(`direction ${b.fd} vs ${a.fd}`)
      if (a.gap !== b.gap && a.d === 'flex') bx.push(`gap ${b.gap} vs ${a.gap}`)
      if (a.jc !== b.jc && a.d === 'flex') bx.push(`justify ${b.jc} vs ${a.jc}`)
      if (a.ai !== b.ai && a.d === 'flex') bx.push(`align-items ${b.ai} vs ${a.ai}`)
    }
    if (bx.length) add(bx.some((d) => /^(background|gradient|direction)/.test(d)) ? 'Medium' : 'Low', 'Visual', bx.join('; '), { ...where, ...rects })
    // Images, icons, links.
    const unq = (s) => (s || '').replace(/-\d+$/, '')
    if (car && !wrapper) {
      const cs = new Set((c.imgs || []).map((x) => unq(x.src))), lostImgs = (e.imgs || []).filter((x) => x.src && !cs.has(unq(x.src)))
      if (lostImgs.length && (c.imgs || []).length) add('Low', 'Image', `Carousel shows different images`, { ...where, exp: lostImgs.map((x) => x.src).join(', '), ...rects })
      for (const ci of (c.imgs || []).filter((x) => x.bad)) add('High', 'Image', `Image does not load`, { ...where, got: ci.src, ...rects })
    }
    for (const [i, im] of (car || wrapper ? [] : e.imgs || []).entries()) {
      const ci = c.imgs?.[i]
      if (!ci) { add('High', 'Image', `Image missing`, { ...where, exp: im.src, ...rects }); continue }
      if ((ci.bad ?? (!ci.ok && im.ok)) && im.ok) add('High', 'Image', `Image does not load`, { ...where, exp: im.src, got: ci.src, ...rects })
      else if (unq(ci.src) !== unq(im.src) && !(pe && unq(pe.imgs?.[i]?.src) === unq(ci.src)) && im.src && ci.src && im.src !== 'data-uri' && ci.src !== 'data-uri') add('Medium', 'Image', `Different image`, { ...where, exp: im.src, got: ci.src, ...rects })
      if (im.alt && !ci.alt) add('Low', 'Accessibility', `Image alt text lost`, { ...where, exp: im.alt, ...rects })
      if (im.fit !== ci.fit && !wrapper) add('Low', 'Image', `Image fit ${ci.fit} vs ${im.fit} (may stretch or crop)`, { ...where, ...rects })
    }
    if (e.svg && !c.svg) add('Medium', 'Visual', `Icons missing (${e.svg} on reference)`, { ...where, ...rects })
    const rl = new Set(wrapper ? [] : e.links || []), cl = new Set(c.links || [])
    const lost = sameAsProd((x) => (x.links || []).join(' ')) ? [] : [...rl].filter((l) => !cl.has(l)), extra = [...cl].filter((l) => !rl.has(l))
    if (lost.length) add('Medium', 'Link', extra.length ? `Link target differs` : `Link missing`, { ...where, exp: lost.slice(0, 3).join(' '), got: extra.slice(0, 3).join(' ') || '(none)', ...rects })
    // Animation.
    const entr = (x) => x.anim.find((k) => /^_?animation=/.test(k))
    if (entr(e) && e.animated && !entr(c)) add('Medium', 'Animation', `Entrance animation missing (${entr(e).split('=')[1]})`, { ...where, ...rects })
    else if (entr(e) && entr(c) && entr(e) !== entr(c)) add('Low', 'Animation', `Different entrance animation: ${entr(c)} vs ${entr(e)}`, { ...where, ...rects })
    for (const k of e.anim.filter((k) => !/^_?animation=/.test(k))) if (!c.anim.some((x) => x.split('=')[0] === k.split('=')[0])) add('Medium', 'Animation', `Effect missing: ${k}`, { ...where, ...rects })
    for (const h of e.hoverAnim) if (!c.hoverAnim.includes(h)) add('Low', 'Animation', `Hover animation missing (${h.replace('elementor-animation-', '')})`, { ...where, ...rects })
    const rh = rd.hover?.[id], ch = C.hover?.[id]
    if (rh?.changes && ch && !ch.changes) add('Medium', 'Hover', `No hover effect (changes on ${NAME[rk]})`, { ...where, ...rects })
    else if (rh?.changes && ch?.changes) {
      const [rb, rc] = rh.after.split('|'), [cb, cc] = ch.after.split('|')
      if (cdist(rb, cb) > 40 || cdist(rc, cc) > 40) add('Low', 'Hover', `Hover colours differ: ${hex(cb)}/${hex(cc)} vs ${hex(rb)}/${hex(rc)}`, { ...where, ...rects })
    } else if (rh && !rh.changes && ch?.changes) add('Low', 'Hover', `Hover effect on CMS that ${NAME[rk]} does not have`, { ...where, ...rects })
    // Contrast regression.
    const need = (x) => (x.st.fs >= 24 || (x.st.fs >= 18.6 && +x.st.fw >= 700) ? 3 : 4.5)
    if (c.ct && e.ct && c.ct < need(c) && e.ct >= need(e)) add('Medium', 'Accessibility', `Low text contrast ${c.ct}:1 (reference ${e.ct}:1)`, { ...where, ...rects })
  }
  // Widget behaviour.
  for (const [key, rw] of Object.entries((twPage || P)?.widgets || {})) {
    if (key === 'forms' || key === 'error') continue
    const id = key.split(':')[1]
    const r = ref(id)
    if (!r) continue
    const rwid = r[3].widgets?.[key] || rw
    const cw = C.widgets?.[key]
    const e = r[1], c = cm.get(id)
    const where = { id, el: label(e), ref: r[0], rr: { x: e.x, y: e.y, w: e.w, h: e.h, site: r[0] }, cr: c ? { x: c.x, y: c.y, w: c.w, h: c.h, site: 'cms' } : null }
    if (!c || !c.vis) continue
    const kind = key.split(':')[0]
    if (!cw) { if (kind !== 'counter') add('High', 'JavaScript', `${kind} widget not working on CMS (not found/initialised)`, where); continue }
    if (kind === 'carousel') {
      if (rwid.init && !cw.init) add('High', 'JavaScript', `Carousel not initialised`, where)
      if (rwid.arrowMoves && cw.arrowMoves === false) add('High', 'JavaScript', `Carousel arrow does not move the slides`, where)
      if (rwid.arrowMoves && cw.arrowMoves === undefined && !cw.autoMoves) add('Medium', 'JavaScript', `Carousel has no working arrows`, where)
      if (rwid.autoMoves && cw.autoMoves === false) add('Medium', 'Animation', `Carousel does not autoplay`, where)
      if (rwid.dots && !cw.dots) add('Low', 'UX', `Carousel pagination dots missing`, where)
    }
    if (kind === 'tabs') {
      if (rwid.switches && !cw.switches) add('High', 'JavaScript', `Tabs do not switch when clicked`, where)
      if (rwid.tabs !== cw.tabs) add('Medium', 'Content', `${cw.tabs} tabs vs ${rwid.tabs}`, where)
    }
    if (kind === 'accordion') {
      if (rwid.heightChange > 5 && !(cw.heightChange > 5 || cw.heightChange < -5)) add('High', 'JavaScript', `Accordion/toggle does not open when clicked`, where)
      if (rwid.items !== cw.items) add('Medium', 'Content', `${cw.items} accordion items vs ${rwid.items}`, where)
    }
    if (kind === 'counter' && cw.to && norm(cw.shown).replace(/,/g, '') !== String(cw.to)) add('Medium', 'Animation', `Counter stuck at “${cw.shown}” (should count to ${cw.to})`, where)
    if (kind === 'video' && rwid.playerAfterClick && cw.playerAfterClick === false) add('High', 'JavaScript', `Video does not play when clicked`, where)
  }
  const rf = (twPage || P)?.widgets?.forms || [], cf = C.widgets?.forms || []
  if (rf.length > cf.length) add('High', 'Form', `${rf.length - cf.length} form(s) missing (${rf.length} on reference)`)
  for (const [i, f] of rf.entries()) {
    const g = cf[i]
    if (!g) continue
    if (f.fields !== g.fields) add('Medium', 'Form', `Form has ${g.fields} fields vs ${f.fields}`, { got: g.submit })
    if (norm(f.submit) !== norm(g.submit)) add('Low', 'Form', `Submit button text differs`, { exp: f.submit, got: g.submit })
    if (g.labels === 0 && g.placeholders < g.fields) add('Low', 'Accessibility', `Form fields without labels or placeholders`)
  }
}

;(async () => {
  const raw = []
  const VPS = ['desktop', 'tablet', 'tabletp', 'mobile'].filter((vp) => fs.existsSync(path.join(DIR, `cms-${vp}.json`)))
  for (const vp of VPS) diffViewport(vp, raw)
  // Same issue on several viewports → one, listing them.
  const map = new Map()
  for (const i of raw) {
    const k = [i.cat, i.id || '', i.msg, i.exp || '', i.got || ''].join('|')
    const m = map.get(k)
    if (m) { if (!m.vps.includes(i.vp)) m.vps.push(i.vp); continue }
    map.set(k, { ...i, vps: [i.vp] })
  }
  for (const m of map.values()) m.vp = m.vps.join(' + ')
  const issues = [...map.values()].sort((a, b) => SEV[a.sev] - SEV[b.sev] || (a.rr?.y ?? -1) - (b.rr?.y ?? -1))
  // Crops: reference | CMS, around the element.
  const cropDir = path.join(DIR, 'crops')
  fs.rmSync(cropDir, { recursive: true, force: true })
  fs.mkdirSync(cropDir, { recursive: true })
  const max = Number(opt.crops || 40)
  const meta = {}
  const metaOf = async (f) => (meta[f] ??= fs.existsSync(f) ? await sharp(f, { limitInputPixels: false }).metadata() : null)
  const cut = async (site, vp, r) => {
    const f = path.join(DIR, `${site}-${vp}.jpg`)
    const m = await metaOf(f)
    if (!m || !r) return null
    const pad = 40
    const left = Math.max(0, r.x - pad), top = Math.max(0, r.y - pad)
    const width = Math.min(m.width - left, r.w + pad * 2), height = Math.min(m.height - top, Math.min(r.h, 900) + pad * 2)
    if (width < 20 || height < 20 || top >= m.height) return null
    return sharp(f, { limitInputPixels: false }).extract({ left, top, width: Math.round(width), height: Math.round(height) }).resize({ width: Math.min(560, Math.round(width)), withoutEnlargement: true }).jpeg({ quality: 72 }).toBuffer({ resolveWithObject: true })
  }
  const tag = (text, w) => Buffer.from(`<svg width="${w}" height="26"><rect width="100%" height="100%" fill="#1f2937"/><text x="8" y="18" font-family="Arial" font-size="14" fill="#fff">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`)
  let n = 0
  for (const i of issues) {
    if (n >= max || !(i.rr || i.cr)) continue
    const vp = i.vps[0]
    const a = await cut(i.rr?.site, vp, i.rr).catch(() => null)
    const b = await cut('cms', vp, i.cr).catch(() => null)
    if (!a && !b) continue
    const wa = a?.info.width || 0, wb = b?.info.width || 0
    const h = Math.max(a?.info.height || 0, b?.info.height || 0) + 26
    const W = (wa || 200) + (wb || 200) + 12
    const parts = []
    parts.push({ input: tag(`${NAME[i.rr?.site] || 'reference'}`, wa || 200), left: 0, top: 0 })
    if (a) parts.push({ input: a.data, left: 0, top: 26 })
    parts.push({ input: tag(b ? 'CMS' : 'CMS (missing)', wb || 200), left: (wa || 200) + 12, top: 0 })
    if (b) parts.push({ input: b.data, left: (wa || 200) + 12, top: 26 })
    const file = `crops/${++n}.jpg`
    await sharp({ create: { width: W, height: h, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 72 }).toFile(path.join(DIR, file))
    i.shot = file
  }
  // Section by section, reference | CMS, for the visual review.
  const secDir = path.join(DIR, 'sections')
  fs.rmSync(secDir, { recursive: true, force: true })
  fs.mkdirSync(secDir, { recursive: true })
  const sections = []
  for (const vp of VPS) {
    const S = load(vp)
    const C = S.cms
    if (!C?.els) continue
    const tw = S.testweb?.els && S.testweb.status === 200 ? S.testweb : null
    const cm = new Map(C.els.map((e) => [e.id, e]))
    const pmap = new Map((S.prod?.els || []).map((e) => [e.id, e]))
    const tmap = new Map((tw?.els || []).map((e) => [e.id, e]))
    // Top-level sections of the CMS page in order (its layout decides the order).
    const tops = C.els.filter((e) => e.vis && e.h > 20 && (!e.parent || !cm.get(e.parent)))
    for (const c of tops) {
      const site = tmap.get(c.id)?.vis && (pmap.has(c.id) || !pmap.size) ? 'testweb' : pmap.get(c.id)?.vis ? 'prod' : null
      const r = site ? (site === 'testweb' ? tmap : pmap).get(c.id) : null
      const W = vp === 'desktop' ? 640 : vp === 'mobile' ? 300 : 480
      const piece = async (siteName, x) => {
        if (!x) return null
        const f = path.join(DIR, `${siteName}-${vp}.jpg`)
        const m = await metaOf(f)
        if (!m || x.y >= m.height) return null
        const height = Math.min(m.height - x.y, Math.min(x.h, 2400))
        return sharp(f, { limitInputPixels: false }).extract({ left: 0, top: Math.round(x.y), width: m.width, height: Math.round(height) }).resize({ width: W }).jpeg({ quality: 70 }).toBuffer({ resolveWithObject: true })
      }
      const a = await piece(site, r).catch(() => null), b = await piece('cms', c).catch(() => null)
      if (!b) continue
      const h = Math.max(a?.info.height || 0, b.info.height) + 26
      const file = `sections/${vp}-${sections.filter((x) => x.vp === vp).length + 1}.jpg`
      await sharp({ create: { width: W * 2 + 12, height: h, channels: 3, background: '#ffffff' } })
        .composite([{ input: tag(site ? NAME[site] : 'not on kanerika.com / test-web', W), left: 0, top: 0 }, ...(a ? [{ input: a.data, left: 0, top: 26 }] : []), { input: tag('CMS', W), left: W + 12, top: 0 }, { input: b.data, left: W + 12, top: 26 }])
        .jpeg({ quality: 70 }).toFile(path.join(DIR, file))
      sections.push({ vp, id: c.id, ref: site, file, issues: issues.filter((i) => i.vp.includes(vp) && i.id && (i.id === c.id || (() => { for (let e = cm.get(i.id); e; e = cm.get(e.parent)) if (e.id === c.id) return true })())).length })
    }
  }
  fs.writeFileSync(path.join(DIR, 'sections.json'), JSON.stringify(sections, null, 1))
  fs.writeFileSync(path.join(DIR, 'issues.json'), JSON.stringify(issues, null, 1))
  const count = (s) => issues.filter((i) => i.sev === s).length
  console.log(`${PAGE}: ${issues.length} issues (High ${count('High')}, Medium ${count('Medium')}, Low ${count('Low')}), ${n} crops`)
  const byCat = {}
  for (const i of issues) byCat[i.cat] = (byCat[i.cat] || 0) + 1
  console.log(JSON.stringify(byCat))
})()
