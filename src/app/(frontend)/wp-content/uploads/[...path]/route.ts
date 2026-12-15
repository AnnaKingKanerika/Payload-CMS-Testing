import config from '@payload-config'
import { getPayload, type Where } from 'payload'

/**
 * Old kanerika.com file links: /wp-content/uploads/2024/05/report.pdf (Google results, other sites,
 * emails, PDFs people saved). The files were copied into Media under their WordPress file names, so
 * the link is sent on (301) to the same file here: /api/media/file/report.pdf.
 *
 * WordPress names it also served, matched to the Media copy:
 * - a size it made: banner-768x272.webp → that size of the image if it has it, else the image;
 * - a big upload it shrank: photo-scaled.jpg → photo.jpg (and the other way round);
 * - its WebP copies: chart.png.webp ↔ chart.png.
 * A file that is not in Media gets a plain 404 (WordPress itself had more files than the site uses).
 */
const SIZE = /-\d+x\d+(?=\.[a-z0-9]+$)/i
const SCALED = /-scaled(?=\.[a-z0-9]+$)/i
const SIZE_NAMES = ['thumbnail', 'medium', 'large'] as const

/** The Media file names the requested name may be, best first. */
function candidates(name: string): string[] {
  const out: string[] = []
  const add = (n: string) => {
    if (!n || out.includes(n)) return
    out.push(n)
    // WebP copy <-> original (WordPress image converters add ".webp" after the extension).
    if (/\.(jpe?g|png|gif)\.webp$/i.test(n)) out.push(n.slice(0, -5))
    else if (/\.(jpe?g|png|gif)$/i.test(n)) out.push(`${n}.webp`)
  }
  add(name)
  const unsized = name.replace(SIZE, '')
  add(unsized)
  add(unsized.replace(SCALED, ''))
  if (!SCALED.test(unsized)) add(unsized.replace(/(\.[a-z0-9]+)$/i, '-scaled$1'))
  return out
}

type MediaDoc = { filename?: string | null; sizes?: Record<string, { filename?: string | null } | undefined> | null }

const notFound = () =>
  new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=300, s-maxage=600' } })

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await params
  let name: string
  try {
    name = decodeURIComponent(path[path.length - 1] ?? '')
  } catch {
    return notFound()
  }
  if (!name || !/\.[a-z0-9]+$/i.test(name)) return notFound()

  const names = candidates(name)
  const where: Where = {
    or: [
      { filename: { in: names } },
      // The exact sized file, made by the CMS with the same name WordPress gave it.
      ...SIZE_NAMES.map((s) => ({ [`sizes.${s}.filename`]: { equals: name } })),
    ],
  }
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'media',
    where,
    depth: 0,
    limit: 20,
    pagination: false,
    overrideAccess: true,
    select: { filename: true, sizes: true },
  })
  const found = docs as unknown as MediaDoc[]

  let file: string | undefined
  // 1. A CMS-made size with exactly this name.
  for (const d of found) {
    for (const s of SIZE_NAMES) if (d.sizes?.[s]?.filename === name) file = name
  }
  // 2. Otherwise the best-matching original.
  if (!file) {
    for (const n of names) {
      if (found.some((d) => d.filename === n)) {
        file = n
        break
      }
    }
  }
  if (!file) return notFound()

  const target = new URL(`/api/media/file/${encodeURIComponent(file)}`, request.url)
  return new Response(null, {
    status: 301,
    headers: { Location: target.toString(), 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
  })
}

export const HEAD = GET
