// Dev check: build one page's CSS and report sizes.  npx tsx scripts/pages/elementor/try-css.ts /privacy-policy/ 46272
import fs from 'node:fs'
import { buildPageCss, cssAssetUrls, pageSheets } from './css'
import { contentHtml, originalHtml } from './live'
const [pathname, id] = process.argv.slice(2)
;(async () => {
  const html = await originalHtml(pathname)
  const markup = contentHtml(html, Number(id)) ?? ''
  const body = html.match(/<body[^>]*class=["']([^"']*)/)?.[1]?.split(/\s+/).filter(Boolean) ?? []
  const sheets = await pageSheets(html)
  const total = sheets.reduce((n, s) => n + s.css.length, 0)
  const css = await buildPageCss({ html, markup, wrapperClasses: body })
  fs.writeFileSync('wp-exports/cache/try.css', css)
  console.log(`sheets ${sheets.length}, original ${(total / 1024).toFixed(0)} KB → page CSS ${(css.length / 1024).toFixed(1)} KB; markup ${(markup.length / 1024).toFixed(0)} KB; assets ${cssAssetUrls(css).length}`)
  console.log(cssAssetUrls(css).slice(0, 10).join('\n'))
})()
