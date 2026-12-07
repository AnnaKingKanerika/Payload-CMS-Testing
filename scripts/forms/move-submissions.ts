/**
 * Copies the entries of the old "Form Submissions" list into Payload Form → Submissions (Form
 * Builder entries), each under its form's name, with the page, tracking values and original date.
 * Safe to run again: an entry already copied (same form and original date) is skipped. The old list is not
 * changed; once every copy is checked it can be removed.
 *   npx tsx scripts/forms/move-submissions.ts          (add --dry to only count)
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

import { saveFormEntry, type Tracking } from '../../src/lib/forms/saveEntry'
import { FORM_ENTRIES_SLUG } from '../../src/plugins'

type Old = {
  id: number
  name?: string | null
  email?: string | null
  phone?: string | null
  organization?: string | null
  requirement?: string | null
  message?: string | null
  form?: string | null
  page?: string | null
  pageUrl?: string | null
  consent?: boolean | null
  tracking?: Tracking | null
  createdAt: string
}

async function main() {
  const dry = process.argv.includes('--dry')
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'form-submissions', depth: 0, limit: 0, pagination: false, sort: 'createdAt', overrideAccess: true })
  const pool = (payload.db as unknown as { pool: { query: (q: string, v: unknown[]) => Promise<unknown> } }).pool

  let copied = 0
  let skipped = 0
  for (const old of docs as Old[]) {
    const exists = await payload.find({
      collection: FORM_ENTRIES_SLUG,
      // Same original date (to the millisecond) and same form: already copied.
      where: { and: [{ createdAt: { equals: old.createdAt } }, { 'form.title': { equals: old.form || 'Contact form' } }] },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })
    if (exists.totalDocs) {
      skipped++
      continue
    }
    if (dry) {
      copied++
      continue
    }
    // Newsletter entries stored the address as the name too.
    const name = old.name && old.name !== old.email ? old.name : undefined
    const id = await saveFormEntry(
      payload,
      old.form || 'Contact form',
      {
        name,
        email: old.email,
        phone: old.phone,
        organization: old.organization,
        requirement: old.requirement,
        message: old.message,
        consent: Boolean(old.consent),
      },
      // Old entries keep any address (the work-email rule is for new website entries).
      { page: old.page ?? undefined, pageUrl: old.pageUrl ?? undefined, tracking: old.tracking ?? undefined, anyEmail: true },
    )
    // Keep the date it was really sent.
    await pool.query('update form_entries set created_at = $1, updated_at = $1 where id = $2', [old.createdAt, id])
    copied++
    console.log(`  #${old.id} ${old.form ?? ''} (${old.createdAt.slice(0, 10)}) → Submissions #${id}`)
  }
  console.log(`${dry ? '[dry run] would copy' : 'copied'} ${copied}, already there ${skipped}, old entries ${docs.length}`)
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
