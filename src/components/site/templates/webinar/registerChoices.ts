import type { Webinar } from '@/payload-types'

const UTC = { timeZone: 'UTC' } as const

/** "December 10, 2026". */
export const longDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString('en-US', { ...UTC, month: 'long', day: 'numeric', year: 'numeric' }) : '')

/** "11:00 am" (times of day are stored as UTC on 1 Jan 1970, see the webinar import). */
export const clock = (v?: string | null) =>
  v ? new Date(v).toLocaleTimeString('en-US', { ...UTC, hour: 'numeric', minute: '2-digit' }).replace(/\s?(AM|PM)$/, (_, m: string) => ` ${m.toLowerCase()}`) : ''

/** One date of a webinar, as the forms offer it: "December 10, 2026" and "11:00AM (EST)". */
export type WebinarSession = { date: string; time: string }

type SessionSource = Pick<Webinar, 'webinar_date' | 'start_time' | 'end_time' | 'time_zone' | 'webinar_video' | 'more_dates'>

/**
 * Every date of a webinar: Webinar Details first, then its "More Webinar Dates", in that order.
 * `when` is the page's time line ("11:00 am - 12:00 pm (EST)"); `video` the On Demand video of
 * that date (empty: the webinar's own). Server only: the videos never go into the page.
 */
export function webinarSessions(w: Partial<SessionSource>): (WebinarSession & { when: string; video: string })[] {
  const rows = [
    { webinar_date: w.webinar_date, start_time: w.start_time, end_time: w.end_time, time_zone: w.time_zone, webinar_video: w.webinar_video },
    ...(w.more_dates ?? []),
  ]
  return rows
    .map((r) => {
      const start = clock(r.start_time)
      const end = clock(r.end_time)
      const zone = (r.time_zone || w.time_zone)?.trim()
      return {
        date: longDate(r.webinar_date),
        time: start ? `${start.replace(' ', '').toUpperCase()}${zone ? ` (${zone})` : ''}` : '',
        when: start ? `${start}${end ? ` - ${end}` : ''}${zone ? ` (${zone})` : ''}` : '',
        video: r.webinar_video || w.webinar_video || '',
      }
    })
    .filter((s) => s.date || s.time)
}

/** The forms' "Select Date" / "Select Time" choices (no videos). */
export function registerChoices(w: Partial<SessionSource>): { sessions: WebinarSession[] } {
  return { sessions: webinarSessions(w).map(({ date, time }) => ({ date, time })) }
}
