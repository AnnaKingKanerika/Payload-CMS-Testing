import { sitePaths } from '@/lib/site/warm'

/**
 * GET /next/warm-paths → { paths: ["/", "/services/…/", …] }: every public address of the website,
 * pages first. Read after each deploy by .github/workflows/warm-cache.yml, which then visits each
 * one so it is built and cached before real visitors come (src/lib/site/warm.ts). Only addresses
 * anyone can open; nothing else.
 */
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  const all = await sitePaths()
  // Pages (services, products…) before posts: the most visited first.
  const paths = [...all.filter((p) => !p.startsWith('/blogs/')), ...all.filter((p) => p.startsWith('/blogs/'))]
  return Response.json({ paths }, { headers: { 'Cache-Control': 'no-store' } })
}
