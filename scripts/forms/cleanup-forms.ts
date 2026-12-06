/**
 * All Forms cleanup (Payload Form). Three steps, in this order:
 *   1. Every submission gets its form's title in its "Form" (formName) column, so it keeps it
 *      after the form is deleted. Submissions are never deleted or moved.
 *   2. Forms nothing on the website submits to any more are deleted (REMOVE below: past webinars
 *      and their popups, old service popups, the old Contact Us form…; checked against every page,
 *      post, template, container, popup and the site's code on the live site, 6 Dec 2026). A form
 *      is only deleted when all its submissions have their form name saved.
 *   3. Text, email and message fields without a placeholder get one (src/lib/forms/placeholders.ts).
 *
 *   npx tsx scripts/forms/cleanup-forms.ts            # dry run: what would change
 *   npx tsx scripts/forms/cleanup-forms.ts --write    # do it
 *
 * Live: run with the live database settings and PAYLOAD_NO_PUSH=1, after the formName column
 * is deployed (migration 20261206_083542_form_entries_form_name).
 */
import 'dotenv/config'

import config from '@payload-config'
import { sql } from 'drizzle-orm'
import { getPayload } from 'payload'

import { PLACEHOLDER_TYPES, placeholderFor } from '@/lib/forms/placeholders'

const WRITE = process.argv.includes('--write')

/** Forms no page, post, template, popup or site code submits to (live audit, 6 Dec 2026). */
const REMOVE = [
  'Migrate to Microsoft Fabric Faster with FLIP',
  'Migrate to MS Faster - Popup',
  'AI-Powered Digital Twins for Preventive Maintenance',
  'AI-Powered Digital Twins for Preventive Maintenance - Popup',
  'Reduce Your Fabric Migration Cost with Microsoft Funding',
  '20th Aug 2026 - Microsoft Funding Webinar',
  'Sept 17th, 2026 - FDE Webinar',
  'MS Fabric 5X Faster with FLIP',
  'Oct 15th - Migration Office Hour',
  'FABCON Europe 2026 - Popup',
  'Oct 27th - AI-Powered Asset Intelligence',
  'AI-Powered Asset Intelligence',
  'Transforming Business with AI eBook Download Form',
  'Data Analytics Service Popup',
  'Data Governance Service Popup',
  'MS Copilot and Purview Workshop',
  'MS Fabric + AI Popup (Amit)',
  'Microsoft Fabric + AI Webinar Page Registration',
  '[field id="page_url"] Service Page Form',
  'Optimizing Microsoft Licensing for Enterprises',
  'Majd Microsoft Licensing Registration Popup',
  'Migration Service Whitepaper Popup',
  'LLM Security - Amit Jena',
  'Modernize Your Data Stack - Amit Jena',
  'Fast Track Your Migration from Tableau to Power BI',
  'Fast Track Your Migration webinar - Popup',
  'Micosoft Fabric Community Conference 2026',
  'informatica to Microsoft Fabric 5X Faster with AI - Popup',
  'informatica to Microsoft Fabric 5X Faster with AI',
  'Contact Form - Contact Us Page',
  'SSIS to Fabric Data Factory',
  'Dec 3rd - Fast Track Your ETL with Fabric',
]

const payload = await getPayload({ config })
const db = (payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> } }).drizzle
const host = (process.env.DATABASE_URL || '').replace(/^.*@/, '').replace(/[/:?].*/, '')
console.log(`Database: ${host.slice(0, 14)}…  ${WRITE ? 'WRITING' : 'dry run'}\n`)

// 1. Form names on submissions.
const missing = Number(
  (await db.execute(sql`select count(*)::int n from form_entries e join forms f on f.id = e.form_id where e.form_name is null or e.form_name = ''`)).rows[0].n,
)
console.log(`1. Submissions without a saved form name: ${missing}`)
if (WRITE && missing) {
  await db.execute(sql`update form_entries e set form_name = f.title from forms f where f.id = e.form_id and (e.form_name is null or e.form_name = '')`)
  console.log('   saved')
}

// 2. Unused forms.
type FormDoc = { id: number; title: string; fields?: Record<string, unknown>[] }
const forms = (await payload.find({ collection: 'forms', limit: 0, pagination: false, depth: 0, overrideAccess: true })).docs as unknown as FormDoc[]
const byTitle = new Map(forms.map((f) => [f.title, f]))
console.log(`\n2. Forms to delete (${REMOVE.length} listed):`)
let deleted = 0
let kept = 0
for (const title of REMOVE) {
  const f = byTitle.get(title)
  if (!f) {
    console.log(`   - "${title}": not in this database`)
    continue
  }
  const n = Number((await db.execute(sql`select count(*)::int n from form_entries where form_id = ${f.id}`)).rows[0].n)
  if (WRITE && Number((await db.execute(sql`select count(*)::int n from form_entries where form_id = ${f.id} and (form_name is null or form_name = '')`)).rows[0].n) > 0) {
    console.log(`   ! #${f.id} "${title}": some submissions have no form name, kept`)
    kept++
    continue
  }
  console.log(`   #${f.id} "${title}": ${n} submission(s) keep the form name`)
  if (WRITE) {
    await payload.delete({ collection: 'forms', id: f.id, overrideAccess: true })
    byTitle.delete(title)
  }
  deleted++
}
console.log(`   ${WRITE ? 'deleted' : 'would delete'}: ${deleted}${kept ? `, kept: ${kept}` : ''}`)

// 3. Placeholders on the forms that stay.
console.log('\n3. Placeholders:')
let filled = 0
let formsTouched = 0
for (const f of forms) {
  if (REMOVE.includes(f.title)) continue
  const fields = (f.fields ?? []).map((field) => {
    const type = String(field.blockType ?? '')
    if (!PLACEHOLDER_TYPES.includes(type) || (typeof field.placeholder === 'string' && field.placeholder.trim())) return field
    filled++
    return { ...field, placeholder: placeholderFor({ name: field.name as string, label: field.label as string, blockType: type }) }
  })
  const changed = fields.filter((x, i) => x !== (f.fields ?? [])[i])
  if (!changed.length) continue
  formsTouched++
  console.log(`   #${f.id} "${f.title}": ${changed.map((x) => `${String(x.name)} → "${String(x.placeholder)}"`).join(' · ')}`)
  if (WRITE) await payload.update({ collection: 'forms', id: f.id, data: { fields } as never, overrideAccess: true, context: { skipNotify: true } })
}
console.log(`   ${WRITE ? 'filled' : 'would fill'}: ${filled} field(s) in ${formsTouched} form(s)`)
console.log(WRITE ? '\nDone.' : '\nDry run: nothing written. Run with --write to save.')
process.exit(0)
