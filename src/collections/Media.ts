import type {
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
} from 'payload'

import { APIError } from 'payload'

import { loggedIn } from '../access'
import { wpIdField } from '../fields/shared'
import { altFromFilename, titleFromFilename } from '../lib/admin/mediaText'
import {
  canBypass,
  formatMB,
  limitFor,
  MEDIA_SETTINGS_SLUG,
  type MediaSettingsDoc,
} from '../lib/admin/uploadLimits'

/**
 * Media > Media Settings: blocks an upload that is larger than the limit for its file type,
 * unless the user's role or the user is listed under "Allowed to bypass these limits".
 * Runs on every upload (admin, Media Library, REST API), before anything is stored.
 */
const enforceUploadLimits: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const file = req.file
  if (!file) return args

  const settings = (await req.payload
    .findGlobal({ slug: MEDIA_SETTINGS_SLUG, depth: 0, overrideAccess: true, req })
    .catch(() => null)) as MediaSettingsDoc | null

  if (canBypass(settings, req.user as { id?: number | string; role?: string | null } | null)) return args

  const limit = limitFor(settings, file.mimetype)
  if (limit && file.size > limit.bytes) {
    throw new APIError(
      `“${file.name}” is ${formatMB(file.size)}. The upload limit for ${limit.label} files is ${formatMB(limit.bytes)} (Media > Media Settings).`,
      413,
      null,
      true,
    )
  }
  return args
}

/**
 * New uploads get WordPress's defaults automatically: a Title from the file name and, for images,
 * alt text (from the file name today; see src/lib/admin/mediaText.ts). Editors can change both.
 */
const fillDefaults: CollectionBeforeValidateHook = ({ data, operation, req }) => {
  if (operation !== 'create' || !data) return data
  const filename = (data.filename as string | undefined) ?? req.file?.name ?? ''
  const mime = (data.mimeType as string | undefined) ?? req.file?.mimetype ?? ''
  if (!data.title?.trim?.() && filename) data.title = titleFromFilename(filename)
  if (mime.startsWith('image/') && !data.alt?.trim?.() && filename) data.alt = altFromFilename(filename)
  return data
}

/** "Uploaded by" in Attachment details: the user who uploaded the file. */
const setUploader: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === 'create' && req.user && !data.uploadedBy) data.uploadedBy = req.user.id
  return data
}

/** WordPress media library. Images need alt text (filled automatically on upload); PDFs and videos do not. */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Media',
    defaultColumns: ['filename', 'alt', 'mimeType', 'updatedAt'],
    // WordPress-style Media Library (grid, filters, bulk select, drag-and-drop upload).
    components: {
      views: {
        list: { Component: '/components/admin/MediaLibrary#MediaLibrary' },
      },
    },
  },
  access: {
    read: () => true,
    create: loggedIn,
    update: loggedIn,
    delete: loggedIn,
  },
  hooks: {
    beforeOperation: [enforceUploadLimits],
    beforeValidate: [fillDefaults],
    beforeChange: [setUploader],
  },
  upload: {
    // All image and video formats; their size limits are set in Media > Media Settings.
    // audio/*: the Audio and Playlist blocks of the editor.
    mimeTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf'],
    imageSizes: [
      { name: 'thumbnail', width: 300 },
      { name: 'medium', width: 768 },
      { name: 'large', width: 1536 },
    ],
    adminThumbnail: 'thumbnail',
  },
  fields: [
    {
      name: 'alt',
      label: 'Alternative Text',
      type: 'textarea',
      admin: { description: 'Describe the purpose of the image. Filled in automatically on upload.' },
      validate: (
        value: string | null | undefined,
        { data, operation }: { data: { mimeType?: string }; operation?: string },
      ) => {
        // On upload it is filled in automatically (fillDefaults), so only an edit can leave it empty.
        if (operation !== 'create' && data?.mimeType?.startsWith('image/') && !value?.trim()) {
          return 'Alt text is required for images.'
        }
        return true
      },
    },
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'caption', label: 'Image Caption', type: 'textarea' },
    { name: 'description', label: 'Description', type: 'textarea' },
    {
      name: 'uploadedBy',
      label: 'Uploaded by',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
    },
    wpIdField,
  ],
}
