import React from 'react'

import type { ContactSectionBlock } from '@/payload-types'
import { ContactForm } from '@/components/site/templates/ContactForm'
import { ELEMENTOR_ASSETS_VERSION } from '@/elementor/assetsVersion'
import '@/components/site/templates/listing-page.css'

import { Img } from '../ui'

/** Contact section (kanerika.com Elementor template 662), shared with the listing and blog pages. */
export function ContactSection({ block }: { block: ContactSectionBlock }) {
  return (
    <section className="bl-contact">
      {/* The message box's microphone button (src/elementor/voiceInput.ts), on pages without Elementor content too. */}
      <link href={`/elementor/voice-input.css?v=${ELEMENTOR_ASSETS_VERSION}`} precedence="default" rel="stylesheet" />
      <div className="container">
        {block.heading ? <h2 className="bl-contact__heading">{block.heading}</h2> : null}
        <div className="bl-contact__row">
          {block.image ? (
            <div className="bl-contact__image">
              <Img media={block.image} size="large" />
            </div>
          ) : null}
          <ContactForm buttonLabel={block.buttonLabel || 'Submit'} consent={block.consent} formName={block.formName || 'Home page'} />
        </div>
      </div>
    </section>
  )
}
