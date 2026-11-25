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
  /\b(final|copy|edited|scaled|new|img|image|photo|pic|screenshot)\b/gi,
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
