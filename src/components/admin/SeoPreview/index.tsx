'use client'

import { useAllFormFields, useConfig, useDocumentInfo, useForm, useFormFields, useTranslation } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import React, { useEffect, useState } from 'react'

type Props = { descriptionPath?: string; hasGenerateURLFn?: boolean; titlePath?: string }

/**
 * The SEO box's search preview (same look as @payloadcms/plugin-seo's). The plugin asks for the
 * address once, when the editor opens, so a new post kept showing ".../uncategorized//". This one
 * asks again (after a short pause) whenever the slug, categories or parent page change.
 */
export const SeoPreview: React.FC<Props> = ({ descriptionPath = 'meta.description', hasGenerateURLFn, titlePath = 'meta.title' }) => {
  const { t } = useTranslation()
  const {
    config: {
      routes: { api },
    },
  } = useConfig()
  const [fields] = useAllFormFields()
  const { getData } = useForm()
  const docInfo = useDocumentInfo()
  const metaTitle = fields[titlePath]?.value as string | undefined
  const metaDescription = fields[descriptionPath]?.value as string | undefined
  // The parts of the address. Serialised so the effect runs only when one of them changes.
  const addressKey = useFormFields(([f]) =>
    JSON.stringify([f.slug?.value, f.categories?.value, f.parent?.value, f.primaryCategory?.value]),
  )
  const [href, setHref] = useState<string>()

  useEffect(() => {
    if (!hasGenerateURLFn) return
    let alive = true
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(formatAdminURL({ apiRoute: api, path: '/plugin-seo/generate-url' }), {
          body: JSON.stringify({ id: docInfo.id, collectionSlug: docInfo.collectionSlug, doc: getData(), globalSlug: docInfo.globalSlug }),
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          method: 'POST',
        })
        const { result } = (await res.json()) as { result?: string }
        if (alive) setHref(result)
      } catch {
        // Keep the last address shown.
      }
    }, 600)
    return () => {
      alive = false
      clearTimeout(timer)
    }
    // getData is stable enough; the address only depends on addressKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addressKey, hasGenerateURLFn, api, docInfo.id, docInfo.collectionSlug, docInfo.globalSlug])

  return (
    <div style={{ marginBottom: '20px' }}>
      <div>{t('plugin-seo:preview' as never)}</div>
      <div style={{ color: '#9A9A9A', marginBottom: '5px' }}>{t('plugin-seo:previewDescription' as never)}</div>
      <div
        style={{
          background: 'var(--theme-elevation-50)',
          borderRadius: '5px',
          boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.1)',
          maxWidth: '600px',
          padding: '20px',
          pointerEvents: 'none',
          width: '100%',
        }}
      >
        <div>
          <a href={href} style={{ textDecoration: 'none' }}>
            {href || 'https://...'}
          </a>
        </div>
        <h4 style={{ margin: 0 }}>
          <a href="/" style={{ textDecoration: 'none' }}>
            {metaTitle}
          </a>
        </h4>
        <p style={{ margin: 0 }}>{metaDescription}</p>
      </div>
    </div>
  )
}
