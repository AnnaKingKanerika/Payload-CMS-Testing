/**
 * Who is logged in, and the admin bar's links for a page (/next/admin-bar). Shared by the admin bar
 * and the popups ("Hide for logged in users"): one request per page, whoever asks first.
 */

type Link = { label: string; href: string }

export type BarData = {
  user: { name: string; email: string; avatar: string | null; role: string | null } | null
  admin?: string
  profile?: string
  newItems?: Link[]
  edit?: Link[]
}

let last: { path: string; data: Promise<BarData> } | null = null

export function adminBarData(path: string): Promise<BarData> {
  if (last?.path !== path) {
    const data = fetch(`/next/admin-bar?path=${encodeURIComponent(path)}`, { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<BarData>) : { user: null }))
      .catch(() => ({ user: null }))
    last = { path, data }
  }
  return last.data
}
