// Dev: which stylesheets pageSheets() returns for a cached page.
import fs from 'node:fs'
import { pageSheets } from './css'
;(async () => {
  const html = fs.readFileSync(process.argv[2], 'utf8')
  for (const s of await pageSheets(html)) console.log(String(s.css.length).padStart(8), s.source.replace('https://kanerika.com/wp-content/', ''))
})()
