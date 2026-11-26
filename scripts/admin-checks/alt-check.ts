// Quick check of isWeakAlt:  npx tsx scripts/admin-checks/alt-check.ts
import { isWeakAlt } from '../../src/lib/admin/mediaText'

const cases: [string, string, boolean][] = [
  ['Salesforce', 'Untitled-1200-x-600-px-24.webp', false],
  ['Untitled (1200 x 600 px)', 'x.webp', true],
  ['Untitled 1200 x 600 px 24', 'Untitled-1200-x-600-px-24.webp', true],
  ['Esri Partner Network certified partner badge', 'Esri-badge.webp', false],
  ['Halsey Keats', 'Halsey-Keats.webp', true],
  ['kanerika-logo', 'kanerika-logo.svg', true],
  ['logo', 'a.png', true],
  ['banner.jpg', 'banner.jpg', true],
  ['Glossary banner', 'glossary.jpg', false],
  ['', 'a.png', true],
]
let ok = true
for (const [alt, file, want] of cases) {
  const got = isWeakAlt(alt, file)
  if (got !== want) ok = false
  console.log(`${got === want ? 'ok  ' : 'FAIL'} ${got ? 'weak' : 'good'}  ${JSON.stringify(alt)} | ${file}`)
}
process.exit(ok ? 0 : 1)
