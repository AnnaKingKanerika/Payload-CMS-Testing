// Go-live CMS test: content lifecycle through the running LOCAL dev server, as an editor would.
// Creates a temporary admin user + test documents in the LOCAL database and removes them at the end.
// Refuses to run against anything but a 127.0.0.1 / localhost database.
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

const BASE = process.env.GOLIVE_BASE || 'http://localhost:3000'
const db = process.env.DATABASE_URL || ''
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(db)) { console.error('Refusing: DATABASE_URL is not local'); process.exit(1) }

const payload = await getPayload({ config })
const STAMP = Date.now().toString(36)
const EMAIL = `zz-golive-${STAMP}@example.com`
const PASS = `Zz!${STAMP}${Math.random().toString(36).slice(2)}`
const results: { step: string; ok: boolean; info?: string }[] = []
const check = (step: string, ok: boolean, info?: string) => { results.push({ step, ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${step}${info ? '  — ' + info : ''}`) }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

let token = ''
const api = async (method: string, path: string, body?: unknown) => {
  const res = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `JWT ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const text = await res.text()
  let json: any = null
  try { json = JSON.parse(text) } catch { json = text }
  return { status: res.status, json }
}
// Public page as an anonymous visitor (no cookies), following redirects. Retries while the cache catches up.
const visit = async (path: string, want: (s: number, html: string) => boolean, tries = 6) => {
  let s = 0, html = ''
  for (let i = 0; i < tries; i++) {
    const res = await fetch(BASE + path + (path.includes('?') ? '&' : '?') + 'zz=' + Date.now(), { redirect: 'follow' })
    s = res.status; html = await res.text()
    if (want(s, html)) return { s, html, ok: true }
    await sleep(2500)
  }
  return { s, html, ok: false }
}
const titleOf = (html: string) => (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''

const created: { collection: string; id: number | string }[] = []
let userId: number | string | null = null
try {
  // 0. temporary admin user (local DB only)
  const u = await payload.create({ collection: 'users', data: { email: EMAIL, password: PASS, name: 'ZZ Go-live Test', role: 'administrator' } as never, overrideAccess: true })
  userId = u.id
  const login = await api('POST', '/api/users/login', { email: EMAIL, password: PASS })
  token = login.json?.token || ''
  check('Admin login (REST)', login.status === 200 && !!token, `status ${login.status}`)

  // Anonymous access must NOT see private data
  const anonFetch = async (p: string) => (await fetch(BASE + p)).status
  for (const p of ['/api/users', '/api/form-submissions', '/api/form-entries', '/api/globals/email-settings']) {
    const s = await anonFetch(p)
    const r = await fetch(BASE + p); const j = await r.json().catch(() => ({}))
    const leaked = Array.isArray(j?.docs) && j.docs.length > 0
    check(`Anonymous cannot read ${p}`, !leaked && s !== 500, `status ${s}${leaked ? ', DATA RETURNED' : ''}`)
  }
  const anonDrafts = await fetch(BASE + '/api/posts?draft=true&where[_status][equals]=draft&limit=1').then((r) => r.json()).catch(() => ({}))
  check('Anonymous cannot read draft posts', !(anonDrafts?.docs?.length > 0), `docs ${anonDrafts?.docs?.length ?? 0}`)

  // Template data from an existing published post (category + author), so the URL is built like a real one
  const sample = (await payload.find({ collection: 'posts', where: { _status: { equals: 'published' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as any
  const catField = sample && ('categories' in sample ? 'categories' : 'category' in sample ? 'category' : null)

  for (const collection of ['posts', 'pages'] as const) {
    const T1 = `ZZ Golive Test ${collection} ${STAMP}`
    const T2 = `${T1} Edited`
    const slug = `zz-golive-test-${collection}-${STAMP}`
    const data: Record<string, unknown> = { title: T1, slug, _status: 'draft' }
    if (collection === 'posts' && sample) {
      if (catField) data[catField] = sample[catField]
      if (sample.author) data.author = sample.author
    }
    // 1. create draft
    const c = await api('POST', `/api/${collection}?draft=true`, data)
    const id = c.json?.doc?.id
    check(`[${collection}] create draft`, c.status === 201 && !!id, `status ${c.status} ${id ? '' : JSON.stringify(c.json?.errors ?? c.json).slice(0, 300)}`)
    if (!id) continue
    created.push({ collection, id })
    const pu = await api('GET', `/next/public-url?collection=${collection}&id=${id}&draft=1`)
    const path = pu.json?.draftPath
    check(`[${collection}] URL built`, !!path, path)
    if (!path) continue
    // 2. draft must be hidden
    let v = await visit(path, (s) => s === 404, 2)
    check(`[${collection}] draft hidden from public`, v.ok, `status ${v.s}`)
    // 3. preview of the draft (logged in) — via the draft API
    const prev = await api('GET', `/api/${collection}/${id}?draft=true`)
    check(`[${collection}] draft readable by editor`, prev.status === 200 && prev.json?.title === T1, `status ${prev.status}`)
    // 4. publish
    const p = await api('PATCH', `/api/${collection}/${id}`, { _status: 'published' })
    check(`[${collection}] publish`, p.status === 200, `status ${p.status} ${p.status !== 200 ? JSON.stringify(p.json).slice(0, 300) : ''}`)
    v = await visit(path, (s, h) => s === 200 && h.includes(T1))
    check(`[${collection}] live after publish`, v.ok, `status ${v.s}, title "${titleOf(v.html).slice(0, 80)}"`)
    // 5. edit title — site must show the change
    const e = await api('PATCH', `/api/${collection}/${id}`, { title: T2, _status: 'published' })
    check(`[${collection}] edit saved`, e.status === 200, `status ${e.status}`)
    v = await visit(path, (s, h) => s === 200 && h.includes(T2))
    check(`[${collection}] edit visible on site`, v.ok, `status ${v.s}, title "${titleOf(v.html).slice(0, 80)}"`)
    // 6. version history kept
    const vers = await api('GET', `/api/${collection}/versions?where[parent][equals]=${id}&limit=10`)
    check(`[${collection}] version history`, (vers.json?.totalDocs ?? 0) >= 2, `${vers.json?.totalDocs ?? vers.status} versions`)
    // 7. unpublish — page must disappear
    const un = await api('PATCH', `/api/${collection}/${id}`, { _status: 'draft' })
    check(`[${collection}] unpublish`, un.status === 200, `status ${un.status}`)
    v = await visit(path, (s) => s === 404)
    check(`[${collection}] hidden after unpublish`, v.ok, `status ${v.s}`)
    // 8. delete
    const d = await api('DELETE', `/api/${collection}/${id}`)
    check(`[${collection}] delete`, d.status === 200, `status ${d.status}`)
    if (d.status === 200) created.pop()
    v = await visit(path, (s) => s === 404, 2)
    check(`[${collection}] 404 after delete`, v.ok, `status ${v.s}`)
  }

  // Redirect: create → works for visitors → delete → gone
  const from = `/zz-golive-old-${STAMP}/`
  const r = await api('POST', '/api/redirects', { from, to: { type: 'custom', url: '/contact-us/' }, type: '301' })
  const rid = r.json?.doc?.id
  check('[redirects] create', r.status === 201 && !!rid, `status ${r.status} ${rid ? '' : JSON.stringify(r.json).slice(0, 300)}`)
  if (rid) {
    created.push({ collection: 'redirects', id: rid })
    let hit = { status: 0, loc: '' }
    for (let i = 0; i < 8; i++) {
      const res = await fetch(BASE + from, { redirect: 'manual' })
      hit = { status: res.status, loc: res.headers.get('location') || '' }
      if (hit.status === 301 && hit.loc.includes('/contact-us')) break
      await sleep(2500)
    }
    check('[redirects] visitor is redirected', hit.status === 301 && hit.loc.includes('/contact-us'), `${hit.status} -> ${hit.loc}`)
    const d = await api('DELETE', `/api/redirects/${rid}`)
    if (d.status === 200) created.pop()
    let gone = 0
    for (let i = 0; i < 30; i++) { gone = (await fetch(BASE + from, { redirect: 'manual' })).status; if (gone === 404) break; await sleep(2500) }
    check('[redirects] removed after delete', gone === 404, `status ${gone}`)
  }
} catch (e: any) {
  check('script error', false, e.stack || e.message)
} finally {
  for (const c of created.reverse()) await payload.delete({ collection: c.collection as never, id: c.id, overrideAccess: true }).catch(() => {})
  if (userId) await payload.delete({ collection: 'users', id: userId, overrideAccess: true }).catch(() => {})
  const fails = results.filter((r) => !r.ok).length
  console.log(`\n${results.length - fails}/${results.length} passed. Cleanup done (${created.length} leftovers removed, test user removed).`)
  process.exit(0)
}
