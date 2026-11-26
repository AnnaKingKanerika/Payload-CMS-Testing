import type { GlobalConfig } from 'payload'

import { isAdmin, loggedIn } from '../access'
import {
  GENERAL_SETTINGS_SLUG,
  normaliseLoginPath,
  PROXY_KEY_HEADER,
  proxyKey,
  validateLoginPath,
  validateRedirectionURL,
  type LoginGateSettings,
} from '../lib/loginGate'

const timezones = (() => {
  try {
    return ['UTC', ...Intl.supportedValuesOf('timeZone').filter((tz) => tz !== 'UTC')]
  } catch {
    return ['UTC']
  }
})()

/** Example date the format choices are shown with. */
const SAMPLE = new Date(Date.UTC(2026, 10, 18, 18, 59))

/** WordPress-compatible (PHP) format strings, so values imported from WordPress keep working. */
const dateFormats = [
  { value: 'F j, Y', label: `${SAMPLE.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}  (F j, Y)` },
  { value: 'Y-m-d', label: '2026-11-18  (Y-m-d)' },
  { value: 'm/d/Y', label: '11/18/2026  (m/d/Y)' },
  { value: 'd/m/Y', label: '18/11/2026  (d/m/Y)' },
  { value: 'custom', label: 'Custom' },
]

const timeFormats = [
  { value: 'g:i a', label: '6:59 pm  (g:i a)' },
  { value: 'g:i A', label: '6:59 PM  (g:i A)' },
  { value: 'H:i', label: '18:59  (H:i)' },
  { value: 'custom', label: 'Custom' },
]

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** WordPress Settings > General, plus WPS Hide Login's two settings. */
export const GeneralSettings: GlobalConfig = {
  slug: GENERAL_SETTINGS_SLUG,
  label: 'General',
  admin: {
    group: 'Settings',
    description: 'Site-wide settings.',
  },
  access: {
    read: loggedIn,
    update: isAdmin,
  },
  endpoints: [
    {
      // Read by src/proxy.ts only, so the login URL never reaches the public API.
      path: '/login-gate',
      method: 'get',
      handler: async (req) => {
        const secret = req.payload.config.secret
        const sent = req.headers.get(PROXY_KEY_HEADER)
        if (!secret || !sent || sent !== (await proxyKey(secret))) {
          return Response.json({ message: 'Not found' }, { status: 404 })
        }
        const settings = await req.payload.findGlobal({
          slug: GENERAL_SETTINGS_SLUG,
          depth: 0,
          overrideAccess: true,
        })
        const body: LoginGateSettings = {
          loginPath: normaliseLoginPath(settings?.loginURL),
          redirectionURL: typeof settings?.redirectionURL === 'string' ? settings.redirectionURL.trim() : '',
          noindex: Boolean((settings as { discourageSearchEngines?: boolean | null } | null)?.discourageSearchEngines),
        }
        return Response.json(body, { headers: { 'Cache-Control': 'no-store' } })
      },
    },
  ],
  fields: [
    { name: 'siteTitle', label: 'Site Title', type: 'text', defaultValue: 'Kanerika' },
    {
      name: 'tagline',
      label: 'Tagline',
      type: 'text',
      admin: { description: 'In a few words, explain what this site is about.' },
    },
    {
      name: 'siteIcon',
      label: 'Site Icon',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'The icon browsers show in tabs and bookmarks. Use a square image of at least 512 × 512 pixels.',
      },
    },
    {
      name: 'siteLanguage',
      label: 'Site Language',
      type: 'select',
      defaultValue: 'en-US',
      options: [
        { label: 'English (United States)', value: 'en-US' },
        { label: 'English (UK)', value: 'en-GB' },
        { label: 'English (India)', value: 'en-IN' },
        { label: 'English (Australia)', value: 'en-AU' },
        { label: 'English (Canada)', value: 'en-CA' },
        { label: 'Hindi', value: 'hi-IN' },
        { label: 'French', value: 'fr-FR' },
        { label: 'German', value: 'de-DE' },
        { label: 'Spanish', value: 'es-ES' },
        { label: 'Portuguese (Brazil)', value: 'pt-BR' },
        { label: 'Japanese', value: 'ja-JP' },
        { label: 'Arabic', value: 'ar' },
      ],
    },
    {
      name: 'timezone',
      label: 'Timezone',
      type: 'select',
      defaultValue: 'UTC',
      options: timezones.map((tz) => ({ label: tz.replace(/_/g, ' '), value: tz })),
      admin: { description: 'Choose a city in the same timezone as you.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'dateFormat',
          label: 'Date Format',
          type: 'radio',
          defaultValue: 'F j, Y',
          options: dateFormats,
          admin: { layout: 'vertical', width: '50%' },
        },
        {
          name: 'timeFormat',
          label: 'Time Format',
          type: 'radio',
          defaultValue: 'g:i a',
          options: timeFormats,
          admin: { layout: 'vertical', width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'customDateFormat',
          label: 'Custom Date Format',
          type: 'text',
          admin: {
            width: '50%',
            condition: (_, siblingData) => siblingData?.dateFormat === 'custom',
            description: 'Date format characters, e.g. "D, M j Y".',
          },
        },
        {
          name: 'customTimeFormat',
          label: 'Custom Time Format',
          type: 'text',
          admin: {
            width: '50%',
            condition: (_, siblingData) => siblingData?.timeFormat === 'custom',
            description: 'PHP time characters, e.g. "h:i A".',
          },
        },
      ],
    },
    {
      name: 'weekStartsOn',
      label: 'Week Starts On',
      type: 'select',
      defaultValue: 'monday',
      options: weekdays.map((day) => ({ label: day, value: day.toLowerCase() })),
    },
    {
      // WordPress Settings > Reading > "Search engine visibility".
      name: 'discourageSearchEngines',
      label: 'Search engine visibility: Discourage search engines from indexing this site',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Ticked: robots.txt blocks the whole site (with a Noindex line), every page gets "noindex, nofollow" (meta tag and X-Robots-Tag header) and the sitemap is empty. Use on a test or staging site; untick on the live kanerika.com. It is up to search engines to honour this request.',
      },
    },
    {
      type: 'collapsible',
      label: 'Login Security',
      admin: {
        description:
          'Hide the admin login page behind your own address. Bookmark the new address before saving.',
      },
      fields: [
        {
          name: 'loginURL',
          label: 'Login URL',
          type: 'text',
          validate: (value: unknown) => validateLoginPath(value),
          hooks: { beforeChange: [({ value }) => normaliseLoginPath(value) || null] },
          admin: {
            placeholder: 'team-login',
            description:
              'One word, e.g. "team-login" makes the login page /team-login. Leave empty to keep /admin/login.',
          },
        },
        {
          name: 'redirectionURL',
          label: 'Redirection URL',
          type: 'text',
          validate: (value: unknown) => validateRedirectionURL(value),
          admin: {
            placeholder: '/404',
            description:
              'Redirect URL when someone tries to access the /admin page while not logged in. A path such as /404 or a full URL. Leave empty to show a "not found" page. Only used when a Login URL is set.',
          },
        },
      ],
    },
  ],
}
