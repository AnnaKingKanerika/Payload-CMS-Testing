// Go-live CMS test: media uploads through the running LOCAL dev server's REST API, as the admin's
// Media Library does. Temporary admin user + files in the LOCAL database / ./media only; all removed.
import 'dotenv/config'
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from '@payload-config'

const BASE = process.env.GOLIVE_BASE || 'http://localhost:3000'
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(process.env.DATABASE_URL || '')) { console.error('Refusing: DATABASE_URL is not local'); process.exit(1) }
const payload = await getPayload({ config })
const STAMP = Date.now().toString(36)
const EMAIL = `zz-media-${STAMP}@example.com`, PASS = `Zz!${STAMP}m3d1a`
const results: [string, boolean, string][] = []
const check = (n: string, ok: boolean, info = '') => { results.push([n, ok, info]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`) }
const made: (number | string)[] = []
let userId: any = null

const upload = async (token: string, name: string, type: string, data: Buffer, fields: Record<string, string> = {}) => {
  const fd = new FormData()
  fd.append('file', new Blob([new Uint8Array(data)], { type }), name)
  fd.append('_payload', JSON.stringify(fields))
  const res = await fetch(BASE + '/api/media', { method: 'POST', headers: { authorization: `JWT ${token}` }, body: fd })
  const j: any = await res.json().catch(() => ({}))
  if (j?.doc?.id) made.push(j.doc.id)
  return { s: res.status, j }
}
const served = async (url?: string | null) => { if (!url) return 0; const r = await fetch(new URL(url, BASE)); return r.status }

try {
  const u = await payload.create({ collection: 'users', data: { email: EMAIL, password: PASS, name: 'ZZ Media', role: 'administrator' } as never, overrideAccess: true })
  userId = u.id
  const token = (await fetch(BASE + '/api/users/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASS }) }).then((r) => r.json())).token
  check('login', !!token)

  // 1. JPEG 2000px wide: stored, three sizes, alt + title auto-filled, served
  const jpg = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: { r: 30, g: 90, b: 200 } } }).jpeg().toBuffer()
  const a = await upload(token, `zz-golive-test-${STAMP}.jpg`, 'image/jpeg', jpg)
  const d = a.j?.doc
  check('Upload JPEG', a.s === 201, `status ${a.s} ${a.s !== 201 ? JSON.stringify(a.j).slice(0, 200) : ''}`)
  if (d) {
    check('Original served', (await served(d.url)) === 200, d.url)
    for (const k of ['thumbnail', 'medium', 'large']) {
      const sz = d.sizes?.[k]
      check(`Size "${k}" created + served`, !!sz?.url && (await served(sz.url)) === 200, sz ? `${sz.width}x${sz.height}` : 'missing')
    }
    check('Alt text auto-filled', !!d.alt, `"${d.alt ?? ''}"`)
    check('Title auto-filled', !!d.title, `"${d.title ?? ''}"`)
    check('"Uploaded by" recorded', (typeof d.uploadedBy === 'object' ? d.uploadedBy?.id : d.uploadedBy) === userId)
    // 2. same name again → must not overwrite the first file
    const b = await upload(token, `zz-golive-test-${STAMP}.jpg`, 'image/jpeg', jpg)
    check('Duplicate name gets a new file name (no overwrite)', b.s === 201 && b.j?.doc?.filename !== d.filename, `${d.filename} / ${b.j?.doc?.filename}`)
    // 3. edit alt
    const e = await fetch(BASE + `/api/media/${d.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `JWT ${token}` }, body: JSON.stringify({ alt: 'Edited alt' }) })
    check('Edit alt text', e.status === 200)
  }
  // 4. other types
  const png = await sharp({ create: { width: 400, height: 300, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer()
  const p = await upload(token, `zz-golive-${STAMP}.png`, 'image/png', png)
  check('Upload PNG (transparent)', p.s === 201, `status ${p.s}`)
  const webp = await sharp({ create: { width: 800, height: 400, channels: 3, background: '#ff8800' } }).webp().toBuffer()
  const w = await upload(token, `zz-golive-${STAMP}.webp`, 'image/webp', webp)
  check('Upload WebP', w.s === 201, `status ${w.s}`)
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>')
  const sv = await upload(token, `zz-golive-${STAMP}.svg`, 'image/svg+xml', svg)
  check('Upload SVG', sv.s === 201, `status ${sv.s}`)
  // A real PDF (the CMS rightly refuses a malformed one: "Invalid PDF file.")
  const pdf = (await import('node:fs')).readFileSync('media/Kanerika-Microsoft-Azure-Checklist.pdf')
  const pf = await upload(token, `zz-golive-${STAMP}.pdf`, 'application/pdf', pdf)
  check('Upload PDF (gated downloads)', pf.s === 201 && (await served(pf.j?.doc?.url)) === 200, `status ${pf.s}`)
  // 5. refused types
  const exe = await upload(token, `zz-golive-${STAMP}.exe`, 'application/x-msdownload', Buffer.from('MZ fake'))
  check('Refuses .exe', exe.s >= 400, `status ${exe.s}`)
  const html = await upload(token, `zz-golive-${STAMP}.html`, 'text/html', Buffer.from('<script>alert(1)</script>'))
  check('Refuses .html', html.s >= 400, `status ${html.s}`)
  // 6. anonymous upload refused
  const fd = new FormData(); fd.append('file', new Blob([new Uint8Array(png)], { type: 'image/png' }), 'zz-anon.png')
  const anon = await fetch(BASE + '/api/media', { method: 'POST', body: fd })
  check('Anonymous upload refused', anon.status === 401 || anon.status === 403, `status ${anon.status}`)
  // 7. delete removes the file
  if (d) {
    const del = await fetch(BASE + `/api/media/${d.id}`, { method: 'DELETE', headers: { authorization: `JWT ${token}` } })
    made.splice(made.indexOf(d.id), 1)
    check('Delete media', del.status === 200)
    check('File gone after delete', (await served(d.url)) === 404, `status ${await served(d.url)}`)
  }
} catch (e: any) {
  check('script error', false, e.stack || e.message)
} finally {
  for (const id of made) await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => {})
  if (userId) await payload.delete({ collection: 'users', id: userId, overrideAccess: true }).catch(() => {})
  const f = results.filter((r) => !r[1]).length
  console.log(`\n${results.length - f}/${results.length} passed. Cleanup: ${made.length} test files + test user removed.`)
  process.exit(0)
}
