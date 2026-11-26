/**
 * Marks downloaded submissions as keep / test / spam / duplicate with a reason, and writes a review
 * CSV next to the cache file (git-ignored, personal data). Prints counts only.
 *   npx tsx scripts/wp-import/classify-form-submissions.ts wp-exports/cache/form-submissions-2026-11-26.json
 */
import fs from 'fs'

type Sub = { id: number; created_at_gmt: string; form?: { name?: string }; fields: Record<string, string>; verdict?: string; reason?: string }

const META = new Set(['Form Name (ID)', 'Submission ID', 'Created At', 'Referrer', 'Page Title', 'Page URL', 'GCLID', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'UTM Term', 'UTM Content'])
const isEmailKey = (k: string) => /mail/i.test(k)
const isNameKey = (k: string) => /name/i.test(k) && !/form name|organization name|org_name/i.test(k)
const isTextKey = (k: string) => /help|message|enquiry|requir|reason/i.test(k)

const TEST = /\b(test(ing)?|asdf+|qwerty|dummy|lorem|ipsum)\b/i
const TEST_EMAIL = /@(kanerika\.com|example\.(com|org)|test\.com|mailinator\.com|yopmail\.com)$|^(test|abc|xyz)[0-9]*@/i
const SPAM_ANY = /\b(crypto|bitcoin|casino|betting|gambl\w*|loans?|viagra|cialis|porn\w*|sex\w*|escort|dating|forex|binary options|telegram|whats ?app me|earn \$|make money)\b/i
const SPAM_PITCH = /\b(seo|backlinks?|link ?building|guest ?post(s|ing)?|rank(ing)? (your|on|higher)|traffic to your|website (design|redesign|development)|web ?design|app development|lead generation|outsourc\w*|virtual assistants?|first page of google|domain authority|dofollow|sponsored post)\b/i
// Unsolicited offers that are spam for a contact form (not for "Write for us").
const SPAM_OFFER = new RegExp(
  [
    'special edition', 'editorial feature', 'we have selected kanerika', 'feature (kanerika|your company)[^.]{0,40}(edition|magazine|issue)', 'cio times',
    '(file|list|database) of (companies|key decision|decision[- ]makers|contacts)', 'attendees? list', 'verified contact', 'verified, up-to-date database',
    'link insertions?', 'place a link', 'selling links', 'charge for a link', 'guest (blog|article|post)', 'publish(ing)? an article', 'media placements?',
    'blog collaboration', 'partnerships? with relevant websites', 'link exchange',
    '(laptop|device) (purchase|procurement|acquisition)', 'authorized resellers', 'jooble', 'barter',
    'upcoming edition', 'business insights magazine', 'cio coverage', 'leadership awards', 'award recognition',
    'verified (list|database)', 'contact list', 'media kit', 'ads? rates', 'promot(e|ing) my content', 'publishing my content',
    'company description in (your|the) article', 'antidetect', 'medical billing', 'cocktail reception',
  ].join('|'),
  'i',
)
const NON_LATIN = /[Ѐ-ӿ؀-ۿ一-鿿぀-ヿ가-힯]/
const URL_RE = /https?:\/\/|www\./gi

/** Random-looking name: one long token with many case switches or no vowels. */
const gibberish = (s: string) => {
  const t = s.trim()
  if (!t) return false
  if (/^[A-Za-z]{7,}$/.test(t) && (t.match(/[a-z][A-Z]/g)?.length ?? 0) >= 2) return true
  return t.length >= 6 && !/\s/.test(t) && !/[aeiouy]/i.test(t)
}

function classify(s: Sub): [string, string] {
  const f = s.fields
  const form = s.form?.name ?? ''
  const writeForUs = /write for us/i.test(form)
  const entries = Object.entries(f).filter(([k]) => !META.has(k))
  const emails = entries.filter(([k]) => isEmailKey(k)).map(([, v]) => v.trim())
  const names = entries.filter(([k]) => isNameKey(k)).map(([, v]) => v)
  const text = entries.filter(([k]) => isTextKey(k)).map(([, v]) => v).join(' \n ')
  const all = entries.map(([, v]) => v).join(' \n ')

  if (emails.some((e) => TEST_EMAIL.test(e))) return ['test', 'test / internal email address']
  // Short answers (name, job title, company, address…): "test" anywhere. Messages: only a message that
  // starts with it or is a short note with it, so "we need testing services" is kept.
  const short = entries.filter(([k, v]) => !isEmailKey(k) && !isTextKey(k) && !/shortcode|^page$/i.test(k) && v.length <= 80).map(([, v]) => v)
  if (short.some((v) => TEST.test(v))) return ['test', 'the word "test" (or similar) in a name / job title / company field']
  if (/^\W*(test(ing)?|asdf+|qwerty|dummy|lorem)\b/i.test(text) || (text.length < 40 && TEST.test(text))) return ['test', 'a test message']
  if (emails.length && emails.every((e) => !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e))) return ['spam', 'invalid email address']
  if (SPAM_ANY.test(all)) return ['spam', `spam words ("${all.match(SPAM_ANY)![0]}")`]
  if (NON_LATIN.test(text)) return ['spam', 'message in a non-Latin script']
  if (names.some(gibberish)) return ['spam', 'random-looking name']
  if (!writeForUs && SPAM_PITCH.test(text)) return ['spam', `sales pitch ("${text.match(SPAM_PITCH)![0]}")`]
  if (!writeForUs && SPAM_OFFER.test(text)) return ['spam', `unsolicited offer ("${text.match(SPAM_OFFER)![0]}")`]
  if ((text.match(URL_RE)?.length ?? 0) >= (writeForUs ? 4 : 2)) return ['spam', 'many links in the message']
  return ['keep', '']
}

const csv = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`

function main() {
  const file = process.argv[2]
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { submissions: Sub[] }
  const subs = [...data.submissions].sort((a, b) => a.created_at_gmt.localeCompare(b.created_at_gmt))
  const seen = new Map<string, number>()
  for (const s of subs) {
    const [v, r] = classify(s)
    s.verdict = v; s.reason = r
    if (v !== 'keep') continue
    // The same form sent again with the same answers within 30 minutes: keep the first.
    const key = `${s.form?.name}|${JSON.stringify(Object.entries(s.fields).filter(([k]) => !META.has(k)).sort())}`
    const t = Date.parse(`${s.created_at_gmt.replace(' ', 'T')}Z`)
    const prev = seen.get(key)
    if (prev !== undefined && t - prev < 30 * 60_000) { s.verdict = 'duplicate'; s.reason = 'same answers sent again within 30 minutes' }
    else seen.set(key, t)
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 1))

  const review = file.replace(/\.json$/, '-review.csv')
  const lines = ['Verdict,Reason,Form,Date (UTC),Name,Email,Message / requirement,WordPress ID']
  for (const s of subs.filter((x) => x.verdict !== 'keep')) {
    const e = Object.entries(s.fields).filter(([k]) => !META.has(k))
    lines.push([s.verdict, s.reason, s.form?.name, s.created_at_gmt,
      e.filter(([k]) => isNameKey(k)).map(([, v]) => v).join(' / '),
      e.filter(([k]) => isEmailKey(k)).map(([, v]) => v).join(' / '),
      e.filter(([k]) => isTextKey(k)).map(([, v]) => v).join(' / ').slice(0, 300), s.id].map(csv).join(','))
  }
  fs.writeFileSync(review, '﻿' + lines.join('\r\n'))

  const tally: Record<string, Record<string, number>> = {}
  for (const s of subs) { const f = (s.form?.name ?? '?').trim(); (tally[f] ??= { keep: 0, test: 0, spam: 0, duplicate: 0 })[s.verdict!]++ }
  const tot = { keep: 0, test: 0, spam: 0, duplicate: 0 } as Record<string, number>
  for (const t of Object.values(tally)) for (const k of Object.keys(tot)) tot[k] += t[k]
  console.log('TOTAL', JSON.stringify(tot))
  const reasons: Record<string, number> = {}
  for (const s of subs) if (s.verdict !== 'keep') reasons[s.reason!.replace(/ \(".*"\)/, '')] = (reasons[s.reason!.replace(/ \(".*"\)/, '')] ?? 0) + 1
  console.log('REASONS', JSON.stringify(reasons))
  for (const [f, t] of Object.entries(tally).sort((a, b) => b[1].keep - a[1].keep)) console.log(String(t.keep).padStart(4), 'keep |', `test ${t.test} spam ${t.spam} dup ${t.duplicate}`.padEnd(22), '|', f)
  console.log('review file:', review)
}
main()
