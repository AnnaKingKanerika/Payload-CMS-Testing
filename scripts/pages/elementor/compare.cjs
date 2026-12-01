/**
 * Visual check of migrated pages: the page content on kanerika.com vs the CMS site, per viewport.
 *   node scripts/pages/elementor/compare.cjs <outDir> <base> <path>:<wpId> [<path>:<wpId> …]
 * Writes <outDir>/<slug>-<viewport>.png (live | CMS side by side, scaled) and prints, per page and
 * viewport: content height on both sides and the share of pixels that differ.
 * kanerika.com is only read (a normal page view per page and viewport, one at a time).
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const [outDir, base, ...targets] = process.argv.slice(2)
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
]
const HIDE = `.cmplz-cookiebanner,#cmplz-cookiebanner-container,.cmplz-soft-cookiewall,[id*="hubspot"],#hubspot-messages-iframe-container,.kc-adminbar,.elementor-location-popup,.elementor-widget-n-carousel,.elementor-widget-image-carousel,.elementor-widget-testimonial-carousel{display:none!important}
*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}.elementor-invisible{visibility:visible!important}`

async function shoot(page, url, selector, whole = false) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 })
  await page.addStyleTag({ content: HIDE }).catch(() => {})
  // kanerika.com runs its scripts (Swiper carousels…) only after a visitor interacts: act like one.
  await page.mouse.move(200, 200).catch(() => {})
  await page.mouse.move(400, 300).catch(() => {})
  await page.keyboard.press('Shift').catch(() => {})
  await page.waitForTimeout(2500)
  // Scroll through so lazy images load, then back to the top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {})
  await page.waitForTimeout(1200)
  const el = await page.$(selector)
  if (!el) return null
  if (!whole) {
    const box = await el.boundingBox()
    return { png: await el.screenshot({ timeout: 120000 }), height: Math.round(box.height) }
  }
  // The CMS page can be split into several parts (page content, a shared Reusable Container such as
  // the "Get Started" form, the booking calendar): the content is the first part and the parts after it.
  const clip = await page.evaluate((sel) => {
    const first = document.querySelector(sel)?.closest('.kc-el')
    if (!first) return null
    const parts = [first]
    for (let n = first.nextElementSibling; n; n = n.nextElementSibling) if (n.getBoundingClientRect().height > 0) parts.push(n)
    const rects = parts.map((p) => p.getBoundingClientRect())
    const top = Math.min(...rects.map((r) => r.top)) + scrollY
    const bottom = Math.max(...rects.map((r) => r.bottom)) + scrollY
    return { x: 0, y: top, width: document.documentElement.clientWidth, height: bottom - top }
  }, selector)
  if (!clip) return null
  return { png: await page.screenshot({ clip, fullPage: true, timeout: 120000 }), height: Math.round(clip.height) }
}

;(async () => {
  fs.mkdirSync(outDir, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome' })
  const results = []
  for (const t of targets) {
    const [p, id] = t.split(':')
    const slug = p.replace(/^\/|\/$/g, '').replace(/\//g, '__') || 'home'
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 })
      const page = await ctx.newPage()
      const errors = []
      const liveShot = await shoot(page, `https://kanerika.com${p}`, `[data-elementor-id="${id}"].elementor-${id}`).catch((e) => (errors.push('live ' + e.message), null))
      page.removeAllListeners('pageerror')
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
      const cmsShot = await shoot(page, `${base}${p}`, `.kc-el .elementor-${id}`, true).catch((e) => (errors.push('cms ' + e.message), null))
      if (!liveShot || !cmsShot) {
        results.push({ page: p, viewport: vp.name, error: `missing ${!liveShot ? 'live' : ''} ${!cmsShot ? 'cms' : ''}`.trim(), errors })
        await ctx.close()
        continue
      }
      // Compare in the browser (no image library needed).
      const diff = await page.evaluate(
        async ({ a, b, w }) => {
          const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src })
          const [ia, ib] = await Promise.all([load(a), load(b)])
          const h = Math.max(ia.height, ib.height)
          const ca = document.createElement('canvas'), cb = document.createElement('canvas')
          ca.width = cb.width = w; ca.height = cb.height = h
          const xa = ca.getContext('2d'), xb = cb.getContext('2d')
          xa.fillStyle = xb.fillStyle = '#ff00ff'; xa.fillRect(0, 0, w, h); xb.fillRect(0, 0, w, h)
          xa.drawImage(ia, 0, 0); xb.drawImage(ib, 0, 0)
          const da = xa.getImageData(0, 0, w, h).data, db = xb.getImageData(0, 0, w, h).data
          let bad = 0
          for (let i = 0; i < da.length; i += 16) { // every 4th pixel
            const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])
            if (d > 60) bad++
          }
          // Side by side, scaled to 600px wide each.
          const scale = 600 / w
          const out = document.createElement('canvas')
          out.width = 1210; out.height = Math.min(Math.round(h * scale), 16000)
          const xo = out.getContext('2d'); xo.fillStyle = '#fff'; xo.fillRect(0, 0, out.width, out.height)
          xo.drawImage(ia, 0, 0, ia.width * scale, ia.height * scale)
          xo.drawImage(ib, 610, 0, ib.width * scale, ib.height * scale)
          return { pct: Math.round((bad / (da.length / 16)) * 1000) / 10, png: out.toDataURL('image/png') }
        },
        { a: 'data:image/png;base64,' + liveShot.png.toString('base64'), b: 'data:image/png;base64,' + cmsShot.png.toString('base64'), w: vp.width },
      )
      const file = path.join(outDir, `${slug}-${vp.name}.png`)
      fs.writeFileSync(file, Buffer.from(diff.png.split(',')[1], 'base64'))
      results.push({ page: p, viewport: vp.name, live: liveShot.height, cms: cmsShot.height, diffPct: diff.pct, errors: errors.filter((e) => !e.startsWith('live')), file })
      await ctx.close()
    }
  }
  await browser.close()
  for (const r of results) console.log(JSON.stringify(r))
})().catch((e) => { console.error('ERR', e.message); process.exit(1) })
