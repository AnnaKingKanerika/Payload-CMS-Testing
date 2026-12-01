// Dev: the migrated page's interactive widgets work (local site).  node interactions-test.cjs <path>
const { chromium } = require('playwright')
;(async () => {
  const p = process.argv[2]
  const b = await chromium.launch({ channel: 'chrome' })
  const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  const errors = []
  pg.on('pageerror', (e) => errors.push(e.message.slice(0, 160)))
  pg.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 160)))
  await pg.goto(`http://localhost:3000${p}`, { waitUntil: 'networkidle', timeout: 300000 })
  const r = {}
  // Accordion: opens; a second one closes the first (one open at a time).
  const items = await pg.$$('.kc-el details.e-n-accordion-item')
  if (items.length) {
    const s0 = await items[0].$('summary')
    await s0.scrollIntoViewIfNeeded()
    await s0.click()
    r.accordionOpen = await items[0].evaluate((d) => d.open)
    if (items[1]) {
      await (await items[1].$('summary')).click()
      await pg.waitForTimeout(200)
      r.firstClosedWhenSecondOpens = !(await items[0].evaluate((d) => d.open))
    }
  }
  // Carousels: laid out, and the arrow moves them.
  r.carousels = await pg.$$eval('.kc-el .elementor-widget-n-carousel', (ws) =>
    ws.map((w) => {
      const slides = w.querySelectorAll('.swiper-slide')
      return { slides: slides.length, slideWidth: slides[0] ? Math.round(slides[0].getBoundingClientRect().width) : 0, initialized: Boolean(w.querySelector('.swiper-initialized')) }
    }),
  )
  const next = await pg.$('.kc-el .elementor-swiper-button-next')
  if (next) {
    const widget = await next.evaluateHandle((n) => n.closest('.elementor-widget-n-carousel'))
    const before = await widget.evaluate((x) => x.querySelector('.swiper-wrapper').style.transform)
    await next.scrollIntoViewIfNeeded()
    await next.click()
    await pg.waitForTimeout(900)
    r.nextMoves = before !== (await widget.evaluate((x) => x.querySelector('.swiper-wrapper').style.transform))
  }
  // Tabs.
  const tabs = await pg.$$('.kc-el .e-n-tab-title')
  if (tabs[1]) {
    await tabs[1].scrollIntoViewIfNeeded()
    await tabs[1].click()
    r.tab2Selected = await tabs[1].getAttribute('aria-selected')
  }
  // Video: click the poster, the player appears.
  const overlays = await pg.$$('.kc-el .elementor-custom-embed-image-overlay')
  for (const overlay of overlays) {
    if (!(await overlay.isVisible())) continue
    await overlay.scrollIntoViewIfNeeded()
    await overlay.evaluate((o) => o.click())
    await pg.waitForTimeout(800)
    r.videoIframe = Boolean(await pg.$('.kc-el .elementor-video iframe'))
    break
  }
  r.errors = errors.slice(0, 8)
  console.log(JSON.stringify(r, null, 1))
  await b.close()
})()
