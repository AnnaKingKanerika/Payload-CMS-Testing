/**
 * The grey hint inside an empty form field (All Forms → a field's Placeholder), from its Field ID,
 * label and type. Used for forms the website creates on their first entry (saveEntry.ts) and by
 * scripts/forms/cleanup-forms.ts for existing forms without one.
 */

/** By Field ID (or a word in it). The first match wins. */
const BY_FIELD: [RegExp, string][] = [
  [/^(first[_-]?name|fname)$/i, 'Enter your first name'],
  [/^(last[_-]?name|lname|surname)$/i, 'Enter your last name'],
  [/organi[sz]ation|company/i, 'Enter your company name'],
  [/email/i, 'name@company.com'],
  [/name/i, 'Enter your full name'],
  [/phone|mobile|tel/i, 'Enter your phone number'],
  [/designation|job|title|role|position/i, 'Enter your job title'],
  [/website|url/i, 'https://www.company.com'],
  [/country/i, 'Select your country'],
  [/city|location/i, 'Enter your city'],
  [/date/i, 'Select a date'],
  [/time/i, 'Select a time'],
  [/requirement|service|interest/i, 'What do you need help with?'],
  [/message|comment|quer|question|details|description/i, 'Tell us about your project or question'],
]

export function placeholderFor(field: { name?: string | null; label?: string | null; blockType?: string | null }): string {
  const name = String(field.name ?? '')
  for (const [re, text] of BY_FIELD) if (re.test(name)) return text
  const label = String(field.label ?? '').replace(/\*|:/g, '').trim()
  for (const [re, text] of BY_FIELD) if (re.test(label)) return text
  if (field.blockType === 'email') return 'name@company.com'
  if (field.blockType === 'textarea') return 'Type your message here'
  if (field.blockType === 'number') return 'Enter a number'
  return label ? `Enter ${label.charAt(0).toLowerCase()}${label.slice(1)}` : 'Type here'
}

/** Field types that show a placeholder (as WITH_PLACEHOLDER in src/plugins/index.ts). */
export const PLACEHOLDER_TYPES = ['text', 'textarea', 'email', 'number', 'date', 'country', 'state', 'phone', 'select']
