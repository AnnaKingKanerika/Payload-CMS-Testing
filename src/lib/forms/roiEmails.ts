/**
 * Emails of the ROI calculators' forms (Payload Form → All Forms → Emails), set when a calculator's form
 * is created on its first entry; editors can change them there afterwards. Same wording as WordPress's
 * handlers (functions.php: kanerika_send_roi_alert). Sent by Form Builder once SMTP is set up.
 * {{field}} is replaced by the entry's answer of that name (src/app/(frontend)/wp-admin/admin-ajax.php).
 */

type Text = { type: 'text'; version: 1; text: string; format: number; mode: 'normal'; style: ''; detail: 0 }

const text = (t: string, bold = false): Text => ({ type: 'text', version: 1, text: t, format: bold ? 1 : 0, mode: 'normal', style: '', detail: 0 })

/** Rich text for Form Builder: one paragraph per block of lines (blank line between), line breaks kept. */
function message(body: string) {
  const paragraphs = body.split(/\n{2,}/).map((block) => ({
    type: 'paragraph',
    version: 1,
    direction: null,
    format: '',
    indent: 0,
    textFormat: 0,
    children: block.split('\n').flatMap((line, i) => (i ? [{ type: 'linebreak', version: 1 }, text(line)] : [text(line)])),
  }))
  return { root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children: paragraphs } }
}

const TEAM = 'marketing@kanerika.com'

/** FLIP Migration ROI calculator (send_roi_alert): the visitor's results and the team's lead alert. */
export const MIGRATION_ROI_EMAILS = [
  {
    emailTo: '{{email}}',
    emailFrom: `Kanerika <${TEAM}>`,
    subject: 'Your FLIP Migration ROI Results',
    message: message(
      [
        'Hi {{first_name}},',
        '',
        "Here's a summary of your FLIP Migration ROI estimate:",
        '',
        'Migration: {{migration}}\nComplexity: {{complexity}}\nTotal Assets: {{assets}}',
        '',
        'Manual Migration Cost: {{manual_cost}}\nFLIP Migration Cost: {{flip_cost}}\nEstimated Savings: {{savings}}',
        '',
        "That's roughly {{savings_pct}} in cost reduction — driven by FLIP's automated schema mapping, asset conversion, and validation, which eliminates most of the manual work in a standard migration.",
        '',
        "If you'd like to walk through what this looks like for your specific environment, we're happy to set up a call.",
        '',
        'Book a Call: https://kanerika.com/demo',
        '',
        'Best,\nAnna King\nKanerika',
      ].join('\n'),
    ),
  },
  {
    emailTo: TEAM,
    emailFrom: `Kanerika ROI Calculator <${TEAM}>`,
    replyTo: '{{email}}',
    subject: 'New ROI Lead: {{name}} — {{migration}}',
    message: message(
      [
        'New ROI lead from the website.',
        '',
        'Name: {{name}}\nEmail: {{email}}\nMigration Path: {{migration}}\nComplexity: {{complexity}}\nTotal Assets: {{assets}}\nManual Cost: {{manual_cost}}\nFLIP Cost: {{flip_cost}}\nSavings: {{savings}} ({{savings_pct}})\nPage: {{page_url}}',
      ].join('\n'),
    ),
  },
]
