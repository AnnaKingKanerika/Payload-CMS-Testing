'use client'

import type { UIFieldClientComponent } from 'payload'
import { useFormFields } from '@payloadcms/ui'
import React, { useId } from 'react'

import { previewButtonCss, previewHeadingCss } from '@/lib/appearance/css'
import type { BrandColor, ButtonStyle, HeadingStyle } from '@/lib/appearance/defaults'

import { resolveColor, useBrandColors } from './ColorField'
import { FontLinks, useFonts } from './Fonts'
import './index.scss'

const COLOR_KEYS = /(^|\.)(color|textColor|borderColor|gradientFrom|gradientTo)$/

/** The row being edited ("buttons.3.preview" → every "buttons.3.…" field), as one object. */
function useRow<T>(path: string, brand: BrandColor[]): T {
  const prefix = path.replace(/[^.]+$/, '')
  const json = useFormFields(([fields]) => {
    const out: Record<string, unknown> = {}
    for (const [key, f] of Object.entries(fields)) {
      if (!key.startsWith(prefix)) continue
      const rest = key.slice(prefix.length)
      let v = f?.value
      // Brand colours as their current value, so the preview follows the Brand colours tab unsaved.
      if (COLOR_KEYS.test(rest) && typeof v === 'string') v = resolveColor(v, brand) ?? v
      const parts = rest.split('.')
      let o = out
      for (const p of parts.slice(0, -1)) o = (o[p] ??= {}) as Record<string, unknown>
      o[parts[parts.length - 1]] = v
    }
    return JSON.stringify(out)
  })
  return JSON.parse(json) as T
}

const scopeOf = (id: string) => `kc-ap-pv-${id.replace(/[^a-zA-Z0-9]/g, '')}`

const Arrow = () => (
  <svg aria-hidden="true" fill="none" height="12" viewBox="0 0 16 14" width="14">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/** A button style as it looks: normal, hover and pressed, updated while it is edited. */
export const ButtonPreview: UIFieldClientComponent = ({ path }) => {
  const brand = useBrandColors()
  const b = useRow<ButtonStyle>(path, brand)
  const fonts = useFonts()
  const scope = scopeOf(useId())
  const round = (b.radius ?? 0) >= 999 || Boolean(b.height && b.height < 60)
  const label = round ? '+' : b.name || 'Button'
  // The three states side by side: hover and pressed drawn as if the mouse were on them.
  const css = [previewButtonCss(b, `.${scope}`, fonts), previewButtonCss({ ...b, ...stripEmpty(b.hover) }, `.${scope} .is-hover`, fonts), previewButtonCss({ ...b, ...stripEmpty(b.hover), ...stripEmpty(b.active) }, `.${scope} .is-pressed`, fonts)].join('\n')
  return (
    <div className={`kc-ap-preview ${scope}`}>
      <FontLinks fonts={fonts} />
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {[
        ['', 'Normal'],
        ['is-hover', 'Hover'],
        ['is-pressed', 'Pressed'],
      ].map(([cls, title]) => (
        <div className={`kc-ap-preview__cell ${cls}`} key={title}>
          <span className="kc-ap-preview__label">{title}</span>
          <a className="kc-preview-btn" href="#preview" onClick={(e) => e.preventDefault()} tabIndex={-1}>
            <span>{label}</span>
            {round ? null : <Arrow />}
          </a>
        </div>
      ))}
      <code className="kc-ap-preview__class">{b.slug ? `kc-btn--${b.slug}` : ''}</code>
    </div>
  )
}

/** A heading style as it looks (desktop size; tablet / phone sizes apply on narrow screens). */
export const HeadingPreview: UIFieldClientComponent = ({ path }) => {
  const brand = useBrandColors()
  const h = useRow<HeadingStyle>(path, brand)
  const fonts = useFonts()
  const scope = scopeOf(useId())
  return (
    <div className={`kc-ap-preview kc-ap-preview--heading ${scope}`}>
      <FontLinks fonts={fonts} />
      <style dangerouslySetInnerHTML={{ __html: previewHeadingCss(h, `.${scope}`, fonts) }} />
      <div className="kc-preview-heading">{h.name || 'Heading'}: Empowering innovation with the best of the breed</div>
      <code className="kc-ap-preview__class">{h.slug ? `kc-heading--${h.slug}` : ''}</code>
    </div>
  )
}

/** A state's set values only (an empty hover colour keeps the normal one). */
function stripEmpty<T extends object>(s: T | null | undefined): Partial<T> {
  if (!s) return {}
  return Object.fromEntries(Object.entries(s).filter(([, v]) => v != null && v !== '')) as Partial<T>
}
