import { popupsForPath } from '@/lib/popups/server'

/**
 * GET /next/popups?path=/services/rpa/ → the popups that may open by themselves on that page (with
 * when and how often), and the Elementor popup ids of the migrated pages' popup links. Small: a
 * popup's content is loaded only when it opens (/next/popups/<slug>).
 */
export async function GET(request: Request): Promise<Response> {
  const path = new URL(request.url).searchParams.get('path') || '/'
  try {
    return Response.json(await popupsForPath(path.slice(0, 500)))
  } catch {
    return Response.json({ rules: [], links: {} })
  }
}
