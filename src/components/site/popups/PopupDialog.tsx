'use client'

import React, { useEffect, useRef, useState } from 'react'

import { BookingCalendar } from '@/blocks/booking/BookingCalendar'
import { WebinarForm } from '@/components/site/templates/webinar/WebinarForm'

import { popupData } from './popupData'
import type { PopupData, PopupImage } from './types'

import '@/blocks/blocks.css'
import './popups.css'

const Img = ({ img, className }: { img: PopupImage | null; className?: string }) =>
  img ? <img alt={img.alt} className={className} height={img.height ?? undefined} src={img.url} width={img.width ?? undefined} /> : null

const Chevron = ({ left }: { left?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d={left ? 'M15 4 7 12l8 8' : 'm9 4 8 8-8 8'} fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
)

/** The results on the blue band, fading one into the next every 2 s. */
function Stats({ stats }: { stats: { value: string; text: string }[] }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (stats.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % stats.length), 2500)
    return () => clearInterval(t)
  }, [stats.length])
  const s = stats[i]
  return (
    <div className="kc-pop__band">
      {s ? (
        <div key={i}>
          <p className="kc-pop__value">{s.value}</p>
          <p className="kc-pop__text">{s.text}</p>
        </div>
      ) : null}
    </div>
  )
}

/**
 * The popup window (Reuse Templates → Popups), drawn as kanerika.com's Elementor popup 167797: a
 * carousel (booking calendar, one sign-up slide per webinar, in the order the route gives) with
 * arrows and dots, moving on every 8 s and starting again after the last slide.
 */
/**
 * visible: shown, or kept loaded but hidden (minimised to the "Book a meeting" button, or loaded
 * ahead), so it shows again at once, calendar included.
 * onMinimize: the visitor closed it (×, Esc, a click outside); it shrinks to the "Book a meeting"
 * button (PopupTriggers). onClose: it closes for good (nothing to show, or it could not load).
 */
export default function PopupDialog({
  slug,
  visible,
  onClose,
  onMinimize,
}: {
  slug: string
  visible: boolean
  onClose: () => void
  onMinimize: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [data, setData] = useState<PopupData | null>(null)
  const [slide, setSlide] = useState(0)
  const [hover, setHover] = useState(false)
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    let live = true
    void popupData(slug).then((d) => live && (d ? setData(d) : onClose()))
    return () => {
      live = false
    }
  }, [slug, onClose])

  useEffect(() => {
    const dialog = ref.current
    if (!data || !dialog) return
    if (visible && !dialog.open) {
      dialog.showModal()
      // Focus the window, not its × button (no focus ring on open, as on kanerika.com).
      dialog.focus()
    }
    if (!visible && dialog.open) dialog.close()
  }, [data, visible])

  useEffect(() => {
    if (!data) return
    // The visitor signed up here: it no longer opens by itself.
    const sent = (e: Event) => ref.current?.contains((e as CustomEvent<{ element?: Node }>).detail?.element ?? null) && localStorage.setItem(`kc-popup:sent:${slug}`, '1')
    document.addEventListener('kc:form-sent', sent)
    return () => document.removeEventListener('kc:form-sent', sent)
  }, [data, slug])

  const count = data?.slides.length ?? 0
  // Autoplay: the next slide every 8 s, back to the first after the last. Waits while the pointer
  // is on the slides or a form field has the focus; arrows and dots restart the 8 s.
  useEffect(() => {
    if (!visible || count < 2 || hover || typing) return
    const t = setTimeout(() => setSlide((n) => (n + 1) % count), 8000)
    return () => clearTimeout(t)
  }, [visible, hover, typing, slide, count])

  if (!data) return null
  const { subheading } = data
  const go = (n: number) => setSlide(n)
  return (
    <dialog className="kc-pop" onClick={(e) => e.target === e.currentTarget && onMinimize()} onClose={() => visible && onMinimize()} ref={ref} tabIndex={-1}>
      <button aria-label="Close" className="kc-pop__close" onClick={onMinimize} type="button">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M5 5l14 14M19 5 5 19" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      </button>
      <div
        className="kc-pop__caro"
        onBlur={() => setTyping(false)}
        onFocus={(e) => setTyping(e.target.matches('input, select, textarea'))}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        <div className="kc-pop__track" style={{ transform: `translateX(-${slide * 100}%)` }}>
          {data.slides.map((s, i) =>
            s.kind === 'booking' ? (
              <div aria-hidden={slide !== i} className="kc-pop__slide kc-pop__slide--booking" key={i}>
                <div className="kc-pop__left" style={s.photo ? { backgroundImage: `url("${s.photo.url}")` } : undefined}>
                  <Stats stats={s.stats} />
                  {s.logos.length ? (
                    <div className="kc-pop__logos">
                      <div style={{ animationDuration: `${s.logos.length * 5}s` }}>
                        {[...s.logos, ...s.logos].map((l, j) => (
                          <span key={j}>
                            <Img img={l} />
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
                <BookingCalendar eager height={610} />
              </div>
            ) : (
              <div aria-hidden={slide !== i} className="kc-pop__slide kc-pop__slide--webinar" key={i}>
                <div className="kc-pop__banner">
                  <Img img={s.image} />
                  <Img className="kc-pop__banner-m" img={s.mobileImage} />
                </div>
                <div className="kc-pop__form">
                  {s.heading ? <p className="kc-pop__h">{s.heading}</p> : null}
                  {subheading ? <p className="kc-pop__sub">{subheading}</p> : null}
                  <WebinarForm kind="register" sessions={s.sessions} webinarId={s.id} />
                </div>
              </div>
            ),
          )}
        </div>
        {count > 1 ? (
          <>
            <button aria-label="Previous slide" className="kc-pop__arrow" disabled={slide === 0} onClick={() => go(slide - 1)} type="button">
              <Chevron left />
            </button>
            <button aria-label="Next slide" className="kc-pop__arrow kc-pop__arrow--next" disabled={slide === count - 1} onClick={() => go(slide + 1)} type="button">
              <Chevron />
            </button>
            <div className="kc-pop__dots">
              {data.slides.map((_, i) => (
                <button aria-current={slide === i} aria-label={`Slide ${i + 1} of ${count}`} key={i} onClick={() => go(i)} type="button" />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </dialog>
  )
}
