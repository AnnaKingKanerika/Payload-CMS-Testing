/**
 * Runs compare.cjs for every migrated page (from the local database), a few pages at a time, and
 * keeps the results in wp-exports/import-log/compare.json (a page already compared is skipped
 * unless --again). Prints the pages that need a look: content height off by more than 2%, or more
 * than 12% of pixels different.
 *   node scripts/pages/elementor/compare-all.cjs <outDir> [--again] [--only=/path/,/path/]
 */
require('dotenv').config()
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

const [outDir, ...flags] = process.argv.slice(2)
const again = flags.includes('--again')
const only = (flags.find((f) => f.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean)
const FILE = path.resolve('wp-exports/import-log/compare.json')

;(async () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  const rows = (await db.query(`select path, elementor_wp_id as id, _status from pages where elementor_wp_id is not null and _status = 'published' order by path`)).rows
  await db.end()
  const done = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {}
  const todo = rows.filter((r) => (only.length ? only.includes(r.path) : again || !done[r.path]))
  console.log(`${todo.length} pages to compare`)
  for (let i = 0; i < todo.length; i += 4) {
    const batch = todo.slice(i, i + 4)
    let out = ''
    try {
      out = execFileSync('node', [path.join(__dirname, 'compare.cjs'), outDir, 'http://localhost:3000', ...batch.map((r) => `${r.path}:${Number(r.id)}`)], {
        encoding: 'utf8',
        env: { ...process.env, MSYS_NO_PATHCONV: '1' },
        timeout: 1800000,
        maxBuffer: 1 << 26,
      })
    } catch (e) {
      out = String(e.stdout || '')
    }
    for (const line of out.split('\n').filter((l) => l.startsWith('{'))) {
      const r = JSON.parse(line)
      done[r.page] = done[r.page] || {}
      done[r.page][r.viewport] = r
    }
    fs.writeFileSync(FILE, JSON.stringify(done, null, 1))
    console.log(`  ${Math.min(i + 4, todo.length)}/${todo.length}`)
  }
  const flagged = []
  for (const [p, v] of Object.entries(done)) {
    for (const vp of ['desktop', 'mobile']) {
      const r = v[vp]
      if (!r) continue
      const hd = r.live ? Math.abs(r.cms - r.live) / r.live : 1
      if (r.error || hd > 0.02 || r.diffPct > 12) flagged.push(`${p} ${vp}: ${r.error ?? `height ${r.live}→${r.cms} (${(hd * 100).toFixed(1)}%), pixels ${r.diffPct}%`}`)
    }
  }
  console.log(`\nNeed a look (${flagged.length}):\n${flagged.join('\n')}`)
})()
