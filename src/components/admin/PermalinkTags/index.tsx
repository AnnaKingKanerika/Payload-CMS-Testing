'use client'

import { useField, useFormFields } from '@payloadcms/ui'
import React from 'react'

import {
  DEFAULT_CUSTOM_STRUCTURE,
  fillStructure,
  normaliseStructure,
  PERMALINK_TAGS,
  STRUCTURE_PRESETS,
  type StructureChoice,
} from '../../../lib/site/permalinks'
import './index.scss'

const SAMPLE = {
  postname: 'sample-post',
  post_id: '123',
  category: 'blogs',
  author: 'souvik',
  year: '2026',
  monthnum: '11',
  day: '20',
  hour: '09',
  minute: '30',
  second: '00',
}

/**
 * WordPress's "Available tags" buttons under the custom structure: a click adds or removes
 * the tag. Also shows the resulting URL of a sample post.
 */
export function PermalinkTags() {
  const structure = useFormFields(([fields]) => fields?.structure?.value) as StructureChoice | undefined
  const { value, setValue } = useField<string>({ path: 'customStructure' })
  const isCustom = (structure ?? 'custom') === 'custom'
  const current = value ?? ''

  const toggle = (tag: string) => {
    if (current.includes(tag)) {
      setValue(normaliseStructure(current.replace(tag, '').replace(/\/{2,}/g, '/')) || '/')
      return
    }
    const base = current.trim() ? current.replace(/\/?$/, '/') : '/'
    setValue(`${base}${tag}/`)
  }

  const effective = isCustom
    ? normaliseStructure(current) || DEFAULT_CUSTOM_STRUCTURE
    : STRUCTURE_PRESETS[structure as keyof typeof STRUCTURE_PRESETS]

  return (
    <div className="kc-permalink-tags field-type">
      {isCustom ? (
        <>
          <p className="kc-permalink-tags__label">Available tags:</p>
          <div className="kc-permalink-tags__list">
            {PERMALINK_TAGS.map((tag) => {
              const active = current.includes(tag)
              return (
                <button
                  aria-pressed={active}
                  className={`kc-permalink-tags__tag${active ? ' kc-permalink-tags__tag--active' : ''}`}
                  key={tag}
                  onClick={() => toggle(tag)}
                  type="button"
                >
                  {tag}
                </button>
              )
            })}
          </div>
        </>
      ) : null}
      <p className="kc-permalink-tags__example">
        Example post URL: <code>https://kanerika.com{fillStructure(effective, SAMPLE)}</code>
      </p>
    </div>
  )
}
