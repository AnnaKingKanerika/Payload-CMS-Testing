'use client'

/**
 * Which file a "Replace" (swap) button of an image in the editor is replacing, so the media picker
 * can open with that file highlighted. The editor's image shows its file name (data-filename);
 * file names are unique in Media.
 */
let target: { filename: string; at: number } | null = null

const SWAP = '[class*="swap-drawer-toggle"]'

/** Remembers the file when a Replace button is clicked (installed once for the whole admin). */
export function installReplaceTracker(): () => void {
  const onClick = (e: MouseEvent) => {
    const button = (e.target as Element | null)?.closest?.(SWAP)
    if (!button) return
    const filename = (button.closest('[data-filename]') as HTMLElement | null)?.dataset.filename
    target = filename ? { filename, at: Date.now() } : null
  }
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}

/** The file being replaced, if the picker was opened by a Replace click just now (used once). */
export function takeReplaceTarget(): string | null {
  const t = target
  target = null
  return t && Date.now() - t.at < 15_000 ? t.filename : null
}
