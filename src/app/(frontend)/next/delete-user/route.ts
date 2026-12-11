import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

/**
 * Deleting a user, WordPress style (src/components/admin/DeleteUser): first decide what happens to
 * their content.
 *   GET  /next/delete-user?id=5                       → what they own (counts) and who can take it
 *   POST /next/delete-user {id, mode, reassignTo?}    → mode "reassign": everything becomes reassignTo's;
 *                                                       mode "trash": their posts / pages / … go to Trash
 * then the user is deleted. Administrators only; not yourself, not the last administrator.
 * Payload's own Delete is switched off for users (Users access.delete), so this is the only way.
 *
 * Authors are changed in the database directly (main and version tables): saving each post through
 * Payload would publish pending drafts or create new versions.
 */

type Query = (q: string, v?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>
type Pool = { query: Query; connect: () => Promise<{ query: Query; release: () => void }> }
type Ref = { table: string; column: string; trashable: boolean }

/** Labels of the tables that hold a user's content, for the dialog. */
const LABELS: Record<string, string> = {
  posts: 'Posts',
  pages: 'Pages',
  checklists: 'Checklists',
  data_sheets: 'Data Sheets',
  pillar_pages: 'Pillar Pages',
  case_studies: 'Case Studies',
  webinars: 'Webinars',
  media: 'Media files (uploaded by)',
}

const isAdmin = (u: unknown) => (u as { role?: string } | null)?.role === 'administrator'

/** Every column that points at a user, found in the database (author, reviewed by, uploaded by…). */
async function userRefs(pool: Pool): Promise<Ref[]> {
  const { rows } = await pool.query(`
    select k.table_name as t, k.column_name as c,
      exists (select 1 from information_schema.columns d where d.table_schema = 'public' and d.table_name = k.table_name and d.column_name = 'deleted_at') as trashable
    from information_schema.referential_constraints rc
    join information_schema.key_column_usage k on k.constraint_name = rc.constraint_name and k.table_schema = 'public'
    join information_schema.key_column_usage u on u.constraint_name = rc.unique_constraint_name
    where u.table_name = 'users' and u.table_schema = 'public'`)
  return rows
    .map((r) => ({ table: String(r.t), column: String(r.c), trashable: Boolean(r.trashable) }))
    // Sessions, preferences, locks and settings are not content: they go with the user.
    .filter((r) => !/^(users_|payload_|media_settings)/.test(r.table))
}

/** What the user owns: content they wrote (main tables, not in Trash) and files they uploaded. */
async function counts(pool: Pool, refs: Ref[], id: number) {
  const out: { table: string; label: string; count: number }[] = []
  for (const r of refs.filter((x) => !x.table.startsWith('_') && (x.column === 'author_id' || x.column === 'uploaded_by_id'))) {
    const { rows } = await pool.query(
      `select count(*)::int as n from "${r.table}" where "${r.column}" = $1${r.trashable ? ' and deleted_at is null' : ''}`,
      [id],
    )
    const n = Number(rows[0]?.n ?? 0)
    if (n) out.push({ table: r.table, label: LABELS[r.table] ?? r.table, count: n })
  }
  return out
}

async function context(request: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  const pool = (payload.db as unknown as { pool: Pool }).pool
  return { payload, user, pool }
}

const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status })

async function checkTarget(payload: Payload, me: { id: number | string }, id: number) {
  if (!Number.isInteger(id)) return 'Unknown user.'
  if (String(me.id) === String(id)) return 'You cannot delete your own account.'
  const target = await payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true }).catch(() => null)
  if (!target) return 'This user no longer exists.'
  if (isAdmin(target)) {
    const admins = await payload.count({ collection: 'users', where: { role: { equals: 'administrator' } }, overrideAccess: true })
    if (admins.totalDocs <= 1) return 'This is the only administrator: make someone else an administrator first.'
  }
  return null
}

export async function GET(request: Request): Promise<Response> {
  const { payload, user, pool } = await context(request)
  if (!user || !isAdmin(user)) return fail('Only administrators can delete users.', 403)
  const id = Number(new URL(request.url).searchParams.get('id'))
  const problem = await checkTarget(payload, user, id)
  const owned = problem ? [] : await counts(pool, await userRefs(pool), id)
  const others = await payload.find({
    collection: 'users',
    where: { id: { not_equals: id } },
    depth: 0,
    limit: 0,
    pagination: false,
    sort: 'name',
    select: { name: true, email: true, role: true },
    overrideAccess: true,
  })
  return Response.json(
    {
      ok: !problem,
      error: problem,
      owned,
      users: others.docs.map((u) => ({ id: u.id, label: `${(u as { name?: string }).name || u.email} (${(u as { role?: string }).role ?? 'user'})` })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(request: Request): Promise<Response> {
  const { payload, user, pool } = await context(request)
  if (!user || !isAdmin(user)) return fail('Only administrators can delete users.', 403)
  let body: { id?: unknown; mode?: unknown; reassignTo?: unknown }
  try {
    body = await request.json()
  } catch {
    return fail('Bad request.')
  }
  const id = Number(body.id)
  const problem = await checkTarget(payload, user, id)
  if (problem) return fail(problem)
  const refs = await userRefs(pool)
  const owned = await counts(pool, refs, id)
  const to = Number(body.reassignTo)
  // Nothing to hand over (the dialog then sends no one): the user is just deleted. Links to them in
  // old versions or "reviewed by" are cleared by the database, as with "Move to Trash".
  const nothingOwned = !owned.length && !(body.mode === 'reassign' && Number.isInteger(to) && to !== id)
  const mode = nothingOwned ? 'trash' : body.mode === 'reassign' ? 'reassign' : body.mode === 'trash' ? 'trash' : null
  if (!mode) return fail('Choose what to do with the content.')
  if (mode === 'reassign') {
    if (!Number.isInteger(to) || to === id) return fail('Choose the user who gets the content.')
    const exists = await payload.findByID({ collection: 'users', id: to, depth: 0, overrideAccess: true }).catch(() => null)
    if (!exists) return fail('That user no longer exists.')
  }

  let changed = 0
  // One connection for the whole change, so it is all-or-nothing.
  const db = await pool.connect()
  await db.query('begin')
  try {
    if (mode === 'reassign') {
      // Every reference (author, reviewed by, uploaded by), also in old versions and the Trash.
      for (const r of refs) changed += (await db.query(`update "${r.table}" set "${r.column}" = $1 where "${r.column}" = $2`, [to, id])).rowCount ?? 0
    } else {
      // Their posts, pages, … to the Trash (can be restored there). Files and "reviewed by" are kept;
      // the link to the deleted user is cleared by the database.
      for (const r of refs.filter((x) => x.trashable && x.column === 'author_id')) {
        changed += (await db.query(`update "${r.table}" set deleted_at = now() where "${r.column}" = $1 and deleted_at is null`, [id])).rowCount ?? 0
      }
    }
    await db.query('commit')
  } catch (e) {
    await db.query('rollback').catch(() => {})
    return fail(`Nothing was changed: ${e instanceof Error ? e.message : String(e)}`, 500)
  } finally {
    db.release()
  }

  await payload.delete({ collection: 'users', id, overrideAccess: true })
  return Response.json({ ok: true, mode, owned, changed })
}
