import { NextResponse, type NextRequest } from 'next/server'

import {
  GATE_COOKIE,
  gateToken,
  LOGIN_GATE_ENDPOINT,
  OPEN_ADMIN_PATHS,
  PROXY_KEY_HEADER,
  proxyKey,
  type LoginGateSettings,
} from './lib/loginGate'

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

export async function proxy(req: NextRequest) {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret || process.env.LOGIN_GATE_DISABLED === '1') return NextResponse.next()

  const path = req.nextUrl.pathname.replace(/\/+$/, '') || '/'
  const isAdmin = path === '/admin' || path.startsWith('/admin/')
  // Only /admin and single-segment paths can be affected.
  if (!isAdmin && !/^\/[a-z0-9-]+$/i.test(path)) return NextResponse.next()

  const settings = await loadSettings(req, secret)
  if (!settings?.loginPath) return NextResponse.next()

  const token = await gateToken(secret, settings.loginPath)

  if (path.toLowerCase() === `/${settings.loginPath}`) {
    const target = new URL('/admin/login', req.nextUrl.origin)
    target.search = req.nextUrl.search
    return withGateCookie(NextResponse.redirect(target), token)
  }

  if (!isAdmin) return NextResponse.next()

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
