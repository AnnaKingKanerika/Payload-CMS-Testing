/** Addresses kanerika.com's download forms refuse ("Enter Your Organization Email"). */
export const FREE_MAIL = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'aol.com', 'icloud.com']

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
export const isFreeMail = (v: string) => FREE_MAIL.includes((v.trim().split('@')[1] ?? '').toLowerCase())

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
      headers: { 'Content-Type': 'application/json' },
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
