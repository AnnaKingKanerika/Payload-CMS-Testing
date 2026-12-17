import config from '@payload-config'
import { getPayload, type Where } from 'payload'

import { isEditorOrAdmin } from '@/access'
import { entriesToCsv, formQuestions, type CsvEntry, type CsvQuestion } from '@/lib/forms/entriesCsv'

const PAGE = 500
/** Most entries in one file (a guard; the site has far fewer). */
const MAX_ROWS = 50_000

/**
 * GET /next/form-entries-csv?where={…}&tz=-330 → Payload Form → Submissions as a CSV file: one column
 * per question (src/lib/forms/entriesCsv.ts). `where` is the Submissions list's own filter (form,
 * status, dates, search; JSON), so the file holds what the list shows. Administrators and editors
 * only (entries are leads); read with the user's own access.
 */
export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || !isEditorOrAdmin(user)) return Response.json({ error: 'Not allowed' }, { status: 403 })

  const params = new URL(request.url).searchParams
  let where: Where | undefined
  try {
    const raw = params.get('where')
    where = raw ? (JSON.parse(raw) as Where) : undefined
  } catch {
    return Response.json({ error: 'Bad filter' }, { status: 400 })
  }
  const tz = Math.max(-840, Math.min(840, Number(params.get('tz')) || 0))

  const entries: CsvEntry[] = []
  const formIds = new Set<number>()
  for (let page = 1; entries.length < MAX_ROWS; page++) {
    const res = await payload.find({
      collection: 'form-entries',
      where,
      depth: 0,
      limit: PAGE,
      page,
      sort: '-createdAt',
      overrideAccess: false,
      user,
    })
    for (const d of res.docs as unknown as (CsvEntry & { form?: number | { id: number } | null })[]) {
      const form = d.form && typeof d.form === 'object' ? d.form.id : d.form
      if (typeof form === 'number') formIds.add(form)
      entries.push(d)
    }
    if (!res.hasNextPage) break
  }

  // Columns in the order of the form's fields, with their labels (one form). Several forms: every
  // form's questions, plus a Form column.
  const questions: CsvQuestion[] = []
  const formNames = new Set(entries.map((e) => e.formName ?? ''))
  if (formIds.size) {
    const { docs } = await payload.find({
      collection: 'forms',
      where: { id: { in: [...formIds] } },
      depth: 0,
      limit: formIds.size,
      pagination: false,
      overrideAccess: false,
      user,
    })
    const seen = new Set<string>()
    for (const f of docs)
      for (const q of formQuestions((f as { fields?: unknown }).fields))
        if (!seen.has(q.id)) {
          seen.add(q.id)
          questions.push(q)
        }
  }
  const several = formIds.size > 1 || formNames.size > 1

  const csv = entriesToCsv(entries, questions, { withFormName: several, tzOffset: tz })
  const one = !several ? [...formNames][0] : ''
  const base = (one || 'submissions').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'submissions'
  const name = `${base}-${new Date().toISOString().slice(0, 10)}.csv`
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
    },
  })
}
