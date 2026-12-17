/** Shared by the popup route (server) and the website script. */

export type PopupImage = { url: string; alt: string; width: number | null; height: number | null }

/** What every page carries: when each active popup opens (only the settings that are on). */
export type PopupRule = {
  slug: string
  frequency: 'session' | 'day' | 'always'
  /** Extra elements whose clicks open it (CSS selector), whatever the rules. */
  selector: string | null
  /** Addresses it opens by itself on (empty: all) and never on. */
  include: string[]
  exclude: string[]
  /** Popups → Triggers: any one opens it. */
  triggers: {
    load?: number
    scrollDown?: number
    scrollUp?: true
    scrollTo?: string
    clicks?: number
    inactivity?: number
    exit?: true
    adblock?: true
  }
  /** Popups → Advanced rules: all must be met. */
  rules: {
    views?: number
    sessions?: number
    upTo?: number
    fromUrl?: string[]
    arrivingFrom?: string[]
    /** Hide for logged-in users: every role, or these roles. */
    hideLoggedIn?: 'all' | string[]
    devices?: string[]
    browsers?: string[]
    start?: string
    end?: string
  }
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
