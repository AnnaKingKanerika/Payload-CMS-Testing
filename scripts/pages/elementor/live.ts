/**
 * Read-only access to kanerika.com for the page migration: a page's original HTML (LiteSpeed's
 * optimisation bypassed, so the real stylesheet list and inline styles are visible) and the CSS
 * files it loads. GET only, 3 s apart, everything cached in wp-exports/cache (git-ignored), so a
 * second run never asks WordPress again.
 */
import fs from 'node:fs'
import path from 'node:path'

const SITE = 'https://kanerika.com'
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS page migration)' }
const PAUSE_MS = 3000
const HTML_DIR = path.resolve('wp-exports/cache/live')
const CSS_DIR = path.resolve('wp-exports/cache/elementor-css')
fs.mkdirSync(HTML_DIR, { recursive: true })
fs.mkdirSync(CSS_DIR, { recursive: true })

let last = 0
async function politeGet(url: string): Promise<Response> {
  const wait = last + PAUSE_MS - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  for (let attempt = 0; ; attempt++) {
    last = Date.now()
    const res = await fetch(url, { method: 'GET', headers: UA, redirect: 'follow' })
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await new Promise((r) => setTimeout(r, PAUSE_MS * 2 ** (attempt + 1)))
      continue
    }
    return res
  }
}

const cacheName = (url: string) => url.replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/[^a-z0-9.]+/gi, '_').slice(-180)

/** The page's original HTML (cached). `pathname` like "/privacy-policy/". */
export async function originalHtml(pathname: string, refresh = false): Promise<string> {
  const file = path.join(HTML_DIR, `${cacheName(pathname) || 'home'}.orig.html`)
  if (!refresh && fs.existsSync(file)) return fs.readFileSync(file, 'utf8')
  const res = await politeGet(`${SITE}${pathname}${pathname.includes('?') ? '&' : '?'}LSCWP_CTRL=before_optm`)
  if (!res.ok) throw new Error(`GET ${pathname}: HTTP ${res.status}`)
  const html = await res.text()
  fs.writeFileSync(file, html)
  return html
}

/** Stylesheet URLs a page loads, in order (version query removed). */
export function stylesheetLinks(html: string): string[] {
  const out: string[] = []
  for (const m of html.matchAll(/<link\b[^>]*>/g)) {
    const tag = m[0]
    if (!/rel=['"]stylesheet['"]/.test(tag)) continue
    const href = tag.match(/href=['"]([^'"]+)['"]/)?.[1]
    if (href) out.push(href.replace(/&#038;|&amp;/g, '&').replace(/\?ver=[^&]*$/, ''))
  }
  return out
}

/** The page's inline <style> blocks, by id ("" for unnamed ones). */
export function inlineStyles(html: string): { id: string; css: string }[] {
  return [...html.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/g)].map((m) => ({ id: m[1].match(/id=['"]([^'"]+)/)?.[1] ?? '', css: m[2] }))
}

/** A CSS file's text (cached), with relative url()s made absolute so fonts and images resolve. */
export async function cssFile(url: string): Promise<string> {
  const abs = url.startsWith('//') ? `https:${url}` : url.startsWith('/') ? `${SITE}${url}` : url
  // A page's own Elementor CSS gets a new ?ver= whenever it is saved in WordPress: cached per version.
  const ver = /\/elementor\/css\/post-\d+\.css/.test(abs) ? abs.match(/[?&]ver=([\w.-]+)/)?.[1] : undefined
  const file = path.join(CSS_DIR, cacheName(abs) + (ver ? `.v${ver}` : ''))
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8')
  const res = await politeGet(abs)
  const css = res.ok ? await res.text() : ''
  const base = abs.replace(/[^/]*$/, '')
  const fixed = css.replace(/url\(\s*(['"]?)(?!data:|https?:|\/\/|#)([^'")]+)\1\s*\)/g, (_m, q, u) => `url(${q}${new URL(u, base).href}${q})`)
  fs.writeFileSync(file, fixed)
  return fixed
}

/** The HTML of the page's own Elementor content (the "elementor elementor-<id>" element). */
export function contentHtml(html: string, wpId: number): string | null {
  const i = html.indexOf(`data-elementor-id="${wpId}"`)
  if (i < 0) return null
  const start = html.lastIndexOf('<div', i)
  // Walk the divs to find the matching close.
  const re = /<\/?div\b[^>]*>/g
  re.lastIndex = start
  let depth = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    depth += m[0][1] === '/' ? -1 : 1
    if (depth === 0) return html.slice(start, re.lastIndex)
  }
  return null
}
