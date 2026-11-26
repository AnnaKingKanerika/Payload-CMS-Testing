'use client'

import { toast, useAuth, useDocumentInfo, useEditDepth } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import '../RedirectPrompt/index.scss'
import './index.scss'

type Info = { ok: boolean; error: string | null; owned: { table: string; label: string; count: number }[]; users: { id: number; label: string }[] }

/**
 * "Delete User" on a user's edit screen, as in WordPress: first choose what happens to their
 * content (move it to the Trash, or attribute it to another user), then the user is deleted
 * (src/app/(frontend)/next/delete-user). Administrators only; not shown on your own account.
 */
export function DeleteUser() {
  const depth = useEditDepth()
  const { id } = useDocumentInfo()
  const { user } = useAuth()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [info, setInfo] = useState<Info | null>(null)
  const [mode, setMode] = useState<'reassign' | 'trash'>('reassign')
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)

  const isAdmin = (user as { role?: string } | null)?.role === 'administrator'
  const visible = depth <= 1 && Boolean(id) && isAdmin && String(user?.id) !== String(id)

  useEffect(() => {
    if (!open || !id) return
    setInfo(null)
    fetch(`/next/delete-user?id=${encodeURIComponent(String(id))}`, { credentials: 'include', cache: 'no-store' })
      .then((r) => r.json())
      .then((d: Info) => setInfo(d))
      .catch(() => setInfo({ ok: false, error: 'Could not load this user’s content.', owned: [], users: [] }))
  }, [open, id])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy])

  if (!visible) return null

  const total = info?.owned.reduce((n, o) => n + o.count, 0) ?? 0
  const confirm = async () => {
    if (total && mode === 'reassign' && !to) return toast.error('Choose the user who gets the content.')
    setBusy(true)
    try {
      const res = await fetch('/next/delete-user', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, mode: total ? mode : 'reassign', reassignTo: total ? Number(to) : undefined }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok || !body?.ok) throw new Error(body?.error || `HTTP ${res.status}`)
      const who = info?.users.find((u) => String(u.id) === to)?.label
      toast.success(
        !total
          ? 'User deleted.'
          : mode === 'trash'
            ? `User deleted. Their content (${total}) was moved to the Trash.`
            : `User deleted. Their content (${total}) now belongs to ${who ?? 'the chosen user'}.`,
      )
      router.push('/admin/collections/users')
    } catch (e) {
      toast.error(`Could not delete the user: ${e instanceof Error ? e.message : String(e)}`)
      setBusy(false)
    }
  }

  return (
    <>
      <button className="kc-delete-user__open" onClick={() => setOpen(true)} type="button">
        Delete User
      </button>
      {open
        ? createPortal(
            <div className="kc-redirect-prompt" role="presentation">
              <div aria-labelledby="kc-delete-user-title" aria-modal="true" className="kc-redirect-prompt__box" role="dialog">
                <h2 id="kc-delete-user-title">Delete User</h2>
                {!info ? (
                  <p>Checking this user’s content…</p>
                ) : info.error ? (
                  <p className="kc-delete-user__error">{info.error}</p>
                ) : (
                  <>
                    {total ? (
                      <>
                        <p>This user has content:</p>
                        <ul className="kc-delete-user__owned">
                          {info.owned.map((o) => (
                            <li key={o.table}>
                              {o.label}: <strong>{o.count}</strong>
                            </li>
                          ))}
                        </ul>
                        <p>What should be done with content owned by this user?</p>
                        <fieldset className="kc-delete-user__choices" disabled={busy}>
                          <label>
                            <input checked={mode === 'trash'} name="kc-delete-mode" onChange={() => setMode('trash')} type="radio" /> Move all content to the
                            Trash
                            <span className="kc-delete-user__hint">Posts, pages and resources can be restored from the Trash, without an author. Uploaded files are kept.</span>
                          </label>
                          <label>
                            <input checked={mode === 'reassign'} name="kc-delete-mode" onChange={() => setMode('reassign')} type="radio" /> Attribute all content to:
                            <select disabled={mode !== 'reassign'} onChange={(e) => setTo(e.target.value)} value={to}>
                              <option value="">Select a user…</option>
                              {info.users.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        </fieldset>
                      </>
                    ) : (
                      <p>This user has no posts, pages or uploads. Delete the account?</p>
                    )}
                  </>
                )}
                <div className="kc-redirect-prompt__actions">
                  {info?.ok ? (
                    <button className="kc-redirect-prompt__primary kc-delete-user__confirm" disabled={busy} onClick={confirm} type="button">
                      {busy ? 'Deleting…' : 'Confirm Deletion'}
                    </button>
                  ) : null}
                  <button className="kc-redirect-prompt__secondary" disabled={busy} onClick={() => setOpen(false)} type="button">
                    Cancel
                  </button>
                </div>
                <p className="kc-redirect-prompt__hint">Deleting the user cannot be undone.</p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
