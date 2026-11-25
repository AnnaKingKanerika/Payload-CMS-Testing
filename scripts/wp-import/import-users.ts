/**
 * Copies the WordPress users into the CMS from the snapshot (wp-exports/cache/users.json; no
 * request to WordPress): display name, email, role (map.ts roleFor) and WordPress ID.
 *
 *   npx tsx scripts/wp-import/import-users.ts --dry                 only print the plan
 *   npx tsx scripts/wp-import/import-users.ts --password=<pass>     import
 *
 * - New users get the given password; everyone should change it after the first login.
 * - A user who already exists in the CMS (same email) keeps their password and role; only the
 *   WordPress ID and missing name are filled in.
 * - Users without an email (WordPress system accounts) are skipped: the CMS needs one to log in.
 * Emails are never printed. Running it again updates instead of duplicating.
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

import { roleFor } from './map'

type WpUser = { id: number; name: string; email?: string; slug: string; roles?: string[] }

async function main() {
  const dry = process.argv.includes('--dry')
  const password = process.argv.find((a) => a.startsWith('--password='))?.slice('--password='.length)
  if (!dry && !password) throw new Error('Pass --password=<default password> (or --dry).')

  const users = JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache/users.json'), 'utf8')) as WpUser[]
  const payload = await getPayload({ config })
  let created = 0
  let updated = 0
  let skipped = 0

  for (const u of users.sort((a, b) => a.name.localeCompare(b.name))) {
    const wpRoles = (u.roles ?? []).join('+') || 'none'
    const role = roleFor(u.roles ?? [])
    const label = `${u.name.padEnd(28)} WP: ${wpRoles.padEnd(14)}`
    if (!u.email) {
      console.log(`  - ${label} skipped (no email: WordPress system account)`)
      skipped++
      continue
    }
    const email = u.email.trim().toLowerCase()
    const { docs } = await payload.find({
      collection: 'users',
      where: { or: [{ wpId: { equals: u.id } }, { email: { equals: email } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const existing = docs[0] as { id: number; name?: string | null; role?: string } | undefined
    if (existing) {
      console.log(`  = ${label} already in the CMS (#${existing.id}, keeps role "${existing.role}" and password)`)
      if (!dry)
        await payload.update({
          collection: 'users',
          id: existing.id,
          data: { wpId: u.id, ...(existing.name ? {} : { name: u.name }) } as never,
          overrideAccess: true,
        })
      updated++
      continue
    }
    console.log(`  + ${label} -> CMS role "${role}"`)
    if (!dry)
      await payload.create({
        collection: 'users',
        data: { email, password, name: u.name, role, wpId: u.id } as never,
        overrideAccess: true,
        // No welcome / verification emails.
        disableVerificationEmail: true,
      })
    created++
  }
  console.log(`\n${dry ? 'Would add' : 'Added'} ${created}, ${dry ? 'would link' : 'linked'} ${updated} existing, skipped ${skipped}.`)
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e?.message ?? e)
    if (e?.data?.errors) console.error(JSON.stringify(e.data.errors, null, 2))
    process.exit(1)
  },
)
