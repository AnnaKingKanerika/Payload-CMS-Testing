import config from '@payload-config'
import { getPayload } from 'payload'

import { hasRole } from '@/access'
import { clearRedirectCache, GONE_TYPE } from '@/lib/redirects/fields'
import { planImport, type ExistingRule, type ImportRow } from '@/lib/redirects/importCsv'

/** Largest file accepted (a WordPress site's Redirection export is far smaller). */
const MAX_BYTES = 5 * 1024 * 1024
const MAX_ROWS = 10_000

export const maxDuration = 300

/**
 * POST /next/redirect-import {csv, dryRun} → Tools → Redirects → "Import from WordPress"
 * (src/lib/redirects/importCsv.ts). dryRun: the preview, nothing saved. Otherwise every row marked
 * "add" is created; the answer has each row's result (added, skipped as a duplicate, or the error).
 * Who can add redirects: administrators, editors and the SEO team (as the Redirects collection).
 */
export async function POST(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || !hasRole(user as never, 'administrator', 'editor', 'seo-team')) return Response.json({ error: 'Not allowed' }, { status: 403 })

  const body = (await request.json().catch(() => null)) as { csv?: unknown; dryRun?: unknown } | null
  const csv = typeof body?.csv === 'string' ? body.csv : ''
  if (!csv.trim()) return Response.json({ error: 'The file is empty.' }, { status: 400 })
  if (csv.length > MAX_BYTES) return Response.json({ error: 'The file is too large (5 MB at most).' }, { status: 400 })
  const dryRun = body?.dryRun !== false

  const { docs } = await payload.find({
    collection: 'redirects',
    select: { from: true, to: true, isPattern: true, position: true, type: true, enabled: true },
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
  })
  const existing = (docs as unknown as ExistingRule[]).filter((d) => typeof d.from === 'string')
  const plan = planImport(csv, existing)
  if (plan.rows.length > MAX_ROWS) return Response.json({ error: `Too many rows (${plan.rows.length}; ${MAX_ROWS} at most). Split the file.` }, { status: 400 })

  if (!dryRun) {
    // One by one, in file order. The checks already ran on the whole file (planImport, the same
    // checks a saved redirect gets), so the per-save check is skipped; the field checks (Old URL,
    // regex) still run. A row the database refuses is reported as an error.
    for (const row of plan.rows) {
      const r = row.redirect
      if (row.status !== 'add' || !r) continue
      try {
        await payload.create({
          collection: 'redirects',
          data: {
            from: r.from,
            isPattern: r.isPattern,
            type: r.type as '301',
            ...(r.type === GONE_TYPE ? {} : { to: { type: 'custom', url: r.to } }),
            enabled: r.enabled,
            note: r.note || (plan.format === 'redirection' ? 'Imported from WordPress Redirection' : ''),
            hits: r.hits,
          } as never,
          depth: 0,
          user,
          // Access was checked above; this keeps the imported Hits (nobody can set them by hand).
          overrideAccess: true,
          context: { skipRedirectChecks: true },
        })
      } catch (e) {
        row.status = 'error'
        row.reason = errorText(e)
      }
    }
    clearRedirectCache()
  }

  const count = (s: ImportRow['status']) => plan.rows.filter((r) => r.status === s).length
  return Response.json(
    {
      dryRun,
      format: plan.format,
      added: count('add'),
      skipped: count('duplicate'),
      errors: count('error'),
      rows: plan.rows.map(({ redirect: _r, ...row }) => row),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

function errorText(e: unknown): string {
  const data = (e as { data?: { errors?: { message?: string }[] } })?.data
  const first = data?.errors?.find((x) => x.message)?.message
  return first ?? (e instanceof Error ? e.message : String(e))
}
