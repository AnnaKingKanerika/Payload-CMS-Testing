/** Shared by the popups' server code and the website script (no runtime imports). */

/** When a popup opens by itself on the current page. */
export type PopupRule = {
  key: string
  /** Seconds after the page opens. */
  delay: number | null
  /** Percent of the page scrolled down. */
  scroll: number | null
  /** Seconds without mouse, key, scroll or touch. */
  inactivity: number | null
  /** The mouse leaves through the top of the window. */
  exit: boolean
  /** After one of these forms (by name) is sent. */
  afterForms: string[]
  /** Clicks on these elements open it too. */
  openSelector: string | null
  frequency: 'always' | 'session' | 'days' | 'once'
  days: number
  hideAfterForm: boolean
}

export type PopupLook = {
  width: number
  radius: number
  padding: number
  background: string
  animation: 'none' | 'fade' | 'slideUp' | 'zoom'
  position: 'center' | 'bottom'
  closeOnBackdrop: boolean
  video: boolean
}

export type PopupFormField = {
  blockType: string
  name?: string
  label?: string | null
  required?: boolean | null
  width?: number | null
  defaultValue?: string | number | boolean | null
  placeholder?: string | null
  options?: { label: string; value: string }[] | null
  /** "message" blocks, drawn on the server. */
  htmlString?: string
}

export type PopupContent = {
  key: string
  title: string
  html: string
  css: string
  /** Migrated from Elementor: needs the shared Elementor CSS. */
  elementor: boolean
  form: {
    id: number
    name: string
    fields: PopupFormField[]
    submitLabel: string
    confirmationHtml: string
    redirectTo: string | null
    /** "Protect with reCAPTCHA" on the form. */
    recaptcha?: boolean
  } | null
  look: PopupLook
}
