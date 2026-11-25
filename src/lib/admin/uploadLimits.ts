/**
 * Upload size limits per file type (Media > Media Settings). Pure helpers: used by the
 * Media Settings global, the upload check on the Media collection and the Media Library page.
 */

export const MEDIA_SETTINGS_SLUG = 'media-settings'

export type LimitGroup = 'images' | 'videos' | 'documents'

/** One row per format on the settings screen; `field` is the stored name inside its group. */
export const LIMIT_FORMATS: { group: LimitGroup; field: string; label: string; mimes: string[] }[] = [
  { group: 'images', field: 'jpg', label: 'JPG / JPEG', mimes: ['image/jpeg', 'image/pjpeg'] },
  { group: 'images', field: 'png', label: 'PNG', mimes: ['image/png'] },
  { group: 'images', field: 'webp', label: 'WEBP', mimes: ['image/webp'] },
  { group: 'images', field: 'svg', label: 'SVG', mimes: ['image/svg+xml'] },
  { group: 'images', field: 'gif', label: 'GIF', mimes: ['image/gif'] },
  { group: 'images', field: 'avif', label: 'AVIF', mimes: ['image/avif'] },
  { group: 'images', field: 'other', label: 'Other images', mimes: ['image/*'] },
  { group: 'videos', field: 'mp4', label: 'MP4', mimes: ['video/mp4'] },
  { group: 'videos', field: 'webm', label: 'WEBM', mimes: ['video/webm'] },
  { group: 'videos', field: 'mov', label: 'MOV (QuickTime)', mimes: ['video/quicktime'] },
  { group: 'videos', field: 'ogv', label: 'OGG / OGV', mimes: ['video/ogg'] },
  { group: 'videos', field: 'other', label: 'Other videos', mimes: ['video/*'] },
  { group: 'documents', field: 'pdf', label: 'PDF', mimes: ['application/pdf'] },
]

export const GROUP_LABELS: Record<LimitGroup, string> = {
  images: 'Images',
  videos: 'Videos',
  documents: 'Documents',
}

export type MediaSettingsDoc = {
  images?: Record<string, number | null | undefined> | null
  videos?: Record<string, number | null | undefined> | null
  documents?: Record<string, number | null | undefined> | null
  bypassRoles?: string[] | null
  bypassUsers?: (number | string | { id: number | string })[] | null
}

/** The format row for a MIME type: an exact match first, then the group's "Other" row. */
export const formatFor = (mime: string) =>
  LIMIT_FORMATS.find((f) => f.mimes.includes(mime)) ??
  LIMIT_FORMATS.find((f) => f.mimes.some((m) => m.endsWith('/*') && mime.startsWith(m.slice(0, -1))))

/** Limit in bytes for a MIME type, or null for no limit. */
export const limitFor = (settings: MediaSettingsDoc | null | undefined, mime: string): { bytes: number; label: string } | null => {
  const format = formatFor(mime)
  if (!format || !settings) return null
  const mb = settings[format.group]?.[format.field]
  if (typeof mb !== 'number' || !(mb > 0)) return null
  return { bytes: Math.round(mb * 1024 * 1024), label: format.label }
}

/** Roles and users listed under "Allowed to bypass" skip every limit. */
export const canBypass = (
  settings: MediaSettingsDoc | null | undefined,
  user: { id?: number | string; role?: string | null } | null | undefined,
) => {
  if (!settings || !user) return false
  if (user.role && settings.bypassRoles?.includes(user.role)) return true
  return Boolean(
    settings.bypassUsers?.some((u) => String(typeof u === 'object' && u ? u.id : u) === String(user.id)),
  )
}

export const formatMB = (bytes: number) => {
  const mb = bytes / 1024 / 1024
  return `${mb >= 10 ? Math.round(mb) : Number(mb.toFixed(1))} MB`
}

/** "JPG / JPEG 2 MB · MP4 100 MB": the limits that are set, for the upload area. */
export const summariseLimits = (settings: MediaSettingsDoc | null | undefined): string[] =>
  LIMIT_FORMATS.flatMap((f) => {
    const mb = settings?.[f.group]?.[f.field]
    return typeof mb === 'number' && mb > 0 ? [`${f.label}: ${mb} MB`] : []
  })
