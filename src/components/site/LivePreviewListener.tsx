'use client'

import { RefreshRouteOnSave } from '@payloadcms/live-preview-react'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

/**
 * Inside the admin's Live Preview iframe, re-renders the page each time the editor
 * autosaves, so the preview follows typing within a couple of seconds.
 */
export function LivePreviewListener() {
  const router = useRouter()
  const [serverURL, setServerURL] = useState<string | null>(null)

  useEffect(() => {
    setServerURL(window.location.origin)
  }, [])

  if (!serverURL) return null
  return <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={serverURL} />
}
