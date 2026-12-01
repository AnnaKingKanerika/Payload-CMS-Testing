/**
 * Where a migrated page differs from kanerika.com: every Elementor element's position and size on
 * both sides; prints only elements whose height or offset differs (first ones first).
 *   node scripts/pages/elementor/metrics.cjs <path> <wpId> [width=1440] [limit=15]
 */
const { chromium } = require('playwright')
;(async () => {
  const [p, id, width = '1440', limit = '15'] = process.argv.slice(2)
  const b = await chromium.launch({ channel: 'chrome' })
  const pg = await (await b.newContext({ viewport: { width: Number(width), height: 900 } })).newPage()
  const HIDE = '.cmplz-cookiebanner,#cmplz-cookiebanner-container{display:none!important}*{animation-duration:0s!important;transition:none!important}.elementor-invisible{visibility:visible!important}'
  const read = async (url, sel) => {
    await pg.goto(url, { waitUntil: 'networkidle', timeout: 180000 })
    await pg.addStyleTag({ content: HIDE })
    await pg.waitForTimeout(800)
    return pg.evaluate((sel) => {
      const root = document.querySelector(sel)
      if (!root) return {}
      const top = root.getBoundingClientRect().top
      const out = {}
      root.querySelectorAll('[data-id]').forEach((e) => {
        const r = e.getBoundingClientRect()
        const cs = getComputedStyle(e)
        out[e.dataset.id] = { y: Math.round(r.top - top), h: Math.round(r.height), w: Math.round(r.width), type: e.dataset.widget_type || e.dataset.element_type, pad: `${cs.paddingTop} ${cs.paddingBottom}`, mar: `${cs.marginTop} ${cs.marginBottom}`, disp: cs.display }
      })
      return out
    }, sel)
  }
  const live = await read(`https://kanerika.com${p}`, `[data-elementor-id="${id}"].elementor-${id}`)
  const cms = await read(`http://localhost:3000${p}`, `.kc-el .elementor-${id}`)
  let shown = 0
  for (const [k, l] of Object.entries(live)) {
    const c = cms[k]
    if (!c) { if (l.h > 0 && shown++ < Number(limit)) console.log(`MISSING ${k} ${l.type} h=${l.h}`); continue }
    if (Math.abs(l.h - c.h) > 2 || Math.abs(l.w - c.w) > 2) {
      if (shown++ < Number(limit)) console.log(`${k} ${l.type}: live y=${l.y} h=${l.h} w=${l.w} pad=${l.pad} mar=${l.mar} ${l.disp} | cms y=${c.y} h=${c.h} w=${c.w} pad=${c.pad} mar=${c.mar} ${c.disp}`)
    }
  }
  console.log(`elements live ${Object.keys(live).length}, cms ${Object.keys(cms).length}, differing shown ${shown}`)
  await b.close()
})()
