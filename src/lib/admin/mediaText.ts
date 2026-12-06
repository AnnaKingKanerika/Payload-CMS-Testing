/**
 * Default Title and alt text for new uploads, from the file name (as WordPress does for the title).
 * Pure functions: used by the Media collection hook and the Media Library page.
 */

/** "kanerika-esri-hero-banner.webp" -> "kanerika esri hero banner" (WordPress's default title). */
export const titleFromFilename = (filename: string) =>
  filename
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Leftovers in file names that mean nothing to a reader: sizes, versions, copies, dates. */
const NOISE = [
  /\b\d{2,5}x\d{2,5}\b/gi, // 1200x425
  /\b(v|ver|version)\s?\d+\b/gi, // v2
  /\b(final|copy|edited|scaled|new|img|image|photo|pic|screenshot|compressed|resized|optimi[sz]ed|utc)\b/gi,
  /\b\d{1,2}[- ](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[- ]\d{2,4}\b/gi, // 17-Nov-2026
  /\b\d{4}[- ]?\d{2}[- ]?\d{2}\b/g, // 2026-11-19
  /\b\d+\b/g, // stray numbers
]

/**
 * "kanerika-automated-data-validation-banner-1200x425-v2.webp"
 *   -> "Kanerika automated data validation banner"
 * Falls back to the plain title when nothing readable is left.
 */
export const altFromFilename = (filename: string) => {
  let text = titleFromFilename(filename)
  for (const re of NOISE) text = text.replace(re, ' ')
  text = text.replace(/\s+/g, ' ').trim()
  if (!text) text = titleFromFilename(filename)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Why alt text cannot be saved, or null when it can. Used when an editor uploads or saves an image
 * (Media collection). Stricter than nothing, looser than isWeakAlt: words taken from a well-named
 * file ("Databricks logo") are accepted here, a raw file name or a placeholder is not.
 */
export const altProblem = (alt: string | null | undefined, filename?: string | null): string | null => {
  const a = (alt ?? '').trim()
  if (!a) return 'Alt text is required for images: describe what the image shows.'
  if (/\.(jpe?g|png|webp|gif|svg|avif|bmp|tiff?)\b/i.test(a)) return 'Alt text cannot be a file name: describe what the image shows.'
  if (filename && a.toLowerCase() === filename.replace(/\.[a-z0-9]+$/i, '').toLowerCase() && /[-_]/.test(a))
    return 'Alt text cannot be the file name: describe what the image shows.'
  if (!/\s/.test(a) && /[-_]/.test(a)) return 'Alt text cannot be a file name: use words, e.g. "Kanerika team at the Microsoft summit".'
  if (/^(untitled|image|img|photo|picture|pic|screenshot|graphic|placeholder|thumbnail)(\s*\d+)?$/i.test(a) || /^\d+$/.test(a))
    return `“${a}” does not describe the image: say what it shows.`
  if (/\buntitled\b/i.test(a) || /\(?\s*\d{2,5}\s*[x×]\s*\d{2,5}\s*(px)?\s*\)?/i.test(a))
    return 'Alt text cannot be "Untitled" or an image size: describe what the image shows.'
  if (a.length < 3) return 'Alt text is too short: describe what the image shows.'
  return null
}

/** Why a title cannot be saved, or null. */
export const titleProblem = (title: string | null | undefined): string | null =>
  (title ?? '').trim() ? null : 'Title is required.'

/**
 * Alt text that does not describe the image: empty, the file name (or its words), a file
 * extension, "Untitled", a size such as "(1200 x 600 px)", a bare number or a generic word.
 * Used by the dashboard's Site Health "Image alt text" check.
 */
export const isWeakAlt = (alt: string | null | undefined, filename: string | null | undefined): boolean => {
  const a = (alt ?? '').trim()
  if (!a) return true
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  if (filename) {
    const base = filename.replace(/\.[a-z0-9]+$/i, '')
    if (norm(a) === norm(base) || norm(a) === norm(titleFromFilename(filename))) return true
  }
  if (/\.(jpe?g|png|webp|gif|svg|avif|bmp|tiff?)\b/i.test(a)) return true
  if (/\buntitled\b/i.test(a)) return true
  if (/\(?\s*\d{2,5}\s*[x×]\s*\d{2,5}\s*(px)?\s*\)?/i.test(a)) return true
  if (/^\d+$/.test(a)) return true
  if (/^(image|img|photo|picture|pic|screenshot|logo|icon|banner|graphic|thumbnail|placeholder)(\s*\d+)?$/i.test(a)) return true
  if (!/\s/.test(a) && /[-_]/.test(a)) return true // one-word-with-dashes: a file name
  return false
}
