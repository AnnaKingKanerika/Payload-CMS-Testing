/**
 * Consent box on every website form (owner decision, 17 Dec): ticked when the form loads and required,
 * so a visitor who unticks it cannot send the form. The browser stops the send (the box is `required`;
 * src/components/site/FormErrors.tsx shows the message under it), forms that check themselves
 * (noValidate) do the same check, and the server refuses an entry without it (src/lib/forms/saveEntry.ts,
 * src/lib/forms/submissionChecks.ts). The tick is saved with the entry as "consent: Yes".
 */

/** The consent line kanerika.com's forms use (Elementor acceptance fields, download and webinar forms). */
export const CONSENT_TEXT =
  'I agree to receive marketing messages from Kanerika via automated calls, texts, or emails. This isn’t required for purchase and I can opt out anytime.'

/** The answer's field name in Payload Form → Submissions ("Agreed to marketing messages"). */
export const CONSENT_FIELD = 'consent'

/** Shown when the box is unticked (forms with their own checks, and the server's answer). */
export const CONSENT_MESSAGE = 'Please tick the consent box to send this form.'

/** A Form Builder checkbox that already is the form's consent box (by its Field ID). */
export const isConsentName = (name: string | null | undefined) => Boolean(name && /consent|acceptance|agree|gdpr|opt_?in/i.test(name))

/** A ticked box, however the form sends it (true, "true", "on", "Yes", "1"). */
export const consentGiven = (v: unknown) => v === true || (typeof v === 'string' && /^(true|on|yes|1)$/i.test(v.trim()))
