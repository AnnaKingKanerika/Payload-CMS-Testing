/**
 * Backgrounds on a migrated page vs kanerika.com: every Elementor element whose computed
 * background (image or colour, incl. ::before/::after overlays) differs, and whether its images load.
 *   node scripts/pages/elementor/bg-check.cjs <path> <wpId> [width=1440]
 */
const { chromium } = require('playwright')
;(async () => {
  const [p, id, width = '1440'] = process.argv.slice(2)
  const b = await chromium.launch({ channel: 'chrome' })
  const read = async (url, root) => {
    const pg = await (await b.newContext({ viewport: { width: Number(width), height: 900 } })).newPage()
    const failed = []
    pg.on('response', (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url()}`))
    await pg.goto(url, { waitUntil: 'networkidle', timeout: 300000 })
    await pg.mouse.move(100, 100)
    await pg.keyboard.press('Shift')
    await pg.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 100))
      }
    })
    await pg.waitForTimeout(1500)
    const map = await pg.evaluate((root) => {
      const out = {}
      const pageBg = (e) => {
        const cs = e && getComputedStyle(e)
        return cs ? `${cs.backgroundColor} ${cs.backgroundImage.slice(0, 80)}` : ''
      }
      out.__page = root === '.kc-el' ? pageBg(document.querySelector('.kc-el')) + ' | body ' + pageBg(document.body) : pageBg(document.body) + ' | body ' + pageBg(document.body)
      const name = (u) => (u === 'none' ? 'none' : u.replace(/url\("?([^")]+)"?\)/g, (_m, x) => 'url(' + x.split('/').pop().split('?')[0] + ')'))
      for (const e of document.querySelectorAll(`${root} .elementor-element[data-id]`)) {
        const parts = []
        for (const pseudo of [null, '::before', '::after']) {
          const cs = getComputedStyle(e, pseudo)
          if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue
          const col = /rgba\([^)]*,\s*0\)/.test(cs.backgroundColor) ? 'transparent' : cs.backgroundColor
          parts.push(`${pseudo ?? ''}img=${name(cs.backgroundImage)} col=${col}`)
        }
        out[e.dataset.id] = parts.join(' ; ')
      }
      return out
    }, root)
    await pg.close()
    return { map, failed }
  }
  const live = await read(`https://kanerika.com${p}`, `[data-elementor-id="${id}"]`)
  const cms = await read(`http://localhost:3000${p}`, '.kc-el')
  let n = 0
  for (const [k, v] of Object.entries(live.map)) {
    const c = cms.map[k]
    // Lazy-load placeholders on live are not real differences.
    if (c === undefined || c === v) continue
    n++
    console.log(`${k}\n  live ${v}\n  cms  ${c}`)
  }
  console.log(`${n} elements with a different background`)
  const bad = cms.failed.filter((f) => !/hubspot|google|clarity|linkedin/.test(f))
  if (bad.length) console.log('CMS failed requests:\n  ' + bad.join('\n  '))
  await b.close()
})()
