/**
 * Clicks through every tab of every tabs widget on a migrated page and screenshots each state,
 * listing images inside the shown panel that did not load.
 *   node scripts/pages/elementor/tab-shots.cjs <path> <outDir> [base=http://localhost:3000]
 */
const { chromium } = require('playwright')
;(async () => {
  const [p, out, base = 'http://localhost:3000'] = process.argv.slice(2)
  const b = await chromium.launch({ channel: 'chrome' })
  const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  await pg.goto(`${base}${p}`, { waitUntil: 'networkidle', timeout: 300000 })
  const widgets = pg.locator('.kc-el .elementor-widget-n-tabs')
  const count = await widgets.count()
  for (let w = 0; w < count; w++) {
    const widget = widgets.nth(w)
    const titles = widget.locator('.e-n-tabs-heading > .e-n-tab-title:visible')
    const n = await titles.count()
    for (let i = 0; i < n; i++) {
      await titles.nth(i).scrollIntoViewIfNeeded()
      await titles.nth(i).click()
      await pg.waitForTimeout(1200)
      const broken = await widget.evaluate((el) =>
        [...el.querySelectorAll('.e-n-tabs-content > .e-active img')]
          .filter((img) => img.getBoundingClientRect().width > 0 && (!img.complete || img.naturalWidth === 0))
          .map((img) => `${img.getAttribute('src')} loading=${img.getAttribute('loading')}`),
      )
      const name = `${out}/tabs-w${w}-t${i}.png`
      await widget.screenshot({ path: name })
      console.log(`widget ${w} tab ${i} (${(await titles.nth(i).innerText()).trim().slice(0, 25)}): ${broken.length ? 'NOT LOADED ' + broken.join(', ') : 'images ok'}`)
    }
  }
  await b.close()
})()
