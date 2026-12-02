// Read-only: Settings → Email and the Actions Log of the latest submissions.
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'
const p = await getPayload({ config })
const g = (await p.findGlobal({ slug: 'email-settings' as never, overrideAccess: true })) as any
const mask = (s: string) => String(s).replace(/^(.{2})[^@]*/, '$1…')
console.log('@@ notifyOnSubmission:', g.notifyOnSubmission, '| recipients:', (g.recipients ?? []).map((r: any) => mask(r.email ?? r.address ?? JSON.stringify(r))).join(', ') || '(none)', '| subjectPrefix:', g.subjectPrefix ?? '')
const e = await p.find({ collection: 'form-entries' as never, sort: '-createdAt', limit: 12, depth: 0, overrideAccess: true })
for (const d of e.docs as any[]) console.log('@@', d.createdAt.slice(0, 16), 'form', d.form, '|', (d.actionsLog ?? d.actions_log ?? []).map((a: any) => `${a.action}:${a.status}${a.message ? ' (' + String(a.message).slice(0, 70) + ')' : ''}`).join(' ; ') || '(no log)')
process.exit(0)
