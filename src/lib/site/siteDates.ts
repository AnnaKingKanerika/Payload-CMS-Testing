/**
 * Dates as Settings → General shows them: timezone, date format and time format, written in
 * WordPress's (PHP) format letters, e.g. "F j, Y" → "August 12, 2026", "g:i a" → "6:59 pm".
 * Plain code (no Payload, no server imports): the website and the admin both use it.
 */

export type DateSettings = {
  timeZone: string
  dateFormat: string
  timeFormat: string
}

export const DEFAULT_DATE_SETTINGS: DateSettings = { timeZone: 'UTC', dateFormat: 'F j, Y', timeFormat: 'g:i a' }

type GeneralLike = {
  timezone?: string | null
  dateFormat?: string | null
  customDateFormat?: string | null
  timeFormat?: string | null
  customTimeFormat?: string | null
} | null | undefined

const validZone = (tz: string | null | undefined): string => {
  if (!tz) return 'UTC'
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return tz
  } catch {
    return 'UTC'
  }
}

/** The date settings from the General Settings global ("Custom" uses the custom box). */
export const toDateSettings = (general: GeneralLike): DateSettings => ({
  timeZone: validZone(general?.timezone),
  dateFormat:
    (general?.dateFormat === 'custom' ? general.customDateFormat?.trim() : general?.dateFormat) || DEFAULT_DATE_SETTINGS.dateFormat,
  timeFormat:
    (general?.timeFormat === 'custom' ? general.customTimeFormat?.trim() : general?.timeFormat) || DEFAULT_DATE_SETTINGS.timeFormat,
})

// The website's settings, set by getLinker (src/lib/site/data.ts) on every page build before any
// date is written. One site, one setting: every request sets the same values.
let current: DateSettings = DEFAULT_DATE_SETTINGS

export const setSiteDates = (settings: DateSettings) => {
  current = settings
}

export const siteDates = (): DateSettings => current

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const two = (n: number) => String(n).padStart(2, '0')
const ordinal = (n: number) => (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')

/** The date's parts in a timezone. */
const partsIn = (date: Date, timeZone: string) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hourCycle: 'h23',
      timeZoneName: 'short',
    })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  )
  const year = Number(p.year)
  const month = Number(p.month)
  const day = Number(p.day)
  return {
    year,
    month,
    day,
    hour: Number(p.hour) % 24,
    minute: Number(p.minute),
    second: Number(p.second),
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
    zone: p.timeZoneName ?? timeZone,
  }
}

/** Formats a date with PHP date() letters, as WordPress does. A backslash prints the next letter as is. */
export function formatPhpDate(value: Date | string, format: string, timeZone = 'UTC'): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const d = partsIn(date, validZone(timeZone))
  const h12 = d.hour % 12 || 12
  let out = ''
  for (let i = 0; i < format.length; i++) {
    const c = format[i]
    if (c === '\\') {
      out += format[++i] ?? ''
      continue
    }
    switch (c) {
      case 'd': out += two(d.day); break
      case 'D': out += DAYS[d.weekday].slice(0, 3); break
      case 'j': out += d.day; break
      case 'l': out += DAYS[d.weekday]; break
      case 'N': out += d.weekday || 7; break
      case 'S': out += ordinal(d.day); break
      case 'w': out += d.weekday; break
      case 'F': out += MONTHS[d.month - 1]; break
      case 'M': out += MONTHS[d.month - 1].slice(0, 3); break
      case 'm': out += two(d.month); break
      case 'n': out += d.month; break
      case 't': out += new Date(Date.UTC(d.year, d.month, 0)).getUTCDate(); break
      case 'Y': out += d.year; break
      case 'y': out += String(d.year).slice(-2); break
      case 'a': out += d.hour < 12 ? 'am' : 'pm'; break
      case 'A': out += d.hour < 12 ? 'AM' : 'PM'; break
      case 'g': out += h12; break
      case 'G': out += d.hour; break
      case 'h': out += two(h12); break
      case 'H': out += two(d.hour); break
      case 'i': out += two(d.minute); break
      case 's': out += two(d.second); break
      case 'T': case 'e': out += d.zone; break
      case 'U': out += Math.floor(date.getTime() / 1000); break
      case 'c': out += date.toISOString().replace(/\.\d{3}Z$/, '+00:00'); break
      default: out += c
    }
  }
  return out
}

/** "August 12, 2026" in the website's date format and timezone. Day-only values (no time) stay in UTC. */
export const formatSiteDate = (value: Date | string, opts: { dayOnly?: boolean } = {}) =>
  formatPhpDate(value, current.dateFormat, opts.dayOnly ? 'UTC' : current.timeZone)
