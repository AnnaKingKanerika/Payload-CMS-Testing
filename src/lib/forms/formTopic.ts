/**
 * "Form topic" of a page (Pages → Summary → Form topic): forms on the page open with their message
 * box filled in, "I need help with <topic> solutions.", as kanerika.com's service pages did.
 * Only money pages (services, migration, product, industries, technology, partners, business
 * functions, contact) get one from their title; on other pages it is empty and forms stay empty.
 */

/** Section landing pages and contact pages: a general topic (their title would read oddly). */
const GENERAL: Record<string, string> = {
  '/services/': 'Data & AI',
  '/services/locations/': 'Data & AI',
  '/services/migration/': 'Data Migration',
  '/product/': 'Data & AI',
  '/industries/': 'Data & AI',
  '/technology/': 'Data & AI',
  '/partners/': 'Data & AI',
  '/business-functions/': 'Data & AI',
  '/contact-us/': 'Data & AI',
  '/schedule-a-free-consultation/': 'Data & AI',
}

/** Pages under these, and the top-level "…-services" pages, are money pages. */
const MONEY_SECTIONS = /^\/(services|product|industries|technology|partners|business-functions)\/./
const MONEY_TOP = /^\/[a-z0-9-]+-services\/$/

const normal = (path: string) => `/${path.replace(/^\/+|\/+$/g, '')}/`

export const isMoneyPage = (path: string | null | undefined) => {
  if (!path) return false
  const p = normal(path)
  return p in GENERAL || MONEY_SECTIONS.test(p) || MONEY_TOP.test(p)
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&rsquo;|&#8217;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')

/** The topic a money page gets by default (from its title); null for other pages. */
export function defaultFormTopic(title: string | null | undefined, path: string | null | undefined): string | null {
  if (!isMoneyPage(path)) return null
  const general = GENERAL[normal(path!)]
  if (general) return general
  let t = decode(String(title ?? '')).trim()
  // "Power BI Consulting, Implementation & Migration Services", "AI Recruitment Agent for Resume
  // Screening…", "X: Y", "X | Y": the part before.
  t = t.split(/\s*[,:|]\s*|\s+[-–—]\s+|\s+for\s+/i)[0]
  t = t.replace(/\s+(Solutions Partner|Partner|Industry|Solutions?|Services?|Support)$/i, '').trim()
  return t || general || null
}

/**
 * The message a form opens with on a page with this topic: "… solutions.", or "… Migration." for
 * the migration pages' form (its WordPress wording).
 */
export const formTopicMessage = (topic: string, ending: 'solutions' | 'Migration' = 'solutions') => {
  const cut = ending === 'Migration' ? /\s+migrations?\.?$/i : /\s+solutions?\.?$/i
  return `I need help with ${topic.replace(cut, '').trim()} ${ending}.`
}

/** Form Builder default values: replaced with the page's form topic (empty without one). */
export const FORM_TOPIC_TOKEN = /\{\{\s*form_topic\s*\}\}/g
export const hasFormTopicToken = (v: string) => /\{\{\s*form_topic\s*\}\}/.test(v)
