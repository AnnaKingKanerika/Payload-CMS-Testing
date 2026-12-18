'use client'

import type { TextFieldClientComponent } from 'payload'
import { FieldDescription, FieldLabel, useField, useFormFields } from '@payloadcms/ui'
import React, { useState } from 'react'

import { type BrandColor, DEFAULT_COLORS } from '@/lib/appearance/defaults'

import './index.scss'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** The CSS a brand colour is used as: its Elementor global colour, or its own --kc-color-… variable. */
export const brandVar = (c: Pick<BrandColor, 'kit' | 'slug'>) => (c.kit ? `var(--e-global-color-${c.kit})` : `var(--kc-color-${c.slug})`)

/** The brand colours being edited (Brand colours tab of the same form), or the starting ones. */
export function useBrandColors(): BrandColor[] {
  return useFormFields(([fields]) => {
    const rows: Record<string, Partial<BrandColor>> = {}
    for (const [key, f] of Object.entries(fields)) {
      const m = key.match(/^colors\.(\d+)\.(name|slug|kit|value)$/)
      if (m) (rows[m[1]] ??= {})[m[2] as keyof BrandColor] = f?.value as string
    }
    const list = Object.keys(rows)
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => rows[k] as BrandColor)
      .filter((c) => c.value)
    return list.length ? list : DEFAULT_COLORS
  })
}

/** A colour as it looks: hex as is, a brand colour's var(…) as its value. */
export function resolveColor(value: string | null | undefined, brand: BrandColor[]): string | null {
  if (!value) return null
  const m = value.match(/^var\(\s*--(?:e-global-color|kc-color)-([\w-]+)\s*\)$/)
  if (!m) return value
  return brand.find((c) => c.kit === m[1] || c.slug === m[1])?.value ?? null
}

/**
 * A colour of an Appearance style: a brand colour (its swatch, so the style follows when the brand
 * colour changes) or any CSS colour (#hex, rgba(), picker). Stored as text.
 */
export const ColorField: TextFieldClientComponent = ({ field, path, readOnly }) => {
  const { value, setValue } = useField<string>({ path: path ?? field.name })
  const brand = useBrandColors()
  const [open, setOpen] = useState(false)
  const shown = resolveColor(value, brand)
  const named = brand.find((c) => brandVar(c) === value)
  const onBrandTab = (path ?? '').startsWith('colors.')
  const description = field.admin?.description
  const width = field.admin?.width
  return (
    <div className="field-type text kc-ap-color" style={(width ? { '--field-width': width } : { flex: '1 1 auto' }) as React.CSSProperties}>
      <FieldLabel label={field.label} path={path} />
      <div className="kc-ap-color__row">
        <label className="kc-ap-color__swatch" style={{ background: shown ?? 'transparent' }} title="Pick a colour">
          <input
            aria-label={`${typeof field.label === 'string' ? field.label : field.name}: pick a colour`}
            disabled={readOnly}
            onChange={(e) => setValue(e.target.value.toUpperCase())}
            type="color"
            value={shown && HEX.test(shown) ? shown : '#ffffff'}
          />
        </label>
        <input
          className="kc-ap-color__text"
          disabled={readOnly}
          onChange={(e) => setValue(e.target.value.trim() || null)}
          placeholder="—"
          type="text"
          value={named ? named.name : (value ?? '')}
          readOnly={Boolean(named)}
          title={value ?? ''}
        />
        {!onBrandTab ? (
          <button className="kc-ap-color__btn" disabled={readOnly} onClick={() => setOpen((o) => !o)} title="Brand colours" type="button">
            ▾
          </button>
        ) : null}
        {value ? (
          <button className="kc-ap-color__btn" disabled={readOnly} onClick={() => setValue(null)} title="Clear" type="button">
            ×
          </button>
        ) : null}
      </div>
      {open && !onBrandTab ? (
        <div className="kc-ap-color__palette">
          {brand.map((c) => (
            <button
              className="kc-ap-color__chip"
              key={`${c.slug}-${c.kit}`}
              onClick={() => {
                setValue(brandVar(c))
                setOpen(false)
              }}
              style={{ background: c.value }}
              title={`${c.name} (${c.value})`}
              type="button"
            />
          ))}
        </div>
      ) : null}
      {description ? <FieldDescription description={description} path={path ?? field.name} /> : null}
    </div>
  )
}
