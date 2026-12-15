/**
 * kanerika.com sits behind Cloudflare, which hides e-mail addresses in the HTML
 * (<a href="/cdn-cgi/l/email-protection#…"><span class="__cf_email__" data-cfemail="…">[email protected]</span></a>)
 * and decodes them in the browser with its own script. The import copied the hidden form; on the
 * CMS (no Cloudflare script, no /cdn-cgi/) visitors saw "[email protected]" and a link that 404s.
 * This writes the real address back into the page's saved HTML: mailto: link and visible text.
 *
 *   npx tsx scripts/pages/fix-cf-emails.ts --path=/dpa/ [--write]
 *
 * A page with unpublished draft changes is left alone.
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')) as [string, string?][])
const PATH = opt.path
const WRITE = 'write' in opt
if (!PATH) throw new Error('usage: --path=/page/ [--write]')

/** Cloudflare's encoding: the first byte is the key, every following byte is a character XOR the key. */
export function cfDecode(hex: string): string {
  const key = parseInt(hex.slice(0, 2), 16)
  let out = ''
  for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key)
  return out
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** The decoded HTML and how many addresses it fixed. */
export function decodeCfEmails(html: string): { html: string; n: number } {
  let n = 0
  // Links: the address is in the #hash or in the hidden span inside.
  // The hidden address is in the #hash, on the <a> itself (class="__cf_email__" data-cfemail) or
  // in a span inside it.
  let out = html.replace(/<a([^>]*?)\shref="\/cdn-cgi\/l\/email-protection(?:#([0-9a-fA-F]+))?"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre: string, hash: string | undefined, post: string, inner: string) => {
    const onLink = (pre + post).match(/data-cfemail="([0-9a-fA-F]+)"/)?.[1]
    const hex = hash || onLink || inner.match(/data-cfemail="([0-9a-fA-F]+)"/)?.[1]
    if (!hex) return m
    n++
    const email = esc(cfDecode(hex))
    const attrs = (s: string) => s.replace(/\sclass="__cf_email__"/, '').replace(/\sdata-cfemail="[0-9a-fA-F]+"/, '')
    // The visible text Cloudflare put there ("[email protected]") becomes the address.
    const text = onLink ? inner.replace(/\[email(?:&nbsp;|\s| )protected\]/, email) : inner
    return `<a${attrs(pre)} href="mailto:${email}"${attrs(post)}>${text}</a>`
  })
  // Visible text.
  out = out.replace(/<span class="__cf_email__" data-cfemail="([0-9a-fA-F]+)">[^<]*<\/span>/g, (_m, hex: string) => {
    n++
    return esc(cfDecode(hex))
  })
  return { html: out, n }
}

const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)
const page = (await payload.find({ collection: 'pages', where: { path: { equals: PATH } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as unknown as Record<string, unknown> | undefined
if (!page) throw new Error(`no page ${PATH}`)
const latest = await payload.findVersions({ collection: 'pages', where: { parent: { equals: page.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
if ((latest.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') throw new Error(`${PATH} has unpublished draft changes: not changed`)

let total = 0
const found: string[] = []
const walk = (x: unknown): unknown => {
  if (typeof x === 'string') {
    if (!x.includes('cfemail') && !x.includes('email-protection')) return x
    const r = decodeCfEmails(x)
    total += r.n
    for (const m of r.html.matchAll(/mailto:([^"]+)/g)) found.push(m[1])
    return r.html
  }
  if (Array.isArray(x)) return x.map(walk)
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)]))
  return x
}
const content = walk(page.content)
console.log(`${PATH}: ${total} hidden address part(s) decoded: ${[...new Set(found)].join(', ')}`)
if (WRITE && total) {
  await payload.update({ collection: 'pages', id: page.id as number, data: { content } as never, overrideAccess: true, context: { skipNotify: true } })
  console.log('Saved.')
} else console.log(WRITE ? 'Nothing to save.' : 'Dry run: nothing written. Run with --write to save.')
process.exit(0)
