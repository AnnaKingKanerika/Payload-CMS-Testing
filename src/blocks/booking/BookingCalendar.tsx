'use client'

import React, { useEffect, useRef, useState } from 'react'


export type BookingCalendarProps = {
  height?: number | null
  /** Load at once, also while hidden (the popup loads it behind its "Book a meeting" button). */
  eager?: boolean
}

/**
 * "Booking Calendar" (WordPress shortcode [dynamic_calendly_widget]): the Microsoft Bookings
 * calendar for the visitor's location (rules in src/lib/booking.ts, chosen by /next/booking-url).
 * A skeleton shows at once; the calendar loads when the block comes near the screen; a note on
 * job enquiries sits on top of it (it can be closed). One component for every page and post.
 */
export function BookingCalendar({ height, eager }: BookingCalendarProps) {
  const h = Math.max(320, Number(height) || 700)
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'waiting' | 'error' | { url: string }>('waiting')
  const [note, setNote] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let done = false
    const load = () => {
      if (done) return
      done = true
      fetch('/next/booking-url', { method: 'POST', cache: 'no-store' })
        .then((r) => r.json())
        .then((d: { success?: boolean; data?: { booking_url?: string } }) => setState(d.success && d.data?.booking_url ? { url: d.data.booking_url } : 'error'))
        .catch(() => setState('error'))
    }
    if (eager) return load()
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && (load(), io.disconnect()), { rootMargin: '100px' })
    io.observe(el)
    return () => io.disconnect()
  }, [eager])

  return (
    <div className="kb-booking" ref={ref}>
      {/* Microsoft's calendar host, contacted early. */}
      <link crossOrigin="" href="https://outlook.office.com" rel="preconnect" />
      {state === 'waiting' ? (
        <div aria-label="Loading the booking calendar" className="kb-booking__skeleton" role="status" style={{ height: h }}>
          <div className="kb-booking__bar" style={{ width: '50%', height: 28, marginBottom: 20 }} />
          <div className="kb-booking__bar" style={{ width: '35%', height: 18, marginBottom: 28 }} />
          <div className="kb-booking__grid">
            {Array.from({ length: 7 }, (_, i) => (
              <div className="kb-booking__bar" key={`d${i}`} style={{ height: 28 }} />
            ))}
          </div>
          <div className="kb-booking__grid">
            {Array.from({ length: 35 }, (_, i) => (
              <div className="kb-booking__bar" key={`c${i}`} style={{ height: 40 }} />
            ))}
          </div>
        </div>
      ) : state === 'error' ? (
        <div className="kb-booking__error">
          <p className="kb-booking__error-title">Unable to load booking form</p>
          <p>Please refresh the page or contact support.</p>
        </div>
      ) : (
        <div className="kb-booking__frame" style={{ height: h }}>
          {note ? (
            <div className="kb-booking__note" role="note">
              <span aria-hidden="true">⚠️</span>
              <p>
                <strong>Please Note:</strong> For job inquiries, email <a href="mailto:hr@kanerika.com">hr@kanerika.com</a> or check out our{' '}
                <a href="/careers/">Careers</a> page for more information. Recruitment-related meetings will be automatically cancelled.
              </p>
              <button aria-label="Close alert" onClick={() => setNote(false)} type="button">
                ×
              </button>
            </div>
          ) : null}
          <iframe height="100%" loading={eager ? 'eager' : 'lazy'} src={state.url} title="Select a Date & Time" width="100%" />
        </div>
      )}
    </div>
  )
}
