// Dev tool: one live HTML sample per Elementor widget type, from a few pages (cached, read-only).
//   npx tsx scripts/pages/elementor/samples.ts
import fs from 'node:fs'
import { originalHtml } from './live'
const PAGES = ['/services/data-analytics/', '/product/flip/', '/services/locations/ai-consulting-atlanta/', '/services/migration/tableau-to-power-bi/', '/industries/banking/', '/about-us/', '/careers/', '/partners/microsoft/']
/** The outer HTML of the element starting at index i (div-balanced). */
function outer(html: string, i: number): string {
  const re = /<\/?div\b[^>]*>/g
  re.lastIndex = i
  let depth = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    depth += m[0][1] === '/' ? -1 : 1
    if (depth === 0) return html.slice(i, re.lastIndex)
  }
  return html.slice(i, i + 4000)
}
;(async () => {
  const out: Record<string, { page: string; html: string }> = {}
  for (const p of PAGES) {
    const html = await originalHtml(p)
    for (const m of html.matchAll(/<div[^>]*data-widget_type="([a-z0-9_-]+)\.[a-z0-9_-]+"[^>]*>/gi)) {
      const t = m[1]
      if (out[t]) continue
      out[t] = { page: p, html: outer(html, m.index!).replace(/\s+/g, ' ').slice(0, 6000) }
    }
    console.log(`${p}: ${Object.keys(out).length} widget types so far`)
  }
  fs.writeFileSync('wp-exports/cache/widget-samples.json', JSON.stringify(out, null, 1))
  console.log(Object.keys(out).join(', '))
})()
