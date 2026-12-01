// Dev: computed style of one selector on live vs CMS.  node probe-el.cjs <path> <wpId> <selector inside content>
const { chromium } = require('playwright')
;(async () => {
  const [p, id, sel] = process.argv.slice(2)
  const b = await chromium.launch({ channel: 'chrome' })
  const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  const props = ['display','font-family','font-size','font-weight','line-height','margin-top','margin-bottom','padding-top','padding-bottom','color','letter-spacing','height','width','max-width']
  for (const [name, url, root] of [['LIVE', `https://kanerika.com${p}`, `[data-elementor-id="${id}"].elementor-${id}`], ['CMS ', `http://localhost:3000${p}`, `.kc-el .elementor-${id}`]]) {
    await pg.goto(url, { waitUntil: 'networkidle', timeout: 180000 })
    const r = await pg.evaluate(({ root, sel, props }) => { const e = document.querySelector(`${root} ${sel}`); if (!e) return 'not found'; const cs = getComputedStyle(e); return props.map((k) => `${k}=${cs.getPropertyValue(k)}`).join(' | ') }, { root, sel, props })
    console.log(name, r)
  }
  await b.close()
})()
