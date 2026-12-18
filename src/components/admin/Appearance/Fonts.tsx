'use client'

import type { TextFieldClientComponent, UIFieldClientComponent } from 'payload'
import { FieldDescription, FieldLabel, useField, useFormFields } from '@payloadcms/ui'
import React, { useMemo } from 'react'

import { googleFontsUrl } from '@/lib/appearance/css'
import { DEFAULT_FONTS, fontStack, type SiteFont } from '@/lib/appearance/defaults'

import './index.scss'

const FONT_KEYS = ['name', 'slug', 'source', 'weights', 'fallback'] as const

/** The Fonts tab as it is being edited (unsaved rows too); kanerika.com's two fonts when it is empty. */
export function useFonts(): SiteFont[] {
  const json = useFormFields(([fields]) => {
    const rows = fields.fonts?.rows?.length ?? (typeof fields.fonts?.value === 'number' ? fields.fonts.value : 0)
    const out: Array<Record<string, unknown>> = []
    for (let i = 0; i < rows; i++) {
      out.push(Object.fromEntries(FONT_KEYS.map((k) => [k, fields[`fonts.${i}.${k}`]?.value ?? null])))
    }
    return JSON.stringify(out)
  })
  return useMemo(() => {
    const list = (JSON.parse(json) as SiteFont[]).filter((f) => f.slug)
    return list.length ? list : DEFAULT_FONTS
  }, [json])
}

/** Loads the Google Fonts of the list, so previews show them before Save. */
export function FontLinks({ fonts }: { fonts: SiteFont[] }) {
  const href = googleFontsUrl(fonts)
  return href ? <link href={href} precedence="default" rel="stylesheet" /> : null
}

/** "Font": one of the fonts of the Fonts tab, stored as its key. Empty: the element keeps its own. */
export const FontSelect: TextFieldClientComponent = ({ field, path, readOnly }) => {
  const fonts = useFonts()
  const { value, setValue } = useField<string>({ path: path ?? field.name })
  const missing = value && !fonts.some((f) => f.slug === value)
  const width = field.admin?.width
  return (
    <div className="field-type select kc-ap-style" style={(width ? { '--field-width': width } : { flex: '1 1 auto' }) as React.CSSProperties}>
      <FieldLabel label={field.label} path={path} />
      <select disabled={readOnly} onChange={(e) => setValue(e.target.value || null)} value={value ?? ''}>
        <option value="">Not set</option>
        {fonts.map((f) => (
          <option key={f.slug} value={f.slug}>
            {f.name || f.slug}
          </option>
        ))}
        {missing ? <option value={value}>{value} (font removed)</option> : null}
      </select>
      {field.admin?.description ? <FieldDescription description={field.admin.description} path={path ?? field.name} /> : null}
    </div>
  )
}

/** A font of the Fonts tab, drawn in that font at each weight. */
export const FontPreview: UIFieldClientComponent = ({ path }) => {
  const prefix = path.replace(/[^.]+$/, '')
  const json = useFormFields(([fields]) =>
    JSON.stringify(Object.fromEntries(FONT_KEYS.map((k) => [k, fields[`${prefix}${k}`]?.value ?? null]))),
  )
  const font = useMemo(() => JSON.parse(json) as SiteFont, [json])
  const family = fontStack(font.slug || '__preview', [{ ...font, slug: font.slug || '__preview' }])
  const weights = [...new Set((font.weights ?? '').split(/[\s,;]+/).filter((w) => /^[1-9]00$/.test(w)))].sort()
  return (
    <div className="kc-ap-preview kc-ap-preview--font">
      <FontLinks fonts={[font]} />
      {family ? (
        (weights.length ? weights : ['400']).map((w) => (
          <div className="kc-ap-font" key={w} style={{ fontFamily: family, fontWeight: Number(w) }}>
            <span className="kc-ap-preview__label">{w}</span>
            <span>Empowering innovation with data, AI and automation 0123456789</span>
          </div>
        ))
      ) : (
        <span className="kc-ap-preview__label">Type the font’s name to see it here.</span>
      )}
      {font.source === 'file' ? <span className="kc-ap-preview__label">Uploaded fonts show here after Save.</span> : null}
    </div>
  )
}
