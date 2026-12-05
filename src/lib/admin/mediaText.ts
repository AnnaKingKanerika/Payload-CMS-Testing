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
