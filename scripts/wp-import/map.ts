/** WordPress -> CMS names: post types, taxonomies, roles, and which ACF fields each type should carry. */

export type ContentType = {
  /** WordPress REST base */
  wp: string
  /** CMS collection slug */
  cms: 'posts' | 'pages' | 'case-studies' | 'checklists' | 'data-sheets' | 'pillar-pages' | 'webinars'
  label: string
  taxonomies: string[]
  /** ACF field names the CMS has for this type (from wp-exports/acf-export-2026-11-18.json). */
  acf: string[]
}

export const CONTENT_TYPES: ContentType[] = [
  {
    wp: 'posts',
    cms: 'posts',
    label: 'Posts',
    taxonomies: ['categories', 'tags', 'domains_tag', 'industries_tag', 'services_tag'],
    acf: [
      'reviewed_by', 'post_date_standard', 'read_time', 'youtube_video_link', 'faq_toggle_button', 'faq_data_v1',
      'faq_shortcode_v2', 'spotlight_banner', 'infographics_download_link', 'infographic_preview_image',
      'infographic_about', 'whitepaper_pdf',
    ],
  },
  {
    wp: 'pages',
    cms: 'pages',
    label: 'Pages',
    taxonomies: [],
    acf: [
      'faq_for_local_page', 'faq_field', 'service_page_tag', 'service_name', 'service_description', 'service_types',
      'business_function_youtube_video_url', 'youtube_video_url', 'case_studies_video_url',
    ],
  },
  {
    wp: 'case-study',
    cms: 'case-studies',
    label: 'Case Studies',
    taxonomies: ['categories', 'tags', 'domains_tag', 'industries_tag', 'services_tag'],
    acf: [
      'read_time', 'banner_subtitle', 'counter_1_number', 'counter_1_text', 'counter_2_number', 'counter_2_text',
      'counter_3_number', 'counter_3_text', 'overview', 'overview_title', 'overview_text',
      'challenges_&_solutions_subtitle', 'challenges_&_solutions_title', 'challenges_&_solutions_paragraph',
      'challenges_title', 'challenges_list', 'solutions_title', 'solutions_list', 'add_case_study_video',
      'technological_arsenal_title', 'technological_arsenal_image_1', 'technological_arsenal_image_2',
      'technological_arsenal_image_3', 'technological_arsenal_image_4', 'technological_arsenal_image_5',
      'business_impact_subtitle', 'business_impact_title', 'business_impact_image', 'business_impact_list',
      'why_kanerika', 'why_kanerika_image', 'why_kanerika_text', 'testimonial_content', 'testimonial_image',
      'testimonial_name', 'testimonial_title',
    ],
  },
  {
    wp: 'checklist',
    cms: 'checklists',
    label: 'Checklists',
    taxonomies: ['categories', 'tags', 'domains_tag', 'industries_tag', 'services_tag'],
    acf: ['checklist_download_link'],
  },
  {
    wp: 'datasheet-page',
    cms: 'data-sheets',
    label: 'Data Sheets',
    taxonomies: ['categories'],
    acf: ['datasheet_download_link'],
  },
  { wp: 'knowledge-hub', cms: 'pillar-pages', label: 'Pillar Pages', taxonomies: ['categories'], acf: [] },
  {
    wp: 'webinars',
    cms: 'webinars',
    label: 'Webinars',
    taxonomies: ['webinar-status', 'domains_tag', 'industries_tag', 'services_tag', 'tags', 'categories'],
    acf: [
      'carousel_image', 'carousel_image_mobile', 'webinar_date', 'microsoft_webinar_url', 'start_time', 'end_time',
      'time_zone', 'countdown', 'intro_text', 'speaker_photo', 'speaker_title', 'learn_pointers', 'webinar_video',
    ],
  },
]

/** WordPress taxonomy REST base -> CMS collection and the field name on content. */
export const TAXONOMIES: { wp: string; cms: string; field: string; label: string }[] = [
  { wp: 'categories', cms: 'categories', field: 'categories', label: 'Categories' },
  { wp: 'tags', cms: 'tags', field: 'tags', label: 'Tags' },
  { wp: 'domains_tag', cms: 'domains', field: 'domains', label: 'Domains' },
  { wp: 'industries_tag', cms: 'industries', field: 'industries', label: 'Industries' },
  { wp: 'services_tag', cms: 'services', field: 'services', label: 'Services' },
  { wp: 'webinar-status', cms: 'webinar-statuses', field: 'webinarStatus', label: 'Webinar Status' },
]

/** WordPress statuses imported (trash is skipped) -> CMS status. */
export const STATUSES = ['publish', 'future', 'draft', 'pending', 'private'] as const
export const cmsStatus = (wpStatus: string): 'published' | 'draft' => (wpStatus === 'publish' ? 'published' : 'draft')

/** WordPress role -> CMS role. */
export const roleFor = (roles: string[]): 'administrator' | 'editor' | 'author' | 'seo-team' => {
  if (roles.includes('administrator')) return 'administrator'
  if (roles.includes('editor')) return 'editor'
  if (roles.some((r) => r.startsWith('wpseo_'))) return 'seo-team'
  return 'author'
}
