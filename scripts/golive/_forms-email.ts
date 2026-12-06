// Read-only: which forms have notification emails, and how many entries each form got.
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'
import { smtpStatus } from '@/lib/email/adapter'
const p = await getPayload({ config })
console.log('@@DB', (process.env.DATABASE_URL || '').replace(/^.*@/, '').replace(/\/.*/, ''), '| SMTP in this env:', (await smtpStatus(p)).configured)
const forms = (await p.find({ collection: 'forms' as never, limit: 0, pagination: false, depth: 0, overrideAccess: true })).docs as any[]
const since = new Date(Date.now() - 30 * 864e5).toISOString()
for (const f of forms) {
  const n = (await p.count({ collection: 'form-entries' as never, where: { form: { equals: f.id } } as never, overrideAccess: true })).totalDocs
  const n30 = (await p.count({ collection: 'form-entries' as never, where: { and: [{ form: { equals: f.id } }, { createdAt: { greater_than: since } }] } as never, overrideAccess: true })).totalDocs
  const to = (f.emails ?? []).map((e: any) => String(e.emailTo || '').replace(/^(.{2})[^@]*/, '$1…')).join(' ')
  console.log('@@', String(f.id).padEnd(4), (f.title || '').slice(0, 42).padEnd(43), `entries ${String(n).padEnd(5)} last30d ${String(n30).padEnd(4)}`, `emails ${(f.emails ?? []).length}`, to)
}
process.exit(0)
