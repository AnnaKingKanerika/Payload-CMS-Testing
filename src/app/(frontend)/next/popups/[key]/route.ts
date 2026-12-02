import { popupContent } from '@/lib/popups/server'

/** GET /next/popups/<slug> (or /next/popups/wp-<Elementor id>) → the popup's content, look and form. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }): Promise<Response> {
  const { key } = await params
  if (!/^[\w-]{1,120}$/.test(key)) return Response.json({ error: 'not found' }, { status: 404 })
  const popup = await popupContent(key)
  if (!popup) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json(popup)
}
