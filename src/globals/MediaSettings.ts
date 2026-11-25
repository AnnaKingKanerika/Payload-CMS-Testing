import type { Field, GlobalConfig } from 'payload'

import { isAdmin, loggedIn } from '../access'
import { GROUP_LABELS, LIMIT_FORMATS, MEDIA_SETTINGS_SLUG, type LimitGroup } from '../lib/admin/uploadLimits'

const groupFields = (group: LimitGroup): Field[] => [
  {
    type: 'row',
    fields: LIMIT_FORMATS.filter((f) => f.group === group).map(
      (f): Field => ({
        name: f.field,
        label: `${f.label} (MB)`,
        type: 'number',
        min: 0,
        admin: { width: '25%', placeholder: 'No limit', step: 0.5 },
      }),
    ),
  },
]

/**
 * Media > Media Settings: maximum upload size per file type, and who may skip the limits.
 * Enforced on every upload by the Media collection (src/collections/Media.ts).
 */
export const MediaSettings: GlobalConfig = {
  slug: MEDIA_SETTINGS_SLUG,
  label: 'Media Settings',
  admin: {
    group: 'Media',
    description:
      'Maximum upload size for each file type, in megabytes. Leave a field empty for no limit. "Other" applies to any format of that kind not listed.',
  },
  access: {
    // Everyone who can upload sees the limits in the Media Library; only administrators change them.
    read: loggedIn,
    update: isAdmin,
  },
  fields: (['images', 'videos', 'documents'] as LimitGroup[])
    .map(
      (group): Field => ({
        name: group,
        label: `${GROUP_LABELS[group]} upload limits`,
        type: 'group',
        fields: groupFields(group),
      }),
    )
    .concat([
      {
        type: 'collapsible',
        label: 'Allowed to bypass these limits',
        admin: {
          initCollapsed: false,
          description: 'Uploads by these roles or users are never blocked by the limits above.',
        },
        fields: [
          {
            name: 'bypassRoles',
            label: 'Roles',
            type: 'select',
            hasMany: true,
            options: [
              { label: 'Administrator', value: 'administrator' },
              { label: 'Editor', value: 'editor' },
              { label: 'Author', value: 'author' },
              { label: 'SEO Team', value: 'seo-team' },
            ],
          },
          {
            name: 'bypassUsers',
            label: 'Users',
            type: 'relationship',
            relationTo: 'users',
            hasMany: true,
          },
        ],
      },
    ]),
}
