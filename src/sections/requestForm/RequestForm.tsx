import React from 'react'

import type { RequestFormSection } from '@/payload-types'
import { SmartLink } from '@/components/site/SmartLink'
import { SocialIcons } from '@/components/site/socialIcons'
import { getSiteTemplates } from '@/lib/site/data'
import { ELEMENTOR_ASSETS_VERSION } from '@/elementor/assetsVersion'

import { Img } from '../ui'
import { RequestFormClient } from './RequestFormClient'
import './request-form.css'

type Social = { platform: string; url: string }

/** Small heading, orange heading, image beside the request form; thank-you panel after sending. */
export async function RequestForm({ block }: { block: RequestFormSection }) {
  const choices = (block.choices ?? []).map((c) => c.label).filter(Boolean)
  // The thank-you panel's icons are the footer's social links (Reuse Templates > footer).
  const social = block.connectLabel
    ? ((((await getSiteTemplates()).footer?.footer as { socialLinks?: Social[] | null } | undefined)?.socialLinks ?? []) as Social[])
    : []

  const thanks = (
    <div className="ks-rform__thanks">
      <svg aria-hidden="true" className="ks-rform__check" fill="none" height="72" viewBox="0 0 72 72" width="72">
        <circle cx="36" cy="36" fill="#eff7ff" r="36" />
        <path d="m22 37 9 9 19-20" stroke="#1664df" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
      </svg>
      <h2 className="ks-rform__thanks-title">
        {block.thanksTitle}
        {block.thanksText ? <span>{block.thanksText}</span> : null}
      </h2>
      {block.thanksLinks?.length ? (
        <div className="ks-rform__thanks-links">
          {block.thanksLinks.map((l, i) => (
            <SmartLink className="ks-btn ks-btn--gradient" href={l.url} key={l.id ?? i}>
              {l.label}
            </SmartLink>
          ))}
        </div>
      ) : null}
      {block.connectLabel && social.length ? (
        <div className="ks-rform__connect">
          <p>{block.connectLabel}</p>
          <SocialIcons className="ks-rform__social" links={social.map((s) => ({ platform: s.platform, url: s.url }))} />
        </div>
      ) : null}
    </div>
  )

  return (
    <section className="ks-rform">
      {/* Styles for the message box's microphone button (src/elementor/voiceInput.ts). */}
      <link href={`/elementor/voice-input.css?v=${ELEMENTOR_ASSETS_VERSION}`} precedence="default" rel="stylesheet" />
      <div className="ks-wrap">
        {block.eyebrow || block.heading ? (
          <div className="ks-rform__head">
            {block.eyebrow ? <p className="ks-rform__eyebrow">{block.eyebrow}</p> : null}
            {block.heading ? <h2 className="ks-rform__heading">{block.heading}</h2> : null}
          </div>
        ) : null}
        <div className="ks-rform__row">
          {block.image ? (
            <div className="ks-rform__image">
              <Img media={block.image} size="large" />
            </div>
          ) : null}
          <div className="ks-rform__body">
            <RequestFormClient
              buttonLabel={block.buttonLabel || 'Submit'}
              choiceLabel={block.choiceLabel || 'Select Requirment'}
              choices={choices.length ? choices : ['Guest Post']}
              formName={block.formName || 'Request form'}
              thanks={thanks}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
