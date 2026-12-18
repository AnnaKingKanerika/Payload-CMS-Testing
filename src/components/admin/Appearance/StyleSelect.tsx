'use client'

import type { TextFieldClientComponent } from 'payload'
import { FieldDescription, FieldLabel, useField } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import { withDefaults } from '@/lib/appearance/css'
import type { AppearanceData } from '@/lib/appearance/defaults'

import './index.scss'

type Kind = 'buttons' | 'headings'
type Option = { slug: string; name: string }

let loading: Promise<ReturnType<typeof withDefaults>> | null = null
/** Appearance → Styles, read once per admin page (every widget's field shares it). */
const loadStyles = () =>
  (loading ??= fetch('/api/globals/appearance?depth=0', { credentials: 'include' })
    .then((r) => (r.ok ? (r.json() as Promise<AppearanceData>) : null))
    .catch(() => null)
    .then((d) => withDefaults(d)))

/**
 * "Style": one of the button or heading styles of Appearance → Styles (admin.custom.kind). Stored
 * as the style's class name; the page shows the style's current look, so editing the style there
 * changes every place that uses it. Empty: the element keeps its own design.
 */
export const StyleSelect: TextFieldClientComponent = ({ field, path, readOnly }) => {
  const kind = ((field.admin?.custom as { kind?: Kind } | undefined)?.kind ?? 'buttons') as Kind
  const { value, setValue } = useField<string>({ path: path ?? field.name })
  const [options, setOptions] = useState<Option[] | null>(null)
  useEffect(() => {
    let live = true
    loadStyles().then((s) => live && setOptions(s[kind].map((x) => ({ slug: x.slug, name: x.name }))))
    return () => {
      live = false
    }
  }, [kind])
  const missing = value && options && !options.some((o) => o.slug === value)
  const width = field.admin?.width
  return (
    <div className="field-type select kc-ap-style" style={(width ? { '--field-width': width } : { flex: '1 1 auto' }) as React.CSSProperties}>
      <FieldLabel label={field.label} path={path} />
      <select disabled={readOnly || !options} onChange={(e) => setValue(e.target.value || null)} value={value ?? ''}>
        <option value="">Own design (as imported)</option>
        {(options ?? []).map((o) => (
          <option key={o.slug} value={o.slug}>
            {o.name}
          </option>
        ))}
        {missing ? <option value={value}>{value} (style deleted)</option> : null}
      </select>
      <a className="kc-ap-style__link" href="/admin/globals/appearance" rel="noopener" target="_blank">
        Edit styles
      </a>
      {field.admin?.description ? <FieldDescription description={field.admin.description} path={path ?? field.name} /> : null}
    </div>
  )
}
