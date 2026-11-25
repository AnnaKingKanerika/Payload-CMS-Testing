'use client'

import { useEffect } from 'react'

/**
 * Turns off right-click (context menu → "Inspect"), dragging images out, and the keyboard shortcuts
 * that open the browser's developer tools or the page source, on the page it is placed on
 * (Infographic posts, so the blur over the preview is not removed casually).
 *
 * Blocked: F12, Ctrl/Cmd+Shift+I / J / C, Ctrl/Cmd+U, Cmd+Option+I / J / C (Mac).
 * Logged-in CMS editors (the admin bar is shown) are not blocked.
 */
export function NoInspect() {
  useEffect(() => {
    const editor = () => document.documentElement.classList.contains('has-wpbar')

    const onContextMenu = (e: MouseEvent) => {
      if (!editor()) e.preventDefault()
    }
    const onDragStart = (e: DragEvent) => {
      if (!editor() && e.target instanceof HTMLImageElement) e.preventDefault()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (editor()) return
      const key = e.key.toLowerCase()
      const mod = e.ctrlKey || e.metaKey
      const blocked =
        e.key === 'F12' ||
        (mod && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        (e.metaKey && e.altKey && ['i', 'j', 'c'].includes(key)) ||
        (mod && key === 'u')
      if (blocked) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    document.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('dragstart', onDragStart)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('dragstart', onDragStart)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  return null
}
