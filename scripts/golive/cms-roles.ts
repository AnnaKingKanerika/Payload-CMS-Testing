// Go-live CMS test: what each role can actually do, through the running LOCAL dev server's REST API.
// Creates temporary users / documents in the LOCAL database only and removes them at the end.
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

const BASE = process.env.GOLIVE_BASE || 'http://localhost:3000'
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(process.env.DATABASE_URL || '')) { console.error('Refusing: DATABASE_URL is not local'); process.exit(1) }
const payload = await getPayload({ config })
const STAMP = Date.now().toString(36)
const ROLES = ['editor', 'author', 'seo-team'] as const
const cleanup: { collection: string; id: any }[] = []
const users: Record<string, { id: any; token: string }> = {}

const call = async (token: string, method: string, path: string, body?: unknown) => {
  const res = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', authorization: `JWT ${token}` }, body: body ? JSON.stringify(body) : undefined })
  const j = await res.json().catch(() => ({}))
  return { s: res.status, j }
}
try {
  // An "other person's" post, owned by a separate user, published
  const owner = await payload.create({ collection: 'users', data: { email: `zz-owner-${STAMP}@example.com`, password: 'Zz!' + STAMP + 'x9', name: 'ZZ Owner', role: 'author' } as never, overrideAccess: true })
  cleanup.push({ collection: 'users', id: owner.id })
  const othersPost = await payload.create({ collection: 'posts', data: { title: `ZZ others post ${STAMP}`, slug: `zz-others-${STAMP}`, author: owner.id, _status: 'published' } as never, overrideAccess: true })
  cleanup.push({ collection: 'posts', id: othersPost.id })
  const aPage = await payload.create({ collection: 'pages', data: { title: `ZZ page ${STAMP}`, slug: `zz-page-${STAMP}`, _status: 'published' } as never, overrideAccess: true })
  cleanup.push({ collection: 'pages', id: aPage.id })

  for (const role of ROLES) {
    const pass = `Zz!${STAMP}${role}9q`
    const u = await payload.create({ collection: 'users', data: { email: `zz-${role}-${STAMP}@example.com`, password: pass, name: `ZZ ${role}`, role } as never, overrideAccess: true })
    cleanup.push({ collection: 'users', id: u.id })
    const l = await fetch(BASE + '/api/users/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: `zz-${role}-${STAMP}@example.com`, password: pass }) }).then((r) => r.json())
    users[role] = { id: u.id, token: l.token }
  }

  const ok = (s: number) => (s >= 200 && s < 300 ? 'YES' : 'no ')
  const tests: [string, (t: string, me: any, role: string) => Promise<number>][] = [
    ['Create own post (draft)', async (t, me, role) => { const r = await call(t, 'POST', '/api/posts?draft=true', { title: `ZZ ${role} own ${STAMP}`, slug: `zz-${role}-own-${STAMP}`, author: me, _status: 'draft' }); if (r.j?.doc?.id) cleanup.push({ collection: 'posts', id: r.j.doc.id }); return r.s }],
    ['Publish own post', async (t, me, role) => { const id = cleanup.filter((c) => c.collection === 'posts').pop()?.id; return (await call(t, 'PATCH', `/api/posts/${id}`, { _status: 'published' })).s }],
    ["Edit someone else's post", async (t) => (await call(t, 'PATCH', `/api/posts/${othersPost.id}`, { title: `ZZ others post ${STAMP}` })).s],
    ["Delete someone else's post", async (t) => { const d = await payload.create({ collection: 'posts', data: { title: `ZZ del ${STAMP}`, slug: `zz-del-${STAMP}-${Math.random().toString(36).slice(2, 6)}`, author: owner.id, _status: 'draft' } as never, overrideAccess: true }); cleanup.push({ collection: 'posts', id: d.id }); return (await call(t, 'DELETE', `/api/posts/${d.id}`)).s }],
    ['Edit a page', async (t) => (await call(t, 'PATCH', `/api/pages/${aPage.id}`, { title: `ZZ page ${STAMP}` })).s],
    ['Create a redirect', async (t) => { const r = await call(t, 'POST', '/api/redirects', { from: `/zz-role-${STAMP}-${Math.random().toString(36).slice(2, 6)}/`, to: { type: 'custom', url: '/' }, type: '301' }); if (r.j?.doc?.id) cleanup.push({ collection: 'redirects', id: r.j.doc.id }); return r.s }],
    ['Read form entries (leads)', async (t) => { const r = await call(t, 'GET', '/api/form-entries?limit=1'); return r.s === 200 && (r.j?.docs?.length ?? 0) > 0 ? 200 : 403 }],
    ['Edit SEO Settings', async (t) => (await call(t, 'POST', '/api/globals/seo-settings', {})).s],
    ['Edit Email Settings', async (t) => (await call(t, 'POST', '/api/globals/email-settings', {})).s],
    ['Create a new user', async (t) => { const r = await call(t, 'POST', '/api/users', { email: `zz-made-${STAMP}-${Math.random().toString(36).slice(2, 6)}@example.com`, password: 'Zz!made12345', role: 'author' }); if (r.j?.doc?.id) cleanup.push({ collection: 'users', id: r.j.doc.id }); return r.s }],
    ['Make SELF administrator', async (t, me) => { await call(t, 'PATCH', `/api/users/${me}`, { role: 'administrator' }); const u = await payload.findByID({ collection: 'users', id: me, overrideAccess: true }) as any; return u.role === 'administrator' ? 200 : 403 }],
    ["Change another user's password", async (t) => { const r = await call(t, 'PATCH', `/api/users/${owner.id}`, { password: 'Zz!hijack12345' }); return r.s }],
    ['Delete a media file (rule check)', async (_t, me, role) => { const fn = (payload.collections as any).media.config.access.delete; const r = await fn({ req: { user: { id: me, role }, payload } }); return r === true ? 200 : r === false ? 403 : 299 }],
  ]
  // Media delete is checked against the access rule itself (nothing real is deleted). 299 = only some files (own uploads).

  const header = 'Action'.padEnd(34) + ROLES.map((r) => r.padEnd(10)).join('')
  const lines = [header, '-'.repeat(header.length)]
  for (const [name, fn] of tests) {
    let line = name.padEnd(34)
    for (const role of ROLES) {
      let s = 0
      try { s = await fn(users[role].token, users[role].id, role) } catch { s = 0 }
      line += `${ok(s)} (${s})`.padEnd(10)
    }
    lines.push(line)
  }
  console.log(lines.join('\n'))
} catch (e: any) {
  console.log('script error', e.stack || e.message)
} finally {
  for (const c of cleanup.reverse()) await payload.delete({ collection: c.collection as never, id: c.id, overrideAccess: true }).catch(() => {})
  console.log(`cleanup: ${cleanup.length} temporary records removed`)
  process.exit(0)
}
