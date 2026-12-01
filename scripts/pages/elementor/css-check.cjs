const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome' })
  const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  await pg.goto('http://localhost:3000/services/data-analytics/', { waitUntil: 'domcontentloaded', timeout: 300000 })
  const r = await pg.evaluate(() => {
    const out = {}
    const sheets = [...document.styleSheets].filter((s) => s.ownerNode && s.ownerNode.tagName === 'STYLE' && (s.ownerNode.textContent || '').length > 20000)
    out.sheets = sheets.map((s) => ({ len: s.ownerNode.textContent.length, rules: s.cssRules.length }))
    const text = sheets[0]?.ownerNode.textContent || ''
    out.hasRule = text.includes('elementor-element-c967fcd')
    out.ruleSample = (text.match(/[^}]*elementor-element-c967fcd[^{]*\{[^}]*\}/) || [''])[0].slice(0, 300)
    out.parsedHas = [...(sheets[0]?.cssRules || [])].some((r) => (r.cssText || '').includes('c967fcd'))
    const el = document.querySelector('.elementor-element-c967fcd')
    out.display = el && getComputedStyle(el).display
    out.var = el && getComputedStyle(el).getPropertyValue('--display'); out.wrapper = document.querySelector('.kc-el .elementor')?.className; out.ancestors = el && [...(function*(e){while(e=e.parentElement)yield e.className})(el)].slice(0,4)
    out.econ = [...(sheets[0]?.cssRules || [])].filter((r) => /^\.e-con\b|\.e-con\{|\.e-con,/.test(r.cssText || '')).slice(0, 3).map((r) => r.cssText.slice(0, 200))
    out.lastRules = [...(sheets[0]?.cssRules || [])].slice(-3).map((r) => r.cssText.slice(0, 160))
    return out
  })
  console.log(JSON.stringify(r, null, 1))
  await b.close()
})()
