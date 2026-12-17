import { formHeaders } from '@/lib/forms/recaptchaClient'
/** Personal mailboxes every form refuses (one list for the whole site: src/lib/forms/businessEmail.ts). */
export { FREE_MAIL_DOMAINS as FREE_MAIL, isFreeMail } from '@/lib/forms/businessEmail'

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())

/**
 * Sends a download form (Post page templates) and opens the file in a new tab.
 * The tab is opened right away, while the click still counts as the visitor's own action (browsers
 * block tabs opened later), and gets the file's address once the server accepts the form; the link
 * is never in the page itself. Throws the server's message when the form is refused.
 */
export async function submitDownload(data: Record<string, unknown>): Promise<void> {
  const tab = window.open('', '_blank')
  if (tab) tab.opener = null
  try {
    const res = await fetch('/next/form', {
      method: 'POST',
      headers: await formHeaders('download'),
      body: JSON.stringify({ kind: 'download', pageUrl: window.location.href, ...data }),
    })
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; url?: string }
    if (!res.ok || !body.ok) throw new Error(body.error || 'Something went wrong. Please try again.')
    if (body.url && tab) tab.location.href = body.url
    else if (body.url) window.location.href = body.url // the browser refused the new tab
    else tab?.close()
  } catch (err) {
    tab?.close()
    throw err instanceof Error ? err : new Error('Something went wrong. Please try again.')
  }
}
