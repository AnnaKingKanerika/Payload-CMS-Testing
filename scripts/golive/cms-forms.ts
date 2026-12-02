// Go-live CMS test: every website form endpoint, through the running LOCAL dev server, as a visitor.
// Entries are marked with a stamp and removed at the end (LOCAL database only), with any test forms.
// Expected results follow kanerika.com (WordPress): business email only on all forms (functions.php).
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

const BASE = process.env.GOLIVE_BASE || 'http://localhost:3000'
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(process.env.DATABASE_URL || '')) { console.error('Refusing: DATABASE_URL is not local'); process.exit(1) }
const payload = await getPayload({ config })
const STAMP = 'zzgl' + Date.now().toString(36)
const BIZ = `tester.${STAMP}@acme-example.com`
const GMAIL = `tester.${STAMP}@gmail.com`
const results: [string, 'PASS' | 'FAIL' | 'GAP', string][] = []
const mark = (n: string, r: 'PASS' | 'FAIL' | 'GAP', info = '') => { results.push([n, r, info]); console.log(`${r.padEnd(4)}  ${n}${info ? '  — ' + info : ''}`) }
const check = (n: string, ok: boolean, info = '') => mark(n, ok ? 'PASS' : 'FAIL', info)
/** Business-email rule from functions.php: a miss is a parity GAP with WordPress, not a crash. */
const parity = (n: string, ok: boolean, info = '') => mark(n, ok ? 'PASS' : 'GAP', info)
let ipN = 0
const post = async (path: string, body: unknown, ip = `10.9.${Math.floor(++ipN / 250)}.${ipN % 250}`) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) })
  return { s: r.status, j: (await r.json().catch(() => ({}))) as any }
}
const entriesWith = async (marker: string) =>
  (await payload.find({ collection: 'form-entries' as never, where: { 'submissionData.value': { contains: marker } } as never, depth: 1, limit: 50, overrideAccess: true })).docs as any[]
const saved = async (marker: string) => (await entriesWith(marker)).length > 0

try {
  // ---- Get Started / contact ("Let's Transform Your Business")
  const cm = `${STAMP}-contact`
  let r = await post('/next/form', { name: 'ZZ Tester', email: BIZ, message: cm, organization: 'Acme', phone: '+1 555 0100', form: `ZZ Golive Contact ${STAMP}`, page: 'Contact', pageUrl: '/contact-us/', consent: true, tracking: { utm_source: 'golive', gclid: 'zz' } })
  check('Contact: business email accepted', r.s === 200 && r.j.ok, `status ${r.s}`)
  const ce = (await entriesWith(cm))[0]
  check('Contact: entry saved in Form → Submissions', !!ce)
  check('Contact: UTM / gclid tracking saved', ce?.tracking?.utm_source === 'golive' && ce?.tracking?.gclid === 'zz')
  check('Contact: page URL saved', ce?.pageUrl === '/contact-us/')
  r = await post('/next/form', { name: 'ZZ', email: BIZ, form: `ZZ Golive Contact ${STAMP}` })
  check('Contact: missing message refused', r.s === 400, `status ${r.s}`)
  r = await post('/next/form', { name: 'ZZ', email: 'not-an-email', message: 'x', form: `ZZ Golive Contact ${STAMP}` })
  check('Contact: bad email refused', r.s === 400, `status ${r.s}`)
  r = await post('/next/form', { name: 'ZZ', email: GMAIL, message: `${STAMP}-contact-gmail`, form: `ZZ Golive Contact ${STAMP}` })
  parity('Contact: Gmail refused (as on WordPress)', r.s === 400, `status ${r.s}`)
  r = await post('/next/form', { name: 'ZZ', email: `t.${STAMP}@acme.uk`, message: `${STAMP}-contact-uk`, form: `ZZ Golive Contact ${STAMP}` })
  parity('Contact: .uk domain refused (as on WordPress)', r.s === 400, `status ${r.s}`)
  r = await post('/next/form', { name: 'Bot', email: BIZ, message: `${STAMP}-honeypot`, website: 'http://spam.example', form: `ZZ Golive Contact ${STAMP}` })
  check('Contact: spam bot (honeypot) silently dropped', r.s === 200 && !(await saved(`${STAMP}-honeypot`)), `status ${r.s}`)

  // ---- Spam limit: 5 per minute per visitor
  const ip = `10.200.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`
  const codes: number[] = []
  for (let i = 0; i < 6; i++) codes.push((await post('/next/form', { kind: 'newsletter', email: `n${i}.${STAMP}@acme-example.com`, form: `ZZ Golive Newsletter ${STAMP}` }, ip)).s)
  check('Spam limit: 6th message in a minute refused', codes[5] === 429 && codes.slice(0, 5).every((c) => c === 200), codes.join(','))

  // ---- Newsletter
  r = await post('/next/form', { kind: 'newsletter', email: `news.${STAMP}@acme-example.com`, form: `ZZ Golive Newsletter ${STAMP}` })
  check('Newsletter: saved', r.s === 200 && (await saved(`news.${STAMP}`)), `status ${r.s}`)
  r = await post('/next/form', { kind: 'newsletter', email: `news.${STAMP}@gmail.com`, form: `ZZ Golive Newsletter ${STAMP}` })
  parity('Newsletter: Gmail refused (as on WordPress)', r.s === 400, `status ${r.s}`)

  // ---- Request form (Write for us)
  r = await post('/next/form', { kind: 'request', name: 'ZZ', email: BIZ, organization: 'Acme', requirement: 'Guest post', message: `${STAMP}-request`, form: `ZZ Golive Request ${STAMP}` })
  check('Request: saved', r.s === 200 && (await saved(`${STAMP}-request`)), `status ${r.s}`)
  r = await post('/next/form', { kind: 'request', name: 'ZZ', email: BIZ, requirement: 'x', message: 'x', form: `ZZ Golive Request ${STAMP}` })
  check('Request: missing organization refused', r.s === 400, `status ${r.s}`)

  // ---- Download forms (gated PDFs): checklist, datasheet
  for (const [col, fileFields] of [['checklists', ['checklist_pdf', 'checklist_download_link']], ['data-sheets', ['datasheet_pdf', 'datasheet_download_link']]] as const) {
    const docs = (await payload.find({ collection: col as never, where: { _status: { equals: 'published' } } as never, depth: 1, limit: 20, overrideAccess: true })).docs as any[]
    const doc = docs.find((d) => fileFields.some((f) => (typeof d[f] === 'object' ? d[f]?.url : d[f])))
    if (!doc) { mark(`Download (${col}): no published item with a file to test`, 'FAIL'); continue }
    const base = { kind: 'download', collection: col, postId: doc.id, name: 'ZZ', email: BIZ, phone: '+1 555 0100', organization: `Acme ${STAMP}-dl-${col}`, form: `ZZ Golive Download ${STAMP}`, page: doc.title, pageUrl: '/x/' }
    r = await post('/next/form', base)
    check(`Download (${col}): file link given to business email`, r.s === 200 && typeof r.j.url === 'string', `status ${r.s} ${r.j.url ?? r.j.error ?? ''}`)
    if (r.j.url) { const f = await fetch(new URL(r.j.url, BASE)); check(`Download (${col}): the file opens`, f.ok, `${f.status} ${r.j.url}`) }
    check(`Download (${col}): lead saved`, await saved(`${STAMP}-dl-${col}`))
    r = await post('/next/form', { ...base, email: GMAIL })
    check(`Download (${col}): Gmail refused`, r.s === 400, `status ${r.s}`)
    r = await post('/next/form', { ...base, email: `t.${STAMP}@live.com` })
    parity(`Download (${col}): live.com refused (on WordPress's list)`, r.s === 400, `status ${r.s}`)
    if (col === 'checklists') { r = await post('/next/form', { ...base, phone: '' }); check('Download (checklists): missing phone refused', r.s === 400, `status ${r.s}`) }
    const nf = await post('/next/form', { ...base, postId: 999999 })
    check(`Download (${col}): unknown item gives no link`, nf.s === 404 && !nf.j.url, `status ${nf.s}`)
  }

  // ---- Webinar register / watch
  const web = (await payload.find({ collection: 'webinars' as never, where: { _status: { equals: 'published' } } as never, depth: 0, limit: 1, overrideAccess: true })).docs[0] as any
  if (web) {
    const wb = { kind: 'register', webinarId: web.id, name: 'ZZ', email: BIZ, phone: '+1 555 0100', organization: 'Acme', designation: `CTO ${STAMP}-webinar`, pageUrl: '/x/', consent: true }
    r = await post('/next/webinar-form', wb)
    check('Webinar: registration saved', r.s === 200 && (await saved(`${STAMP}-webinar`)), `status ${r.s} ${r.j.error ?? ''}`)
    r = await post('/next/webinar-form', { ...wb, designation: '' })
    check('Webinar: missing designation refused', r.s === 400, `status ${r.s}`)
    r = await post('/next/webinar-form', { ...wb, email: GMAIL, designation: `CTO ${STAMP}-webinar-gmail` })
    parity('Webinar: Gmail refused (as on WordPress)', r.s === 400, `status ${r.s}`)
  } else mark('Webinar: no published webinar to test', 'FAIL')

  // ---- Forms inside migrated Elementor pages
  r = await post('/next/elementor-form', { form: `ZZ Golive Elementor ${STAMP}`, fields: { name: 'ZZ', email: BIZ, message: `${STAMP}-elementor` }, page: 'x', pageUrl: '/x/' })
  check('Elementor form: saved', r.s === 200 && (await saved(`${STAMP}-elementor`)), `status ${r.s}`)
  r = await post('/next/elementor-form', { form: `ZZ Golive Elementor ${STAMP}`, fields: { email: 'nope' } })
  check('Elementor form: bad email refused', r.s === 400, `status ${r.s}`)
  r = await post('/next/elementor-form', { form: `ZZ Golive Elementor ${STAMP}`, fields: { name: 'ZZ', email: GMAIL, message: `${STAMP}-elementor-gmail` } })
  parity('Elementor form: Gmail refused (as on WordPress)', r.s === 400, `status ${r.s}`)

  // ---- AI demo pages (Alan / Susan / Mike) still call WordPress
  const alan = await fetch(BASE + '/product/alan/').then((x) => x.text())
  parity('AI demo pages: email alert has a working endpoint', !/admin-ajax\.php\?action=send_/.test(alan), /admin-ajax/.test(alan) ? 'calls /wp-admin/admin-ajax.php (gone after launch)' : '')

  // ---- Privacy: what anonymous visitors can read about forms
  const pub = await fetch(BASE + '/api/forms?limit=100&depth=0').then((x) => x.json()) as any
  const leaky = (pub.docs ?? []).filter((f: any) => (f.emails ?? []).length)
  const addrs = new Set<string>()
  for (const f of leaky) for (const e of f.emails) for (const k of ['emailTo', 'cc', 'bcc', 'replyTo']) if (e[k]) addrs.add(String(e[k]))
  check('Privacy: visitors cannot read notification addresses of forms', addrs.size === 0, addrs.size ? `${leaky.length} forms expose: ${[...addrs].slice(0, 5).join(', ')}` : '')
  const subs = await fetch(BASE + '/api/form-entries?limit=1').then((x) => x.status)
  check('Privacy: visitors cannot read submissions', subs === 403 || subs === 401, `status ${subs}`)
} catch (e: any) {
  mark('script error', 'FAIL', e.stack || e.message)
} finally {
  const left = await payload.find({ collection: 'form-entries' as never, where: { 'submissionData.value': { contains: STAMP } } as never, limit: 500, depth: 0, overrideAccess: true })
  for (const d of left.docs as any[]) await payload.delete({ collection: 'form-entries' as never, id: d.id, overrideAccess: true }).catch(() => {})
  const forms = await payload.find({ collection: 'forms' as never, where: { title: { contains: STAMP } } as never, limit: 50, depth: 0, overrideAccess: true })
  for (const d of forms.docs as any[]) await payload.delete({ collection: 'forms' as never, id: d.id, overrideAccess: true }).catch(() => {})
  const c = (k: string) => results.filter((r) => r[1] === k).length
  console.log(`\nPASS ${c('PASS')}  FAIL ${c('FAIL')}  GAP vs WordPress ${c('GAP')}.  Cleanup: ${left.docs.length} test entries, ${forms.docs.length} test forms removed.`)
  process.exit(0)
}
