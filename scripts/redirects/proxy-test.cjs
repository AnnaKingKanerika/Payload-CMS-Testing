// node scripts/redirects/proxy-test.cjs   (KC_EMAIL / KC_PASS env; local dev server on :3000)
// Checks the proxy's redirects: exact + regex matching, query strings, Pos order, cache refresh after
// an edit, and hit counting (atomic, in the background). Removes its test rules at the end.
const B = 'http://localhost:3000'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const login = await (await fetch(`${B}/api/users/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.KC_EMAIL, password: process.env.KC_PASS }) })).json()
  const h = { 'Content-Type': 'application/json', Authorization: `JWT ${login.token}` }
  const api = async (path, method = 'GET', body) => (await fetch(B + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined })).json()
  const hop = async (path) => {
    const r = await fetch(B + path, { redirect: 'manual' })
    return `${r.status} ${r.headers.get('location')?.replace(B, '') ?? ''}`
  }
  const hitsOf = async (from) => (await api(`/api/redirects?where[from][equals]=${encodeURIComponent(from)}&depth=0`)).docs[0]
  const made = []
  try {
    // 1. Imported WordPress rules, served by the proxy (one hop, before the trailing-slash fix).
    for (const p of ['/meet', '/meet/', '/MEET/?utm_source=test', '/blogs', '/2024/05/', '/datasheet-page/some-sheet/', '/blogs/ai-sales-tools/feed/', '/no-such-page-xyz/'])
      console.log(`${p.padEnd(32)} → ${await hop(p)}`)

    // 2. Hits: 5 requests at once → +5 (atomic), Last Access set.
    const before = await hitsOf('/meet/')
    await Promise.all(Array.from({ length: 5 }, () => fetch(`${B}/meet/`, { redirect: 'manual' })))
    await sleep(2500)
    const after = await hitsOf('/meet/')
    console.log(`hits /meet/: ${before.hits} → ${after.hits} (expected +5) | lastAccess ${before.lastAccess?.slice(0, 16)} → ${after.lastAccess?.slice(0, 16)}`)

    // 3. Pos: two regex rules match the same URL; the lower Pos wins. Then swap.
    const a = (await api('/api/redirects', 'POST', { from: '^/zz-pos-test/(.+)$', isPattern: true, position: 5, to: { type: 'custom', url: '/zz-winner-a/$1/' }, type: '302' })).doc
    const b = (await api('/api/redirects', 'POST', { from: '^/zz-pos-test/.*$', isPattern: true, position: 1, to: { type: 'custom', url: '/zz-winner-b/' }, type: '302' })).doc
    made.push(a.id, b.id)
    console.log('waiting for the proxy to reload its rules (≤ 30 s)…')
    await sleep(32000)
    console.log(`/zz-pos-test/x/ with B at Pos 1 → ${await hop('/zz-pos-test/x/')}  (expected /zz-winner-b/)`)
    await api(`/api/redirects/${b.id}`, 'PATCH', { position: 9 })
    await sleep(32000)
    console.log(`/zz-pos-test/x/ with B at Pos 9 → ${await hop('/zz-pos-test/x/')}  (expected /zz-winner-a/x/)`)
    const ha = await api(`/api/redirects/${a.id}?depth=0`)
    console.log(`hits of rule A after one visit: ${ha.hits}`)

    // 4. A redirect pointing at its own address is ignored (no loop).
    const self = (await api('/api/redirects', 'POST', { from: '/zz-self/', to: { type: 'custom', url: '/zz-self/' }, type: '301' })).doc
    made.push(self.id)
    await sleep(32000)
    console.log(`/zz-self/ (points at itself) → ${await hop('/zz-self/')}  (expected no redirect: 404)`)
  } finally {
    for (const id of made) await api(`/api/redirects/${id}`, 'DELETE')
    console.log('test rules removed:', made.length)
  }
})().catch((e) => console.error('ERR', e.message))
