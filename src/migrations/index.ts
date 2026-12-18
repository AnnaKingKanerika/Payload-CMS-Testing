import * as migration_20261125_201029_initial from './20261125_201029_initial';
import * as migration_20261125_205037_blob_storage_fields from './20261125_205037_blob_storage_fields';
import * as migration_20261126_054021_plugins from './20261126_054021_plugins';
import * as migration_20261126_063425_redirect_patterns from './20261126_063425_redirect_patterns';
import * as migration_20261126_072406_payload_form_submissions from './20261126_072406_payload_form_submissions';
import * as migration_20261126_073831_email_settings from './20261126_073831_email_settings';
import * as migration_20261126_094006_redirect_pos_hits from './20261126_094006_redirect_pos_hits';
import * as migration_20261126_121520_search_visibility from './20261126_121520_search_visibility';
import * as migration_20261126_123359_edit_history from './20261126_123359_edit_history';
import * as migration_20261126_185001_submission_actions_log from './20261126_185001_submission_actions_log';
import * as migration_20261126_223802_elementor_layout from './20261126_223802_elementor_layout';
import * as migration_20261127_080205_additional_css from './20261127_080205_additional_css';
import * as migration_20261130_161305_author_slug from './20261130_161305_author_slug';
import * as migration_20261202_082055_popups from './20261202_082055_popups';
import * as migration_20261203_141706_remove_download_links from './20261203_141706_remove_download_links';
import * as migration_20261203_152005_blog_last_updated from './20261203_152005_blog_last_updated';
import * as migration_20261204_073810_cornerstone from './20261204_073810_cornerstone';
import * as migration_20261205_135044_form_categories_recaptcha_placeholders from './20261205_135044_form_categories_recaptcha_placeholders';
import * as migration_20261206_083542_form_entries_form_name from './20261206_083542_form_entries_form_name';
import * as migration_20261206_084310_youtube_feeds from './20261206_084310_youtube_feeds';
import * as migration_20261206_093422_smtp_settings from './20261206_093422_smtp_settings';
import * as migration_20261206_104309_listing_video_feeds from './20261206_104309_listing_video_feeds';
import * as migration_20261206_213502_webinar_elementor_layout from './20261206_213502_webinar_elementor_layout';
import * as migration_20261207_080438_forms_integrations from './20261207_080438_forms_integrations';
import * as migration_20261207_085340_form_topic from './20261207_085340_form_topic';
import * as migration_20261208_101037_seo_social_schema from './20261208_101037_seo_social_schema';
import * as migration_20261208_105711_seo_robots_txt from './20261208_105711_seo_robots_txt';
import * as migration_20261208_123048_seo_llms_txt from './20261208_123048_seo_llms_txt';
import * as migration_20261208_124625_custom_code from './20261208_124625_custom_code';
import * as migration_20261208_184728_seo_schema_rules from './20261208_184728_seo_schema_rules';
import * as migration_20261210_094535_podcast_feeds from './20261210_094535_podcast_feeds';
import * as migration_20261214_123146_remove_popups from './20261214_123146_remove_popups';
import * as migration_20261214_202415_popups_booking from './20261214_202415_popups_booking';
import * as migration_20261215_093803_webinar_more_dates from './20261215_093803_webinar_more_dates';
import * as migration_20261217_090514_admin_history_trash_folders_redirects_status from './20261217_090514_admin_history_trash_folders_redirects_status';
import * as migration_20261217_113734_popup_triggers_rules from './20261217_113734_popup_triggers_rules';
import * as migration_20261217_114003_popup_drop_delay from './20261217_114003_popup_drop_delay';
import * as migration_20261217_131206_admin_bulk_edit_review_template_404_log from './20261217_131206_admin_bulk_edit_review_template_404_log';
import * as migration_20261217_154802_forms_admin_customer_email from './20261217_154802_forms_admin_customer_email';
import * as migration_20261218_100652_reuse_block_sections from './20261218_100652_reuse_block_sections';
import * as migration_20261218_151121_appearance_fonts_layout from './20261218_151121_appearance_fonts_layout';

export const migrations = [
  {
    up: migration_20261125_201029_initial.up,
    down: migration_20261125_201029_initial.down,
    name: '20261125_201029_initial',
  },
  {
    up: migration_20261125_205037_blob_storage_fields.up,
    down: migration_20261125_205037_blob_storage_fields.down,
    name: '20261125_205037_blob_storage_fields',
  },
  {
    up: migration_20261126_054021_plugins.up,
    down: migration_20261126_054021_plugins.down,
    name: '20261126_054021_plugins',
  },
  {
    up: migration_20261126_063425_redirect_patterns.up,
    down: migration_20261126_063425_redirect_patterns.down,
    name: '20261126_063425_redirect_patterns',
  },
  {
    up: migration_20261126_072406_payload_form_submissions.up,
    down: migration_20261126_072406_payload_form_submissions.down,
    name: '20261126_072406_payload_form_submissions',
  },
  {
    up: migration_20261126_073831_email_settings.up,
    down: migration_20261126_073831_email_settings.down,
    name: '20261126_073831_email_settings',
  },
  {
    up: migration_20261126_094006_redirect_pos_hits.up,
    down: migration_20261126_094006_redirect_pos_hits.down,
    name: '20261126_094006_redirect_pos_hits',
  },
  {
    up: migration_20261126_121520_search_visibility.up,
    down: migration_20261126_121520_search_visibility.down,
    name: '20261126_121520_search_visibility',
  },
  {
    up: migration_20261126_123359_edit_history.up,
    down: migration_20261126_123359_edit_history.down,
    name: '20261126_123359_edit_history',
  },
  {
    up: migration_20261126_185001_submission_actions_log.up,
    down: migration_20261126_185001_submission_actions_log.down,
    name: '20261126_185001_submission_actions_log',
  },
  {
    up: migration_20261126_223802_elementor_layout.up,
    down: migration_20261126_223802_elementor_layout.down,
    name: '20261126_223802_elementor_layout',
  },
  {
    up: migration_20261127_080205_additional_css.up,
    down: migration_20261127_080205_additional_css.down,
    name: '20261127_080205_additional_css',
  },
  {
    up: migration_20261130_161305_author_slug.up,
    down: migration_20261130_161305_author_slug.down,
    name: '20261130_161305_author_slug',
  },
  {
    up: migration_20261202_082055_popups.up,
    down: migration_20261202_082055_popups.down,
    name: '20261202_082055_popups',
  },
  {
    up: migration_20261203_141706_remove_download_links.up,
    down: migration_20261203_141706_remove_download_links.down,
    name: '20261203_141706_remove_download_links',
  },
  {
    up: migration_20261203_152005_blog_last_updated.up,
    down: migration_20261203_152005_blog_last_updated.down,
    name: '20261203_152005_blog_last_updated',
  },
  {
    up: migration_20261204_073810_cornerstone.up,
    down: migration_20261204_073810_cornerstone.down,
    name: '20261204_073810_cornerstone',
  },
  {
    up: migration_20261205_135044_form_categories_recaptcha_placeholders.up,
    down: migration_20261205_135044_form_categories_recaptcha_placeholders.down,
    name: '20261205_135044_form_categories_recaptcha_placeholders',
  },
  {
    up: migration_20261206_083542_form_entries_form_name.up,
    down: migration_20261206_083542_form_entries_form_name.down,
    name: '20261206_083542_form_entries_form_name',
  },
  {
    up: migration_20261206_084310_youtube_feeds.up,
    down: migration_20261206_084310_youtube_feeds.down,
    name: '20261206_084310_youtube_feeds',
  },
  {
    up: migration_20261206_093422_smtp_settings.up,
    down: migration_20261206_093422_smtp_settings.down,
    name: '20261206_093422_smtp_settings',
  },
  {
    up: migration_20261206_104309_listing_video_feeds.up,
    down: migration_20261206_104309_listing_video_feeds.down,
    name: '20261206_104309_listing_video_feeds',
  },
  {
    up: migration_20261206_213502_webinar_elementor_layout.up,
    down: migration_20261206_213502_webinar_elementor_layout.down,
    name: '20261206_213502_webinar_elementor_layout',
  },
  {
    up: migration_20261207_080438_forms_integrations.up,
    down: migration_20261207_080438_forms_integrations.down,
    name: '20261207_080438_forms_integrations',
  },
  {
    up: migration_20261207_085340_form_topic.up,
    down: migration_20261207_085340_form_topic.down,
    name: '20261207_085340_form_topic',
  },
  {
    up: migration_20261208_101037_seo_social_schema.up,
    down: migration_20261208_101037_seo_social_schema.down,
    name: '20261208_101037_seo_social_schema',
  },
  {
    up: migration_20261208_105711_seo_robots_txt.up,
    down: migration_20261208_105711_seo_robots_txt.down,
    name: '20261208_105711_seo_robots_txt',
  },
  {
    up: migration_20261208_123048_seo_llms_txt.up,
    down: migration_20261208_123048_seo_llms_txt.down,
    name: '20261208_123048_seo_llms_txt',
  },
  {
    up: migration_20261208_124625_custom_code.up,
    down: migration_20261208_124625_custom_code.down,
    name: '20261208_124625_custom_code',
  },
  {
    up: migration_20261208_184728_seo_schema_rules.up,
    down: migration_20261208_184728_seo_schema_rules.down,
    name: '20261208_184728_seo_schema_rules',
  },
  {
    up: migration_20261210_094535_podcast_feeds.up,
    down: migration_20261210_094535_podcast_feeds.down,
    name: '20261210_094535_podcast_feeds',
  },
  {
    up: migration_20261214_123146_remove_popups.up,
    down: migration_20261214_123146_remove_popups.down,
    name: '20261214_123146_remove_popups',
  },
  {
    up: migration_20261214_202415_popups_booking.up,
    down: migration_20261214_202415_popups_booking.down,
    name: '20261214_202415_popups_booking',
  },
  {
    up: migration_20261215_093803_webinar_more_dates.up,
    down: migration_20261215_093803_webinar_more_dates.down,
    name: '20261215_093803_webinar_more_dates',
  },
  {
    up: migration_20261217_090514_admin_history_trash_folders_redirects_status.up,
    down: migration_20261217_090514_admin_history_trash_folders_redirects_status.down,
    name: '20261217_090514_admin_history_trash_folders_redirects_status',
  },
  {
    up: migration_20261217_113734_popup_triggers_rules.up,
    down: migration_20261217_113734_popup_triggers_rules.down,
    name: '20261217_113734_popup_triggers_rules',
  },
  {
    up: migration_20261217_114003_popup_drop_delay.up,
    down: migration_20261217_114003_popup_drop_delay.down,
    name: '20261217_114003_popup_drop_delay',
  },
  {
    up: migration_20261217_131206_admin_bulk_edit_review_template_404_log.up,
    down: migration_20261217_131206_admin_bulk_edit_review_template_404_log.down,
    name: '20261217_131206_admin_bulk_edit_review_template_404_log',
  },
  {
    up: migration_20261217_154802_forms_admin_customer_email.up,
    down: migration_20261217_154802_forms_admin_customer_email.down,
    name: '20261217_154802_forms_admin_customer_email',
  },
  {
    up: migration_20261218_100652_reuse_block_sections.up,
    down: migration_20261218_100652_reuse_block_sections.down,
    name: '20261218_100652_reuse_block_sections',
  },
  {
    up: migration_20261218_151121_appearance_fonts_layout.up,
    down: migration_20261218_151121_appearance_fonts_layout.down,
    name: '20261218_151121_appearance_fonts_layout'
  },
];
