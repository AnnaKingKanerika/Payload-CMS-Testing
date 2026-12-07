/**
 * Every website form takes work email addresses only (as kanerika.com's download forms did):
 * personal mailboxes (Gmail, Yahoo, Outlook.com…) are refused with a short message. Checked on
 * the server for every form (src/lib/forms/saveEntry.ts and the Submissions hook), and in the
 * browser by the forms that check before sending.
 */

export const FREE_MAIL_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'yahoo.co.uk',
  'ymail.com',
  'rocketmail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'aol.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'op.pl',
  'protonmail.com',
  'proton.me',
  'gmx.com',
  'gmx.de',
  'mail.com',
  'yandex.com',
  'rediffmail.com',
  'zohomail.com',
]

export const BUSINESS_EMAIL_MESSAGE = 'Please use your work email address.'

export const isFreeMail = (email: unknown): boolean => {
  if (typeof email !== 'string') return false
  const domain = email.trim().toLowerCase().split('@')[1]
  return Boolean(domain && FREE_MAIL_DOMAINS.includes(domain))
}

/** True when any email answer (a field whose name contains "mail") is a personal address. */
export const hasFreeMail = (answers: Iterable<[string, unknown]>): boolean => {
  for (const [field, value] of answers) if (/mail/i.test(field) && isFreeMail(value)) return true
  return false
}

/** A phone number as forms accept it: + or a digit first, then digits, spaces, dashes, dots, brackets. */
// Brackets, dot and dash escaped: browsers read the pattern attribute with the "v" flag.
export const PHONE_PATTERN = '[+0-9\\(][0-9 \\(\\)\\.\\-]{5,24}'
export const isPhone = (v: unknown) => typeof v === 'string' && new RegExp(`^${PHONE_PATTERN}$`).test(v.trim())

/** A visitor's input the site refuses; routes answer it with a 400 and the message. */
export class FormInputError extends Error {}

/** Wraps a form route: a FormInputError becomes { ok: false, error } with status 400. */
export const withFormErrors =
  (handler: (request: Request) => Promise<Response>) =>
  async (request: Request): Promise<Response> => {
    try {
      return await handler(request)
    } catch (e) {
      if (e instanceof FormInputError) return Response.json({ ok: false, error: e.message }, { status: 400 })
      throw e
    }
  }
