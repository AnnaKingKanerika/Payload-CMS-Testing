'use client'

import {
  FormSubmit,
  PopupList,
  toast,
  useConfig,
  useDocumentInfo,
  useForm,
  useFormFields,
  useFormModified,
  useModal,
} from '@payloadcms/ui'
import { ScheduleDrawer } from '@payloadcms/ui/elements/PublishButton/ScheduleDrawer'
import React, { useCallback, useEffect, useState } from 'react'

import { discardChanges, unpublishedStatus } from '../LeavePrompt'
import { LocalTime } from '../LocalTime'

import './styles.scss'

/**
 * Editor toolbar buttons for the WordPress content types (admin.components.edit in createContentType):
 *   Preview  - saves unsaved edits as a draft, then opens the page on the website (drafts included)
 *   Publish / Publish changes, with the arrow menu:
 *     Save Draft · Schedule Publish… · Discard changes (back to the live version) · Switch to Draft (takes a live post off the website) · Cancel schedule
 * "Save Draft" also has its own button (autosave.showSaveDraftButton).
 * Like WordPress, a document that is not live yet and has a Published Date in the future shows
 * "Schedule" instead of "Publish": it is saved as a draft and published automatically at that date
 * (same mechanism as Quick Edit's Scheduled status).
 */

/** Saves the form as a draft, like Payload's "Save Draft" button. */
function useSaveDraft() {
  const { id, collectionSlug } = useDocumentInfo()
  const { config } = useConfig()
  const { submit } = useForm()
  const modified = useFormModified()
  return useCallback(
    async (force = false) => {
      if (!modified && !force && id) return true
      const res = await submit({
        action: `${config.serverURL}${config.routes.api}/${collectionSlug}${id ? `/${id}` : ''}?depth=0&draft=true`,
        method: id ? 'PATCH' : 'POST',
        overrides: { _status: 'draft' },
        skipValidation: true,
      })
      return Boolean(res?.res?.ok)
    },
    [modified, submit, config.serverURL, config.routes.api, collectionSlug, id],
  )
}

export function PublishButton() {
  const {
    id,
    collectionSlug,
    hasPublishedDoc,
    hasPublishPermission,
    setHasPublishedDoc,
    setMostRecentVersionIsAutosaved,
    setUnpublishedVersionCount,
    unpublishedVersionCount,
    uploadStatus,
  } = useDocumentInfo()
  const { config } = useConfig()
  const { getData, setModified, submit } = useForm()
  const modified = useFormModified()
  const { isModalOpen, toggleModal } = useModal()
  const publishedAt = useFormFields(([fields]) => fields?.publishedAt?.value) as string | null | undefined
  const saveDraft = useSaveDraft()
  const [scheduledAt, setScheduledAt] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const drawerSlug = `schedule-publish-${id}`
  const drawerOpen = isModalOpen(drawerSlug)

  // When the document waits for a scheduled publish (re-checked after the schedule drawer closes).
  useEffect(() => {
    if (!id || !collectionSlug || drawerOpen) return
    let live = true
    fetch(`/next/quick-edit?collection=${collectionSlug}&id=${id}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { scheduledAt: null }))
      .then((d: { scheduledAt: string | null }) => live && setScheduledAt(d.scheduledAt))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [id, collectionSlug, drawerOpen])

  const publish = useCallback(async () => {
    if (uploadStatus === 'uploading') return
    const result = await submit({
      action: `${config.serverURL}${config.routes.api}/${collectionSlug}${id ? `/${id}` : ''}?depth=0`,
      overrides: { _status: 'published' },
    })
    if (result) {
      setUnpublishedVersionCount(0)
      setMostRecentVersionIsAutosaved(false)
      setHasPublishedDoc(true)
      setScheduledAt(null) // publishing by hand drops the schedule (dropScheduleOnPublish)
    }
  }, [uploadStatus, submit, config.serverURL, config.routes.api, collectionSlug, id, setUnpublishedVersionCount, setMostRecentVersionIsAutosaved, setHasPublishedDoc])

  // WordPress: a future Published Date on a document that is not live yet turns Publish into Schedule.
  const scheduleFor =
    !hasPublishedDoc && typeof publishedAt === 'string' && new Date(publishedAt).getTime() > Date.now() + 60_000 ? publishedAt : null

  /** Schedule: save as a draft, then queue the publish at the Published Date (as Quick Edit does). */
  const schedule = async () => {
    if (busy || !scheduleFor || !collectionSlug || uploadStatus === 'uploading') return
    setBusy(true)
    try {
      let docId: number | string | undefined = id
      if (docId) {
        const result = await submit({
          action: `${config.serverURL}${config.routes.api}/${collectionSlug}/${docId}?depth=0&draft=true`,
          method: 'PATCH',
          overrides: { _status: 'draft' },
        })
        // Validation errors are shown on the fields by the form itself.
        if (!result?.res?.ok) return
      } else {
        // A new document: create the draft here, to know its ID.
        const body = new FormData()
        body.append('_payload', JSON.stringify({ ...getData(), _status: 'draft' }))
        const res = await fetch(`${config.serverURL}${config.routes.api}/${collectionSlug}?depth=0&draft=true`, {
          method: 'POST',
          credentials: 'include',
          body,
        })
        const json = (await res.json().catch(() => ({}))) as { doc?: { id?: number | string }; errors?: { message?: string }[] }
        if (!res.ok || json.doc?.id == null) throw new Error(json.errors?.[0]?.message || 'Saving failed.')
        docId = json.doc.id
      }
      const res = await fetch('/next/quick-edit', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: collectionSlug, id: String(docId), status: 'scheduled', date: scheduleFor }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      if (!res.ok) throw new Error(data.error || 'Scheduling failed.')
      toast.success(data.message || 'Scheduled.')
      setModified(false)
      if (id) window.location.reload()
      else window.location.href = `${config.routes.admin}/collections/${collectionSlug}/${docId}`
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Scheduling failed.')
    } finally {
      setBusy(false)
    }
  }

  /** Switch to Draft / Cancel schedule: same rules as the list's Quick Edit. */
  const toDraft = async () => {
    if (busy || !id) return
    setBusy(true)
    try {
      if (!(await saveDraft())) throw new Error('Your unsaved changes could not be saved, so nothing was changed.')
      const res = await fetch('/next/quick-edit', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: collectionSlug, id: String(id), status: 'draft' }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(data.error || 'Saving failed.')
      toast.success(hasPublishedDoc ? 'Switched to draft: it is no longer on the website.' : 'Schedule cancelled.')
      window.location.reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Saving failed.')
      setBusy(false)
    }
  }

  /** Discard changes: back to the live version; the draft edits stay in the Versions tab. */
  const discard = async () => {
    if (busy || !id || !collectionSlug) return
    setBusy(true)
    try {
      const status = await unpublishedStatus(collectionSlug, id)
      if (!status.changed && !modified) {
        toast.info('There are no unpublished changes: the editor shows the live version.')
        return
      }
      if (!window.confirm('Discard all unpublished changes and go back to the live version?')) return
      await discardChanges(collectionSlug, id)
      toast.success('Changes discarded.')
      window.location.reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Discarding failed.')
    } finally {
      setBusy(false)
    }
  }

  if (!hasPublishPermission) return null

  const canPublish = (modified || unpublishedVersionCount > 0 || !hasPublishedDoc) && uploadStatus !== 'uploading'

  return (
    <>
      {scheduledAt ? (
        <span className="kc-scheduled-badge" title="Published automatically at this time">
          Scheduled: <LocalTime format="datetime" iso={scheduledAt} />
        </span>
      ) : null}
      <FormSubmit
        buttonId="action-save"
        disabled={!canPublish || busy}
        enableSubMenu
        onClick={scheduleFor ? () => void schedule() : publish}
        size="medium"
        type="button"
        SubMenuPopupContent={({ close }) => (
          <PopupList.ButtonGroup>
            <PopupList.Button
              id="kc-save-draft"
              onClick={() => {
                close()
                void saveDraft(true)
              }}
            >
              Save Draft
            </PopupList.Button>
            {id ? (
              <PopupList.Button
                id="schedule-publish"
                onClick={() => {
                  close()
                  toggleModal(drawerSlug)
                }}
              >
                {scheduledAt ? 'Change schedule…' : 'Schedule Publish…'}
              </PopupList.Button>
            ) : null}
            {id && scheduledAt ? (
              <PopupList.Button
                id="kc-cancel-schedule"
                onClick={() => {
                  close()
                  void toDraft()
                }}
              >
                Cancel schedule
              </PopupList.Button>
            ) : null}
            {id && hasPublishedDoc ? (
              <PopupList.Button
                id="kc-discard-changes"
                onClick={() => {
                  close()
                  void discard()
                }}
              >
                Discard changes
              </PopupList.Button>
            ) : null}
            {id && hasPublishedDoc ? (
              <PopupList.Button
                id="kc-switch-to-draft"
                onClick={() => {
                  close()
                  void toDraft()
                }}
              >
                Switch to Draft (unpublish)
              </PopupList.Button>
            ) : null}
          </PopupList.ButtonGroup>
        )}
      >
        {scheduleFor ? 'Schedule' : hasPublishedDoc ? 'Publish changes' : 'Publish'}
      </FormSubmit>
      {id && drawerOpen ? <ScheduleDrawer defaultType="publish" slug={drawerSlug} /> : null}
    </>
  )
}

/**
 * "View" or "Preview", in a new tab:
 *   View    - the document is live and has no unpublished changes: the published page (preview mode
 *             switched off, so the visitor's view is shown, not a draft);
 *   Preview - there are draft changes (or it was never published): saves unsaved edits as a draft
 *             first, then opens the page with the draft.
 */
export function PreviewButton() {
  const { id, collectionSlug, hasPublishedDoc, unpublishedVersionCount } = useDocumentInfo()
  const modified = useFormModified()
  const saveDraft = useSaveDraft()
  const live = Boolean(hasPublishedDoc) && !unpublishedVersionCount && !modified
  if (!id || !collectionSlug) return null
  const icon = (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42L17.59 5H14V3ZM5 5h6v2H7v10h10v-4h2v6H5V5Z" />
    </svg>
  )
  if (live) {
    return (
      <a
        className="kc-preview-btn"
        href="#"
        rel="noreferrer"
        target="_blank"
        title="Open the published page"
        onClick={async (e) => {
          e.preventDefault()
          const tab = window.open('about:blank', '_blank') // opened now, so the browser does not block it
          const res = await fetch(`/next/public-url?collection=${encodeURIComponent(collectionSlug)}&id=${encodeURIComponent(String(id))}`, { credentials: 'include' })
          const { path } = (await res.json().catch(() => ({}))) as { path?: string | null }
          const url = path ? `/next/exit-preview?path=${encodeURIComponent(path)}` : null
          if (!url) {
            tab?.close()
            toast.error('The published page could not be found.')
          } else if (tab) tab.location.href = url
          else window.open(url, '_blank')
        }}
      >
        View
        {icon}
      </a>
    )
  }
  const url = `/next/preview?collection=${encodeURIComponent(collectionSlug)}&id=${encodeURIComponent(String(id))}`
  return (
    <a
      className="kc-preview-btn"
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={async (e) => {
        e.preventDefault()
        const tab = window.open('about:blank', '_blank') // opened now, so the browser does not block it
        await saveDraft()
        if (tab) tab.location.href = url
        else window.open(url, '_blank')
      }}
      title="Open the page with the unpublished (draft) changes"
    >
      Preview
      {icon}
    </a>
  )
}
