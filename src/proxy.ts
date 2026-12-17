import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'

import {
  GATE_COOKIE,
  gateToken,
  LOGIN_GATE_ENDPOINT,
  OPEN_ADMIN_PATHS,
  PROXY_KEY_HEADER,
  proxyKey,
  type LoginGateSettings,
} from './lib/loginGate'
import { GONE, matchRedirect, type RedirectRuleSet } from './lib/redirects/rules'

/**
 * Custom login URL (Settings > General > Login Security), like WPS Hide Login:
 * - visiting /{loginURL} sets a cookie and opens the normal login page;
 * - a logged-out visitor without that cookie who opens /admin is sent to the Redirection URL.
 * With no Login URL set, or if the settings cannot be read, nothing is blocked.
 * Emergency switch: set LOGIN_GATE_DISABLED=1 to turn it off.
 */

const CACHE_MS = 30_000
const GATE_MAX_AGE = 60 * 60 * 12 // 12 hours
const AUTH_COOKIE = 'payload-token'

let cache: { settings: LoginGateSettings | null; expires: number } | null = null

async function loadSettings(req: NextRequest, secret: string): Promise<LoginGateSettings | null> {
  if (cache && cache.expires > Date.now()) return cache.settings
  let settings: LoginGateSettings | null = null
  try {
    const res = await fetch(new URL(LOGIN_GATE_ENDPOINT, req.nextUrl.origin), {
      headers: { [PROXY_KEY_HEADER]: await proxyKey(secret) },
      cache: 'no-store',
    })
    if (res.ok) settings = (await res.json()) as LoginGateSettings
  } catch {
    settings = null
  }
  cache = { settings, expires: Date.now() + (settings ? CACHE_MS : 5_000) }
  return settings
}

function blocked(req: NextRequest, redirectionURL: string) {
  if (redirectionURL) {
    return NextResponse.redirect(new URL(redirectionURL, req.nextUrl.origin))
  }
  return new NextResponse('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain' } })
}

function withGateCookie(res: NextResponse, token: string) {
  res.cookies.set(GATE_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: GATE_MAX_AGE,
  })
  return res
}

/** Paths of the app itself (not website pages): they keep their URLs as they are. */
const APP_PATHS = /^\/(admin|api|next|_next)(\/|$)/

/**
 * Website pages are cached and the same for every visitor (src/app/(frontend)/[...segments]/page.tsx).
 * A request whose page depends on more than its path is sent to the live route instead
 * (src/app/(frontend)/kc-live), which builds the page on every request:
 * - previews (draft mode cookie, or the header / footer template preview cookie);
 * - a query string with anything other than ad / analytics tracking parameters (listing filters
 *   ?industries=…, ?topic=…, or parameters this list does not know).
 * Tracking parameters (?gclid=…, ?utm_source=…) do not change the page: those visits get the cached one
 * (as does Next.js's own ?_rsc=…, added when a link inside the site is followed).
 */
const LIVE_PREFIX = '/kc-live'
/** Website addresses with a route of their own (src/app/(frontend)/search): never sent to the live route. */
const OWN_ROUTES = /^\/search(\/|$)/
const PREVIEW_COOKIES = ['__prerender_bypass', 'kc-template-preview'] // Next.js draft mode; TEMPLATE_PREVIEW_COOKIE (src/lib/site/data.ts)
const TRACKING_PARAM =
  /^(_rsc|utm_[a-z0-9_]+|gclid|gclsrc|gbraid|wbraid|gad_source|gad_campaignid|dclid|fbclid|msclkid|li_fat_id|twclid|ttclid|igshid|yclid|_gl|_ga|_gac|mc_cid|mc_eid|hsa_[a-z]+|_hsenc|_hsmi|srsltid|s_kwcid|ef_id|trk|ref)$/i

function needsLivePage(req: NextRequest): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return true
  if (PREVIEW_COOKIES.some((name) => req.cookies.has(name))) return true
  for (const key of req.nextUrl.searchParams.keys()) if (!TRACKING_PARAM.test(key)) return true
  return false
}

/**
 * Redirects (Tools → Redirects), served here so every hit is counted. The rule set comes from
 * /next/redirect-rules (built from the database only when a redirect or page changed) and is kept
 * in memory for RULES_TTL_MS, so the database is not queried on every request. If it cannot be
 * loaded, the page renderer still applies the redirects (without counting hits).
 */
const RULES_TTL_MS = 30_000
let rules: { set: RedirectRuleSet | null; expires: number } | null = null

async function loadRules(req: NextRequest, secret: string): Promise<RedirectRuleSet | null> {
  if (rules && rules.expires > Date.now()) return rules.set
  let set: RedirectRuleSet | null = null
  try {
    const res = await fetch(new URL('/next/redirect-rules', req.nextUrl.origin), {
      headers: { [PROXY_KEY_HEADER]: await proxyKey(secret) },
      cache: 'no-store',
    })
    if (res.ok) set = (await res.json()) as RedirectRuleSet
  } catch {
    set = null
  }
  rules = { set, expires: Date.now() + (set ? RULES_TTL_MS : 5_000) }
  return set
}

export async function proxy(req: NextRequest, event: NextFetchEvent) {
  return clearStaleRedirects(req, await route(req, event))
}

const SLASH_COOKIE = 'kc_slash'
const CACHE_CLEARED_COOKIE = 'kc_cc'

/**
 * Until the 26 Nov 2026 deploy the site sent "/x/" to "/x" with a permanent redirect, which browsers
 * keep for good; now it sends "/x" to "/x/". A browser holding both loops (ERR_TOO_MANY_REDIRECTS).
 * Once per browser, the first page it loads tells it to drop its saved copy of this site
 * (Clear-Site-Data: "cache", which leaves cookies and logins alone), so the old redirects go.
 */
function clearStaleRedirects(req: NextRequest, res: Response): Response {
  if (req.method !== 'GET' || req.headers.get('sec-fetch-dest') !== 'document' || req.cookies.has(CACHE_CLEARED_COOKIE)) return res
  if (!(res instanceof NextResponse)) return res
  res.headers.set('Clear-Site-Data', '"cache"')
  res.cookies.set(CACHE_CLEARED_COOKIE, '1', { maxAge: 365 * 24 * 3600, path: '/', sameSite: 'lax' })
  return res
}

async function route(req: NextRequest, event: NextFetchEvent): Promise<Response> {
  const { pathname } = req.nextUrl
  const secret = process.env.PAYLOAD_SECRET

  // The live route has no address of its own (only the proxy's rewrites reach it): its URL goes to the page's.
  if (pathname === LIVE_PREFIX || pathname.startsWith(`${LIVE_PREFIX}/`)) {
    return NextResponse.redirect(new URL(`${pathname.slice(LIVE_PREFIX.length) || '/'}${req.nextUrl.search}`, req.url), 301)
  }

  // 1. Redirects, before anything else (as WordPress's Redirection plugin): the visitor gets the
  // redirect (or the 410 "Gone" answer) at once, and the hit is recorded in the background (atomic hits + 1).
  if (secret && !APP_PATHS.test(pathname)) {
    const set = await loadRules(req, secret)
    const hit = set ? matchRedirect(set, pathname, req.nextUrl.search) : null
    if (hit) {
      const key = await proxyKey(secret)
      event.waitUntil(
        fetch(new URL('/next/redirect-hit', req.nextUrl.origin), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', [PROXY_KEY_HEADER]: key },
          body: JSON.stringify({ id: hit.id }),
          cache: 'no-store',
        }).catch(() => undefined),
      )
      // 410 (Gone): the page was removed on purpose; a short plain answer, no redirect.
      if (hit.code === GONE) return new NextResponse('Gone', { status: GONE, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
      // 301, 302, 307 or 308, as set on the rule.
      return NextResponse.redirect(new URL(hit.to, req.url), hit.code)
    }
  }

  // 2. Website pages end in "/", like WordPress: /blogs/post-name → /blogs/post-name/ (one 301, query kept).
  // Files (matcher) and the app's own paths are left alone.
  if (!pathname.endsWith('/') && !APP_PATHS.test(pathname)) {
    // A plain URL: Next's own URL object would drop the added "/" again.
    const res = NextResponse.redirect(new URL(`${pathname}/${req.nextUrl.search}`, req.url), 301)
    // Never kept by the browser, so it can always be checked here (see clearStaleRedirects).
    res.headers.set('Cache-Control', 'no-store')
    if (req.cookies.get(SLASH_COOKIE)?.value === pathname) {
      // The same address again within seconds: the browser holds an old "/x/ → /x" redirect and
      // loops. Clear its saved copy of this site, then the "/x/" page loads normally.
      res.headers.set('Clear-Site-Data', '"cache"')
      res.cookies.delete(SLASH_COOKIE)
    } else {
      res.cookies.set(SLASH_COOKIE, pathname, { maxAge: 15, path: '/', sameSite: 'lax' })
    }
    return res
  }

  if (!secret) return NextResponse.next()

  const path = req.nextUrl.pathname.replace(/\/+$/, '') || '/'
  const isAdmin = path === '/admin' || path.startsWith('/admin/')

  // 3. Settings > General "Discourage search engines": website pages get X-Robots-Tag: noindex
  // (with the meta tag and robots.txt). Settings come from the same 30-second cache as the login gate.
  const settings = await loadSettings(req, secret)
  const site = () => {
    const live = !APP_PATHS.test(pathname) && !OWN_ROUTES.test(pathname) && needsLivePage(req)
    const res = live
      ? NextResponse.rewrite(new URL(`${LIVE_PREFIX}${pathname}${req.nextUrl.search}`, req.url))
      : NextResponse.next()
    if (settings?.noindex && !APP_PATHS.test(pathname)) res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }

  if (process.env.LOGIN_GATE_DISABLED === '1') return site()
  // Local dev auto-login (see admin.autoLogin in payload.config.ts): no hidden login URL needed.
  if (process.env.NODE_ENV !== 'production' && process.env.DEV_AUTO_LOGIN_EMAIL && isAdmin) return NextResponse.next()
  // Only /admin and single-segment paths can be affected by the login gate.
  if (!isAdmin && !/^\/[a-z0-9-]+$/i.test(path)) return site()
  if (!settings?.loginPath) return site()

  const token = await gateToken(secret, settings.loginPath)

  if (path.toLowerCase() === `/${settings.loginPath}`) {
    const target = new URL('/admin/login', req.nextUrl.origin)
    target.search = req.nextUrl.search
    return withGateCookie(NextResponse.redirect(target), token)
  }

  if (!isAdmin) return site()

  if (req.cookies.has(AUTH_COOKIE)) {
    // Logged in: refresh the gate so logging out and back in keeps working.
    return req.cookies.get(GATE_COOKIE)?.value === token
      ? NextResponse.next()
      : withGateCookie(NextResponse.next(), token)
  }

  if (req.cookies.get(GATE_COOKIE)?.value === token) return NextResponse.next()
  if (OPEN_ADMIN_PATHS.some((open) => path === open || path.startsWith(`${open}/`))) {
    return NextResponse.next()
  }

  return blocked(req, settings.redirectionURL)
}

export const config = {
  // Everything except the API, Next.js internals and static files.
  matcher: ['/((?!api/|_next/|brand/|.*\\.[a-z0-9]+$).*)'],
}
