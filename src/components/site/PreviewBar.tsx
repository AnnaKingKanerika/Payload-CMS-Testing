import React from 'react'

import { LivePreviewListener } from './LivePreviewListener'

/** Shown above the page while previewing drafts, with a way back to the published version. */
export function PreviewBar({ path, status }: { path: string; status?: string | null }) {
  return (
    <>
      <LivePreviewListener />
      <div className="preview-bar" role="status">
        <span>
          <strong>Preview</strong>
          {status === 'draft' ? ' · Showing unpublished changes' : ' · Showing the latest draft'}
        </span>
        <a href={`/next/exit-preview?path=${encodeURIComponent(path)}`}>Exit preview</a>
      </div>
    </>
  )
}
