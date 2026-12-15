/** Shared by the popup route (server) and the website script. */

export type PopupImage = { url: string; alt: string; width: number | null; height: number | null }

/** What every page carries: when each active popup opens. */
export type PopupRule = {
  slug: string
  /** Seconds before it opens by itself; null = only from links / clicks. */
  delay: number | null
  frequency: 'session' | 'day' | 'always'
  /** Extra elements whose clicks open it (CSS selector). */
  selector: string | null
  /** Addresses it never opens by itself on. */
  exclude: string[]
}

/** One slide, in the order they show. */
export type PopupSlide =
  | { kind: 'booking'; photo: PopupImage | null; stats: { value: string; text: string }[]; logos: PopupImage[] }
  | {
      kind: 'webinar'
      /** The webinar: its Register form saves the entry under its title. */
      id: number
      image: PopupImage | null
      mobileImage: PopupImage | null
      heading: string
      /** The webinar's dates, for the form's "Select Date" / "Select Time" (the first chosen already). */
      sessions: { date: string; time: string }[]
    }

/** The popup's content, loaded when it opens (/next/popups/<slug>). */
export type PopupData = {
  slides: PopupSlide[]
  /** Shared by the webinar slides. */
  subheading: string
}
